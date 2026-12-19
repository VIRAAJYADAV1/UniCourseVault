import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { getById, getReviewsForResource, upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { reviewSchema } from "@/lib/validation/schemas";
import { Resource, ResourceReview } from "@/types/domain";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const reviews = await getReviewsForResource(id);
  return NextResponse.json({ reviews });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const resource = await getById<Resource>(COLLECTIONS.RESOURCES, id);
  if (!resource || resource.status !== "approved") {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse({ ...body, resourceId: id });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const review: ResourceReview = {
    id: `rev-${auth.user.id}-${id}`,
    resourceId: id,
    userId: auth.user.id,
    userName: auth.user.displayName,
    rating: parsed.data.rating,
    comment: sanitizePlainText(parsed.data.comment),
    createdAt: now,
    updatedAt: now,
  };

  await upsertDoc(COLLECTIONS.REVIEWS, review);
  const allReviews = await getReviewsForResource(id);
  const ratingCount = allReviews.length;
  const ratingAverage =
    ratingCount > 0
      ? Number(
          (allReviews.reduce((acc, r) => acc + r.rating, 0) / ratingCount).toFixed(2)
        )
      : 0;

  await upsertDoc(COLLECTIONS.RESOURCES, {
    ...resource,
    ratingAverage,
    ratingCount,
    updatedAt: now,
  });

  return NextResponse.json({ review, ratingAverage, ratingCount }, { status: 201 });
}
