import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserFromRequest } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { upsertDoc } from "@/lib/db/repository";
import { sendTelegramAdminAlert } from "@/lib/notifications/telegram";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { reportSchema } from "@/lib/validation/schemas";
import { ResourceReport } from "@/types/domain";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIdentifier(request.headers);
  const rl = checkRateLimit(`report:${ip}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many reports submitted. Please wait." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid report payload." },
      { status: 400 }
    );
  }

  const user = await getCurrentUserFromRequest(request);
  const now = new Date().toISOString();
  const report: ResourceReport = {
    id: `rep-${crypto.randomUUID()}`,
    resourceId: parsed.data.resourceId,
    resourceTitle: parsed.data.resourceTitle
      ? sanitizePlainText(parsed.data.resourceTitle)
      : undefined,
    resourceUrl: parsed.data.resourceUrl,
    reportType: parsed.data.reportType,
    reason: sanitizePlainText(parsed.data.reason),
    details: sanitizePlainText(parsed.data.details),
    reporterEmail: parsed.data.reporterEmail.toLowerCase(),
    reporterUserId: user?.id,
    status: "open",
    createdAt: now,
    updatedAt: now,
  };

  await upsertDoc(COLLECTIONS.REPORTS, report);
  void sendTelegramAdminAlert(
    `New Resource Report (${report.reportType})\nReason: ${report.reason}\nReporter: ${report.reporterEmail}`
  );
  return NextResponse.json({ reportId: report.id, status: report.status }, { status: 201 });
}
