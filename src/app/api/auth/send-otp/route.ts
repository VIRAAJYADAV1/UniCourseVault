import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getUserByEmail } from "@/lib/db/repository";
import { captureException } from "@/lib/monitoring/logger";
import {
  createSignedOtpChallenge,
  isSmtpConfigured,
  sendRegistrationOtpEmail,
  validateRealEmailCandidate,
} from "@/lib/notifications/email";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";

const sendOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  displayName: z.string().trim().max(80).optional(),
});

export async function GET() {
  return NextResponse.json({ otpEnabled: isSmtpConfigured() });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  if (!isSmtpConfigured()) {
    return NextResponse.json(
      { error: "Email OTP service is not configured on this server yet." },
      { status: 503 }
    );
  }

  const clientIp = getClientIdentifier(request.headers);

  try {
    const body = await request.json().catch(() => null);
    const parsed = sendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Enter a valid email." },
        { status: 400 }
      );
    }

    const emailCheck = await validateRealEmailCandidate(parsed.data.email);
    if (!emailCheck.ok) {
      return NextResponse.json({ error: emailCheck.error }, { status: 400 });
    }

    const email = emailCheck.normalized;
    const rl = checkRateLimit(`send-otp:${clientIp}:${email}`, 20, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many OTP requests for this email. Please wait a few minutes." },
        { status: 429 }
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
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const otpCode = String(crypto.randomInt(100000, 1000000));
    await sendRegistrationOtpEmail(email, otpCode, parsed.data.displayName);
    const otpToken = createSignedOtpChallenge(email, otpCode);

    return NextResponse.json({
      ok: true,
      otpToken,
      message: `6-digit OTP sent to ${email}. Valid for 10 minutes.`,
    });
  } catch (err) {
    captureException(err, { route: "/api/auth/send-otp" });
    return NextResponse.json(
      { error: "Failed to send OTP email. Check Zoho SMTP credentials." },
      { status: 500 }
    );
  }
}
