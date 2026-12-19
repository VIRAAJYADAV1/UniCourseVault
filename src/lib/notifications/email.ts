import crypto from "crypto";
import dns from "dns";
import nodemailer from "nodemailer";
import { getSessionSecret } from "@/lib/security/session";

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

const OTP_TTL_SECONDS = 10 * 60; // 10 minutes

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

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

export async function validateRealEmailCandidate(
  rawEmail: string
): Promise<{ ok: true; normalized: string } | { ok: false; error: string }> {
  const email = rawEmail.trim().toLowerCase();
  const [localPart = "", domain = ""] = email.split("@");

  if (
    !localPart ||
    !domain ||
    DISPOSABLE_OR_FAKE_DOMAINS.has(domain) ||
    OBVIOUS_FAKE_LOCAL_PARTS.has(localPart) ||
    /^(test|fake|dummy|asdf)\d*$/i.test(localPart)
  ) {
    return {
      ok: false,
      error: "Please use a genuine personal Gmail or university email address.",
    };
  }

  if (!(await hasValidMailDomain(domain))) {
    return {
      ok: false,
      error: "Email domain does not appear to accept mail. Please enter a real email.",
    };
  }

  return { ok: true, normalized: email };
}

function hashOtp(email: string, otpCode: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email.toLowerCase()}:${otpCode.trim()}`)
    .digest("hex");
}

export type OtpPurpose = "register" | "login";

export function createSignedOtpChallenge(
  email: string,
  otpCode: string,
  purpose: OtpPurpose = "register"
): string {
  const normalized = email.trim().toLowerCase();
  const payload = {
    email: normalized,
    purpose,
    otpHash: hashOtp(normalized, otpCode),
    exp: Math.floor(Date.now() / 1000) + OTP_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`otp:${purpose}:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedOtpChallenge(
  email: string,
  otpCode: string,
  otpToken: string,
  purpose: OtpPurpose = "register"
): boolean {
  if (!otpToken || !otpToken.includes(".") || !/^\d{6}$/.test(otpCode.trim())) {
    return false;
  }
  const [encoded, sig] = otpToken.split(".");
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`otp:${purpose}:${encoded}`)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      email: string;
      purpose?: OtpPurpose;
      otpHash: string;
      exp: number;
    };
    const normalized = email.trim().toLowerCase();
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return false;
    }
    if ((parsed.purpose ?? "register") !== purpose || parsed.email !== normalized) {
      return false;
    }
    const candidateHash = Buffer.from(hashOtp(normalized, otpCode));
    const expectedHash = Buffer.from(parsed.otpHash);
    if (candidateHash.length !== expectedHash.length) return false;
    return crypto.timingSafeEqual(candidateHash, expectedHash);
  } catch {
    return false;
  }
}

export async function sendOtpEmail(params: {
  toEmail: string;
  otpCode: string;
  displayName?: string;
  purpose?: OtpPurpose;
}): Promise<void> {
  const { toEmail, otpCode, displayName, purpose = "register" } = params;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) {
    throw new Error("SMTP credentials are not configured.");
  }

  const host = process.env.SMTP_HOST?.trim() || "smtp.zoho.in";
  const port = Number(process.env.SMTP_PORT || "465");
  const secure = port === 465;
  const from = process.env.SMTP_FROM?.trim() || `UniCourseVault <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  const safeName = (displayName || "Student").replace(/[<>]/g, "");
  const isLogin = purpose === "login";
  const heading = isLogin ? "UniCourseVault Login OTP" : "UniCourseVault Verification";
  const intro = isLogin
    ? "enter this 6-digit OTP to verify your identity and sign in to your account:"
    : "enter this 6-digit OTP to verify your email and complete your student registration:";
  const subject = isLogin
    ? `${otpCode} is your UniCourseVault sign-in OTP`
    : `${otpCode} is your UniCourseVault verification code`;

  await transporter.sendMail({
    from,
    to: toEmail,
    subject,
    text: `Hi ${safeName},\n\nYour 6-digit UniCourseVault ${isLogin ? "sign-in" : "verification"} code is: ${otpCode}\n\nThis code expires in 10 minutes. If you did not request this, please change your password immediately.\n\nUniCourseVault — India's All-in-One Educational Resource Network`,
    html: `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#0A1B33;color:#f8fafc;">
        <h2 style="margin:0 0 8px;color:#F0D57A;">${heading}</h2>
        <p style="margin:0 0 16px;color:#cbd5e1;font-size:14px;">Hi ${safeName}, ${intro}</p>
        <div style="text-align:center;padding:16px;border-radius:12px;background:#102A52;border:1px solid rgba(212,175,55,0.45);font-size:32px;font-weight:700;letter-spacing:8px;color:#F0D57A;">
          ${otpCode}
        </div>
        <p style="margin:16px 0 0;color:#94a3b8;font-size:12px;">Valid for 10 minutes. Never share this code with anyone.</p>
      </div>
    `,
  });
}

export async function sendRegistrationOtpEmail(
  toEmail: string,
  otpCode: string,
  displayName?: string
): Promise<void> {
  return sendOtpEmail({ toEmail, otpCode, displayName, purpose: "register" });
}
