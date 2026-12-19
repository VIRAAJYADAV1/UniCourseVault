import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { createAuditLog, getSystemSettings, upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { SystemSettings } from "@/types/domain";

const settingsSchema = z.object({
  maxUploadSizeMb: z.coerce.number().int().min(1).max(50),
  requireEmailVerificationForSubmissions: z.boolean(),
  maintenanceMode: z.boolean(),
  googleSiteVerificationCode: z.string().trim().max(120),
  gaMeasurementId: z.string().trim().max(40),
  enableAnalyticsConsentBanner: z.boolean(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "admin:access");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const settings = await getSystemSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiPermission(request, "settings:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid system settings payload." }, { status: 400 });
  }

  const current = await getSystemSettings();
  const updated: SystemSettings = {
    ...current,
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };

  await upsertDoc(COLLECTIONS.SYSTEM_SETTINGS, updated);
  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: "UPDATE_SYSTEM_SETTINGS",
    targetCollection: COLLECTIONS.SYSTEM_SETTINGS,
    targetId: "global",
    summary: "Updated global UniCourseVault system settings.",
  });

  return NextResponse.json({ settings: updated });
}
