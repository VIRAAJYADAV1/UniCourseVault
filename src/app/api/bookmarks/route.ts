import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { deleteDoc, getBookmarksForUser, getById, upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { Bookmark, Resource } from "@/types/domain";

const bookmarkBodySchema = z.object({
  resourceId: z.string().trim().min(1),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const bookmarks = await getBookmarksForUser(auth.user.id);
  return NextResponse.json({ bookmarks });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = bookmarkBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "resourceId is required." }, { status: 400 });
  }

  const resource = await getById<Resource>(COLLECTIONS.RESOURCES, parsed.data.resourceId);
  if (!resource || resource.status !== "approved") {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const bookmarkId = `bm-${auth.user.id}-${parsed.data.resourceId}`;
  const existing = await getById<Bookmark>(COLLECTIONS.BOOKMARKS, bookmarkId);

  if (existing) {
    await deleteDoc(COLLECTIONS.BOOKMARKS, bookmarkId);
    return NextResponse.json({ bookmarked: false });
  }

  const bookmark: Bookmark = {
    id: bookmarkId,
    userId: auth.user.id,
    resourceId: parsed.data.resourceId,
    createdAt: new Date().toISOString(),
  };
  await upsertDoc(COLLECTIONS.BOOKMARKS, bookmark);
  return NextResponse.json({ bookmarked: true, bookmark }, { status: 201 });
}
