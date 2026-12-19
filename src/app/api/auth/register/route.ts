import crypto from "crypto";
import dns from "dns";
import { NextRequest, NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/db/collections";
import { getUserByEmail, upsertDoc } from "@/lib/db/repository";
import { captureException } from "@/lib/monitoring/logger";
import { sendTelegramAdminAlert } from "@/lib/notifications/telegram";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import {
  getSessionCookieOptions,
  hashPassword,
  isHttpsRequest,
  signLocalSessionToken,
} from "@/lib/security/session";
import { registerSchema } from "@/lib/validation/schemas";
import { UserProfile } from "@/types/domain";

const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
  "mailinator.com",
  "yopmail.com",
  "tempmail.com",
  "10minutemail.com",
  "guerrillamail.com",
  "trashmail.com",
  "throwawaymail.com",
  "fakeinbox.com",
  "sharklasers.com",
]);

const OBVIOUS_FAKE_LOCAL_PARTS = new Set([
  "xyz",
  "abc",
  "abcd",
  "test",
  "fake",
  "dummy",
  "asdf",
  "qwerty",
  "temp",
  "demo",
  "123",
  "1234",
  "12345",
  "raju",
]);

async function hasValidMailDomain(domain: string): Promise<boolean> {
  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return true;
  }
  try {
    const records = await Promise.race([
      dns.promises.resolveMx(domain),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 2000)),
    ]);
    return Array.isArray(records) && records.length > 0;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const clientIp = getClientIdentifier(request.headers);
  const rl = checkRateLimit(`register:${clientIp}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const [localPart = "", domain = ""] = email.split("@");
    if (
      DISPOSABLE_OR_FAKE_DOMAINS.has(domain) ||
      OBVIOUS_FAKE_LOCAL_PARTS.has(localPart) ||
      /^(test|fake|dummy|asdf)\d*$/i.test(localPart)
    ) {
      return NextResponse.json(
        { error: "Please use a genuine personal Gmail or university email address." },
        { status: 400 }
      );
    }

    if (!(await hasValidMailDomain(domain))) {
      return NextResponse.json(
        { error: "Email domain does not appear to accept mail. Please enter a real email." },
        { status: 400 }
      );
    }

    const reservedAdminEmail = process.env.EDUVAULT_ADMIN_EMAIL?.trim().toLowerCase();
    if (reservedAdminEmail && email === reservedAdminEmail) {
      return NextResponse.json(
        { error: "This email is reserved for platform administration." },
        { status: 409 }
      );
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const user: UserProfile = {
      id: `usr-${crypto.randomUUID()}`,
      email,
      emailVerified: false,
      loginCount: 0,
      displayName: sanitizePlainText(parsed.data.displayName),
      role: "student", // Hardcoded least-privilege default; client cannot choose role
      preferredCourseIds: [],
      notificationSettings: {
        emailModerationUpdates: true,
        emailNewResources: false,
        inAppAlerts: true,
      },
      passwordHash: hashPassword(parsed.data.password),
      isDisabled: false,
      createdAt: now,
      updatedAt: now,
    };

    await upsertDoc(COLLECTIONS.USER_PROFILES, user);

    void sendTelegramAdminAlert(
      `New Account Signup\nName: ${user.displayName}\nEmail: ${user.email}\nVerified: No (Pending)\nIP: ${clientIp}`
    );

    const token = signLocalSessionToken(user);
    const { passwordHash: _omitted, ...safeUser } = user;
    void _omitted;

    const cookieOpts = getSessionCookieOptions(isHttpsRequest(request));
    const response = NextResponse.json({ user: safeUser }, { status: 201 });
    response.cookies.set(cookieOpts.name, token, cookieOpts);
    return response;
  } catch (err) {
    captureException(err, { route: "/api/auth/register" });
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
