import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/db/collections";
import { createAuditLog, getById, getUserByEmail, upsertDoc } from "@/lib/db/repository";
import { getAdminAuth, shouldUseFirestoreDriver } from "@/lib/firebase/admin";
import { captureException } from "@/lib/monitoring/logger";
import {
  createSignedOtpChallenge,
  isSmtpConfigured,
  sendOtpEmail,
  verifySignedOtpChallenge,
} from "@/lib/notifications/email";
import { sendTelegramAdminAlert } from "@/lib/notifications/telegram";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import {
  getSessionCookieOptions,
  hashPassword,
  isHttpsRequest,
  signLocalSessionToken,
  verifyPassword,
} from "@/lib/security/session";
import { loginSchema } from "@/lib/validation/schemas";
import { UserProfile } from "@/types/domain";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const clientIp = getClientIdentifier(request.headers);
  const rl = checkRateLimit(`login:${clientIp}`, 35, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();

    // Firebase Client ID Token session exchange when Firestore driver is active
    if (typeof body?.idToken === "string" && shouldUseFirestoreDriver()) {
      const auth = await getAdminAuth();
      if (!auth) {
        return NextResponse.json({ error: "Firebase Auth not configured." }, { status: 500 });
      }
      const decoded = await auth.verifyIdToken(body.idToken, true);
      const expiresIn = 5 * 24 * 60 * 60 * 1000;
      const sessionCookie = await auth.createSessionCookie(body.idToken, { expiresIn });

      let profile = await getById<UserProfile>(COLLECTIONS.USER_PROFILES, decoded.uid);
      if (!profile) {
        const now = new Date().toISOString();
        profile = {
          id: decoded.uid,
          email: (decoded.email ?? "").toLowerCase(),
          emailVerified: Boolean(decoded.email_verified),
          displayName: decoded.name ?? decoded.email?.split("@")[0] ?? "Student",
          role: (decoded.role as UserProfile["role"]) ?? "student",
          preferredCourseIds: [],
          notificationSettings: {
            emailModerationUpdates: true,
            emailNewResources: false,
            inAppAlerts: true,
          },
          isDisabled: false,
          createdAt: now,
          updatedAt: now,
        };
        await upsertDoc(COLLECTIONS.USER_PROFILES, profile);
      }

      if (profile.isDisabled) {
        return NextResponse.json({ error: "This account has been disabled." }, { status: 403 });
      }

      const now = new Date().toISOString();
      profile = {
        ...profile,
        loginCount: (profile.loginCount ?? 0) + 1,
        lastLoginAt: now,
        updatedAt: now,
      };
      await upsertDoc(COLLECTIONS.USER_PROFILES, profile);
      await createAuditLog({
        actorUserId: profile.id,
        actorEmail: profile.email,
        actorRole: profile.role,
        action: "user_login",
        targetCollection: COLLECTIONS.USER_PROFILES,
        targetId: profile.id,
        summary: `Verified login via Firebase (${profile.loginCount} total logins)`,
        ipAddress: clientIp,
      });

      const { passwordHash: _omit, ...safeProfile } = profile;
      void _omit;
      const cookieOpts = getSessionCookieOptions(isHttpsRequest(request));
      const response = NextResponse.json({ user: safeProfile });
      response.cookies.set(cookieOpts.name, sessionCookie, cookieOpts);
      return response;
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid login credentials." },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const envAdminEmail = process.env.EDUVAULT_ADMIN_EMAIL?.trim().toLowerCase();
    const envAdminPassword = process.env.EDUVAULT_ADMIN_PASSWORD;

    const timingSafeMatch = (a: string, b: string) => {
      const ha = crypto.createHash("sha256").update(a).digest();
      const hb = crypto.createHash("sha256").update(b).digest();
      return crypto.timingSafeEqual(ha, hb);
    };

    const isConfiguredAdminEmail = Boolean(envAdminEmail) && normalizedEmail === envAdminEmail;
    const isConfiguredAdmin =
      Boolean(envAdminEmail && envAdminPassword && envAdminPassword.length >= 8) &&
      timingSafeMatch(normalizedEmail, envAdminEmail!) &&
      timingSafeMatch(parsed.data.password, envAdminPassword!);

    if (isConfiguredAdminEmail && !isConfiguredAdmin) {
      void sendTelegramAdminAlert(
        `SECURITY ALERT: Blocked Admin Login Attempt\nEmail: ${normalizedEmail}\nIP: ${clientIp}\nReason: Wrong password`
      );
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const existing = isConfiguredAdmin
      ? (await getUserByEmail(normalizedEmail)) ??
        (await getById<UserProfile>(COLLECTIONS.USER_PROFILES, "usr-super-admin-owner"))
      : await getUserByEmail(normalizedEmail);

    if (!isConfiguredAdmin && existing?.id === "usr-super-admin-owner") {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (
      !isConfiguredAdmin &&
      (!existing || !existing.passwordHash || !verifyPassword(parsed.data.password, existing.passwordHash))
    ) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (existing?.isDisabled && !isConfiguredAdmin) {
      return NextResponse.json({ error: "This account has been disabled." }, { status: 403 });
    }

    // Two-step 6-digit Email OTP verification on Sign-In when SMTP is active
    const smtpActive = isSmtpConfigured() && !process.env.VITEST;
    const otpCode = typeof body?.otpCode === "string" ? body.otpCode.trim() : "";
    const otpToken = typeof body?.otpToken === "string" ? body.otpToken.trim() : "";
    if (smtpActive) {
      if (!otpCode || !otpToken) {
        const challengeCode = String(crypto.randomInt(100000, 1000000));
        await sendOtpEmail({
          toEmail: normalizedEmail,
          otpCode: challengeCode,
          displayName: existing?.displayName ?? (isConfiguredAdmin ? "Platform Owner" : "Student"),
          purpose: "login",
        });
        const newOtpToken = createSignedOtpChallenge(normalizedEmail, challengeCode, "login");
        return NextResponse.json({
          requiresOtp: true,
          otpToken: newOtpToken,
          message: `6-digit login OTP sent to ${normalizedEmail}.`,
        });
      }
      if (!verifySignedOtpChallenge(normalizedEmail, otpCode, otpToken, "login")) {
        return NextResponse.json(
          { error: "Invalid or expired 6-digit login OTP. Please request a new code." },
          { status: 400 }
        );
      }
    }

    const now = new Date().toISOString();
    let user: UserProfile;
    if (isConfiguredAdmin) {
      if (!existing) {
        user = {
          id: "usr-super-admin-owner",
          email: envAdminEmail!,
          emailVerified: true,
          displayName: "Platform Owner",
          role: "super_admin",
          preferredCourseIds: [],
          notificationSettings: {
            emailModerationUpdates: true,
            emailNewResources: true,
            inAppAlerts: true,
          },
          passwordHash: hashPassword(envAdminPassword!),
          loginCount: 1,
          lastLoginAt: now,
          isDisabled: false,
          createdAt: now,
          updatedAt: now,
        };
      } else {
        user = {
          ...existing,
          email: envAdminEmail!,
          role: "super_admin",
          emailVerified: true,
          passwordHash: hashPassword(envAdminPassword!),
          loginCount: (existing.loginCount ?? 0) + 1,
          lastLoginAt: now,
          isDisabled: false,
          updatedAt: now,
        };
      }
    } else {
      user = {
        ...existing!,
        emailVerified: smtpActive ? true : existing!.emailVerified,
        loginCount: (existing!.loginCount ?? 0) + 1,
        lastLoginAt: now,
        updatedAt: now,
      };
    }
    await upsertDoc(COLLECTIONS.USER_PROFILES, user);

    if (user.isDisabled) {
      return NextResponse.json({ error: "This account has been disabled." }, { status: 403 });
    }

    await createAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: "user_login",
      targetCollection: COLLECTIONS.USER_PROFILES,
      targetId: user.id,
      summary: `Authenticated sign-in for ${user.email} (${user.loginCount ?? 1} total logins)`,
      ipAddress: clientIp,
    });

    const alertTitle =
      user.role === "super_admin" || user.role === "admin"
        ? "Admin Panel Login"
        : "User Login";
    void sendTelegramAdminAlert(
      `${alertTitle}\nEmail: ${user.email}\nRole: ${user.role}\nVerified: ${user.emailVerified ? "Yes" : "No"}\nIP: ${clientIp}\nTotal Logins: ${user.loginCount ?? 1}`
    );

    const token = signLocalSessionToken(user);
    const { passwordHash: _omitted, ...safeUser } = user;
    void _omitted;

    const cookieOpts = getSessionCookieOptions(isHttpsRequest(request));
    const response = NextResponse.json({ user: safeUser });
    response.cookies.set(cookieOpts.name, token, cookieOpts);
    return response;
  } catch (err) {
    captureException(err, { route: "/api/auth/login" });
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
