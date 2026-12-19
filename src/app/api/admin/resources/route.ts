import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { createAuditLog, deleteDoc, getById, listCollection, upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { Resource } from "@/types/domain";

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "resources:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const resources = await listCollection<Resource>(COLLECTIONS.RESOURCES);
  return NextResponse.json({
    resources: resources.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiPermission(request, "resources:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const id = body?.id as string;
  if (!id) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }

  const existing = await getById<Resource>(COLLECTIONS.RESOURCES, id);
  if (!existing) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const updated: Resource = {
    ...existing,
    status: body.status ?? existing.status,
    verificationStatus: body.verificationStatus ?? existing.verificationStatus,
    isOpenEducationalResource:
      typeof body.isOpenEducationalResource === "boolean"
        ? body.isOpenEducationalResource
        : existing.isOpenEducationalResource,
    updatedAt: new Date().toISOString(),
  };

  await upsertDoc(COLLECTIONS.RESOURCES, updated);
  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: "UPDATE_RESOURCE",
    targetCollection: COLLECTIONS.RESOURCES,
    targetId: id,
    summary: `Updated resource ${existing.title} (status: ${updated.status}, verification: ${updated.verificationStatus})`,
  });

  return NextResponse.json({ resource: updated });
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiPermission(request, "resources:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!id) {
    return NextResponse.json({ error: "Resource id is required." }, { status: 400 });
  }
  await deleteDoc(COLLECTIONS.RESOURCES, id);
  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: "DELETE_RESOURCE",
    targetCollection: COLLECTIONS.RESOURCES,
    targetId: id,
    summary: `Deleted resource ${id}`,
  });
  return NextResponse.json({ ok: true });
}
