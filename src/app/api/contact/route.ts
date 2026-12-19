import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/db/collections";
import { upsertDoc } from "@/lib/db/repository";
import { sendTelegramAdminAlert } from "@/lib/notifications/telegram";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { contactSchema } from "@/lib/validation/schemas";
import { ContactMessage } from "@/types/domain";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const ip = getClientIdentifier(request.headers);
  const rl = checkRateLimit(`contact:${ip}`, 5, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many messages sent. Please try later." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid contact details." },
      { status: 400 }
    );
  }

  const msg: ContactMessage = {
    id: `msg-${crypto.randomUUID()}`,
    name: sanitizePlainText(parsed.data.name),
    email: parsed.data.email.toLowerCase(),
    subject: sanitizePlainText(parsed.data.subject),
    message: sanitizePlainText(parsed.data.message),
    status: "new",
    createdAt: new Date().toISOString(),
  };

  await upsertDoc(COLLECTIONS.CONTACT_MESSAGES, msg);
  void sendTelegramAdminAlert(
    `New Contact / Request Message\nFrom: ${msg.name} (${msg.email})\nSubject: ${msg.subject}\nMessage: ${msg.message}`
  );
  return NextResponse.json({ ok: true, id: msg.id }, { status: 201 });
}
