import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { createAuditLog, getById, listCollection, upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { Resource, ResourceReport } from "@/types/domain";

const updateReportSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(["open", "investigating", "resolved", "dismissed"]),
  resolutionNotes: z.string().trim().max(800).optional(),
  archiveReportedResource: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "reports:moderate");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const typeFilter = request.nextUrl.searchParams.get("type");
  const all = await listCollection<ResourceReport>(COLLECTIONS.REPORTS);
  const filtered = typeFilter ? all.filter((r) => r.reportType === typeFilter) : all;
  return NextResponse.json({
    reports: filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiPermission(request, "reports:moderate");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report update." }, { status: 400 });
  }

  const existing = await getById<ResourceReport>(COLLECTIONS.REPORTS, parsed.data.id);
  if (!existing) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const updated: ResourceReport = {
    ...existing,
    status: parsed.data.status,
    resolutionNotes: parsed.data.resolutionNotes
      ? sanitizePlainText(parsed.data.resolutionNotes)
      : existing.resolutionNotes,
    resolvedByUserId: auth.user.id,
    updatedAt: now,
  };
  await upsertDoc(COLLECTIONS.REPORTS, updated);

  if (parsed.data.archiveReportedResource && existing.resourceId) {
    const resource = await getById<Resource>(COLLECTIONS.RESOURCES, existing.resourceId);
    if (resource) {
      await upsertDoc(COLLECTIONS.RESOURCES, {
        ...resource,
        status: "archived",
        updatedAt: now,
      });
    }
  }

  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: "UPDATE_REPORT",
    targetCollection: COLLECTIONS.REPORTS,
    targetId: existing.id,
    summary: `Set ${existing.reportType} report ${existing.id} to ${updated.status}`,
  });

  return NextResponse.json({ report: updated });
}
