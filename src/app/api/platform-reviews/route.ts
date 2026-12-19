import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/db/collections";
import { getPlatformReviews, upsertDoc } from "@/lib/db/repository";
import { sendTelegramAdminAlert } from "@/lib/notifications/telegram";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { platformReviewSchema } from "@/lib/validation/schemas";
import { PlatformReview } from "@/types/domain";

export async function GET() {
  const reviews = await getPlatformReviews();
  const totalCount = reviews.length;
  const averageRating =
    totalCount > 0
      ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / totalCount).toFixed(1))
      : 5.0;

  return NextResponse.json({ reviews, averageRating, totalCount });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const ip = getClientIdentifier(request.headers);
  const rl = checkRateLimit(`platform-review:${ip}`, 6, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reviews submitted. Please try again later." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = platformReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review details." },
      { status: 400 }
    );
  }

  const review: PlatformReview = {
    id: `prev-${crypto.randomUUID()}`,
    reviewerName: sanitizePlainText(parsed.data.reviewerName),
    courseOrStream: sanitizePlainText(parsed.data.courseOrStream),
    rating: parsed.data.rating,
    comment: sanitizePlainText(parsed.data.comment),
    isFeatured: true,
    createdAt: new Date().toISOString(),
  };

  await upsertDoc(COLLECTIONS.PLATFORM_REVIEWS, review);
  void sendTelegramAdminAlert(
    `New ${review.rating}-Star Platform Review\nReviewer: ${review.reviewerName}\nCourse: ${review.courseOrStream}\nComment: ${review.comment}`
  );

  return NextResponse.json({ ok: true, review }, { status: 201 });
}
