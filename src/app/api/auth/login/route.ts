import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/db/collections";
import { getById, getUserByEmail, upsertDoc } from "@/lib/db/repository";
import { getAdminAuth, shouldUseFirestoreDriver } from "@/lib/firebase/admin";
import { captureException } from "@/lib/monitoring/logger";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import {
  getSessionCookieOptions,
  hashPassword,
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
  const rl = checkRateLimit(`login:${clientIp}`, 15, 15 * 60 * 1000);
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

      const { passwordHash: _omit, ...safeProfile } = profile;
      void _omit;
      const response = NextResponse.json({ user: safeProfile });
      response.cookies.set(
        getSessionCookieOptions().name,
        sessionCookie,
        getSessionCookieOptions()
      );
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

    const isConfiguredAdmin =
      Boolean(envAdminEmail && envAdminPassword && envAdminPassword.length >= 12) &&
      timingSafeMatch(normalizedEmail, envAdminEmail!) &&
      timingSafeMatch(parsed.data.password, envAdminPassword!);

    let user = await getUserByEmail(normalizedEmail);
    if (isConfiguredAdmin) {
      const now = new Date().toISOString();
      if (!user) {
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
          isDisabled: false,
          createdAt: now,
          updatedAt: now,
        };
        await upsertDoc(COLLECTIONS.USER_PROFILES, user);
      } else if (user.role !== "super_admin" || !user.emailVerified) {
        user = {
          ...user,
          role: "super_admin",
          emailVerified: true,
          isDisabled: false,
          updatedAt: now,
        };
        await upsertDoc(COLLECTIONS.USER_PROFILES, user);
      }
    } else if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (user.isDisabled) {
      return NextResponse.json({ error: "This account has been disabled." }, { status: 403 });
    }

    const token = signLocalSessionToken(user);
    const { passwordHash: _omitted, ...safeUser } = user;
    void _omitted;

    const response = NextResponse.json({ user: safeUser });
    response.cookies.set(getSessionCookieOptions().name, token, getSessionCookieOptions());
    return response;
  } catch (err) {
    captureException(err, { route: "/api/auth/login" });
    return NextResponse.json({ error: "Authentication failed." }, { status: 500 });
  }
}
