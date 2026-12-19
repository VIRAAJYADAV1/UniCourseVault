import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import {
  createAuditLog,
  createNotification,
  getById,
  listCollection,
  upsertDoc,
} from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { sanitizePlainText, sanitizeSlug } from "@/lib/security/sanitize";
import {
  ContributorProfile,
  Course,
  ModerationQueueItem,
  Resource,
  Submission,
} from "@/types/domain";

const moderationActionSchema = z.object({
  submissionId: z.string().trim().min(1),
  action: z.enum(["approve", "reject", "under_review"]),
  moderatorNotes: z.string().trim().max(800).optional(),
  isOpenEducationalResource: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "submissions:moderate");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [submissions, queue] = await Promise.all([
    listCollection<Submission>(COLLECTIONS.SUBMISSIONS),
    listCollection<ModerationQueueItem>(COLLECTIONS.MODERATION_QUEUE),
  ]);

  return NextResponse.json({
    submissions: submissions.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    queue: queue.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const auth = await requireApiPermission(request, "submissions:moderate");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = moderationActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
  }

  const submission = await getById<Submission>(COLLECTIONS.SUBMISSIONS, parsed.data.submissionId);
  if (!submission) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const nextStatus =
    parsed.data.action === "approve"
      ? "approved"
      : parsed.data.action === "reject"
        ? "rejected"
        : "under_review";

  let publishedResourceId = submission.publishedResourceId;

  if (parsed.data.action === "approve" && submission.submissionKind === "resource") {
    const course = submission.courseId
      ? await getById<Course>(COLLECTIONS.COURSES, submission.courseId)
      : null;

    const resourceId = `res-${crypto.randomUUID()}`;
    const slugBase = sanitizeSlug(submission.title) || "resource";
    const resource: Resource = {
      id: resourceId,
      title: submission.title,
      slug: `${slugBase}-${resourceId.slice(-6)}`,
      description: submission.description,
      categoryId: submission.categoryId,
      courseId: submission.courseId ?? "",
      specializationId: submission.specializationId,
      universityId: submission.universityId ?? "",
      academicYear: submission.academicYear ?? "2026-27",
      termType: course?.academicStructure ?? "semester",
      termNumber: submission.termNumber ?? 1,
      termSlug: submission.termSlug ?? "semester-1",
      subjectId: submission.subjectId ?? "",
      unitId: submission.unitId,
      resourceType: submission.resourceType ?? "study_notes",
      language: submission.language ?? "English",
      sourceUrl: submission.sourceUrl ?? "",
      storagePath: submission.storagePath,
      originalAuthor: submission.originalAuthor ?? submission.submittedByName,
      contributorId: submission.submittedByUserId,
      contributorName: submission.submittedByName,
      license: submission.license ?? "Contributor Permitted",
      permissionConfirmed: submission.ownershipOrPermissionConfirmed,
      isOpenEducationalResource: Boolean(parsed.data.isOpenEducationalResource),
      fileFormat: submission.fileFormat ?? "PDF",
      fileSizeBytes: submission.fileSizeBytes ?? 0,
      status: "approved",
      verificationStatus: "verified",
      viewCount: 0,
      downloadCount: 0,
      ratingAverage: 0,
      ratingCount: 0,
      tags: [course?.shortName.toLowerCase() ?? "study", submission.resourceType ?? "notes"],
      createdAt: now,
      updatedAt: now,
    };

    await upsertDoc(COLLECTIONS.RESOURCES, resource);
    publishedResourceId = resourceId;

    // Update contributor profile & badges strictly upon verified approval
    const existingContrib = await getById<ContributorProfile>(
      COLLECTIONS.CONTRIBUTORS,
      submission.submittedByUserId
    );
    const approvedCount = (existingContrib?.approvedSubmissionsCount ?? 0) + 1;
    const totalCount = Math.max(existingContrib?.totalSubmissionsCount ?? 0, approvedCount);
    const badges = new Set<string>(existingContrib?.badges ?? []);
    if (approvedCount >= 1) badges.add("Verified Contributor");
    if (approvedCount >= 5) badges.add("Campus Scholar");
    if (approvedCount >= 15) badges.add("OER Champion");

    await upsertDoc<ContributorProfile>(COLLECTIONS.CONTRIBUTORS, {
      id: submission.submittedByUserId,
      userId: submission.submittedByUserId,
      displayName: submission.submittedByName,
      bio: existingContrib?.bio ?? "Community contributor on UniCourseVault.",
      institutionName: existingContrib?.institutionName,
      badges: Array.from(badges),
      approvedSubmissionsCount: approvedCount,
      totalSubmissionsCount: totalCount,
      helpfulVotesCount: existingContrib?.helpfulVotesCount ?? 0,
      isVerifiedEducator: existingContrib?.isVerifiedEducator ?? false,
      createdAt: existingContrib?.createdAt ?? now,
      updatedAt: now,
    });
  }

  const updatedSubmission: Submission = {
    ...submission,
    status: nextStatus,
    moderatorNotes: parsed.data.moderatorNotes
      ? sanitizePlainText(parsed.data.moderatorNotes)
      : submission.moderatorNotes,
    reviewedByUserId: auth.user.id,
    reviewedAt: now,
    publishedResourceId,
    updatedAt: now,
  };

  await upsertDoc(COLLECTIONS.SUBMISSIONS, updatedSubmission);

  const existingQueue = await getById<ModerationQueueItem>(
    COLLECTIONS.MODERATION_QUEUE,
    `mod-${submission.id}`
  );
  if (existingQueue) {
    await upsertDoc(COLLECTIONS.MODERATION_QUEUE, {
      ...existingQueue,
      status: nextStatus,
      assignedModeratorId: auth.user.id,
      notes: updatedSubmission.moderatorNotes,
      updatedAt: now,
    });
  }

  await createNotification({
    userId: submission.submittedByUserId,
    title:
      nextStatus === "approved"
        ? "Resource Submission Approved"
        : nextStatus === "rejected"
          ? "Resource Submission Rejected"
          : "Submission Under Review",
    message:
      nextStatus === "approved"
        ? `Your submission "${submission.title}" has been verified and published.`
        : `Your submission "${submission.title}" status is now: ${nextStatus}. ${updatedSubmission.moderatorNotes ?? ""}`,
    linkUrl: "/dashboard",
  });

  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: `MODERATION_${parsed.data.action.toUpperCase()}`,
    targetCollection: COLLECTIONS.SUBMISSIONS,
    targetId: submission.id,
    summary: `Marked submission "${submission.title}" as ${nextStatus}`,
  });

  return NextResponse.json({ submission: updatedSubmission, publishedResourceId });
}
