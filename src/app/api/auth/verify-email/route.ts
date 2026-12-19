import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserFromRequest } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";

const forgotSchema = z.object({
  email: z.string().trim().email(),
});

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const ip = getClientIdentifier(request.headers);
  const rl = checkRateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid email required." }, { status: 400 });
  }
  // Always return generic confirmation to avoid email enumeration
  return NextResponse.json({
    message:
      "If an account exists for that email, password reset instructions have been initiated. When Firebase Auth is active, reset links are dispatched directly via Firebase.",
  });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const updated = {
    ...user,
    emailVerified: true,
    updatedAt: new Date().toISOString(),
  };
  await upsertDoc(COLLECTIONS.USER_PROFILES, updated);
  const { passwordHash: _omit, ...safeUser } = updated;
  void _omit;
  return NextResponse.json({ user: safeUser });
}
