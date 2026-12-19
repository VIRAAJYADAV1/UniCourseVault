import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";

const preferencesSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  preferredCourseIds: z.array(z.string().trim().min(1)).max(20).optional(),
  preferredUniversityId: z.string().trim().max(120).optional(),
  notificationSettings: z
    .object({
      emailModerationUpdates: z.boolean(),
      emailNewResources: z.boolean(),
      inAppAlerts: z.boolean(),
    })
    .optional(),
});

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = preferencesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid preferences payload." }, { status: 400 });
  }

  // Whitelisted updates only — role and isDisabled can NEVER be modified here
  const updated = {
    ...auth.user,
    displayName: parsed.data.displayName
      ? sanitizePlainText(parsed.data.displayName)
      : auth.user.displayName,
    preferredCourseIds: parsed.data.preferredCourseIds ?? auth.user.preferredCourseIds,
    preferredUniversityId:
      parsed.data.preferredUniversityId !== undefined
        ? parsed.data.preferredUniversityId || undefined
        : auth.user.preferredUniversityId,
    notificationSettings: parsed.data.notificationSettings ?? auth.user.notificationSettings,
    updatedAt: new Date().toISOString(),
  };

  await upsertDoc(COLLECTIONS.USER_PROFILES, updated);
  const { passwordHash: _omit, ...safeUser } = updated;
  void _omit;
  return NextResponse.json({ user: safeUser });
}
