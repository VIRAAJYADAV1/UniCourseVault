import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { getSystemSettings, listCollection, upsertDoc } from "@/lib/db/repository";
import { captureException } from "@/lib/monitoring/logger";
import { sendTelegramAdminAlert } from "@/lib/notifications/telegram";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { resourceSubmissionSchema } from "@/lib/validation/schemas";
import { ModerationQueueItem, Resource, Submission } from "@/types/domain";

export async function GET(request: NextRequest) {
  const auth = await requireApiUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const all = await listCollection<Submission>(COLLECTIONS.SUBMISSIONS);
  const mine = all
    .filter((s) => s.submittedByUserId === auth.user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ submissions: mine });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const auth = await requireApiUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const settings = await getSystemSettings();
  if (settings.requireEmailVerificationForSubmissions && !auth.user.emailVerified) {
    return NextResponse.json(
      { error: "Please verify your email address before submitting resources." },
      { status: 403 }
    );
  }

  const rl = checkRateLimit(`submit:${auth.user.id}`, 15, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Submission rate limit exceeded. Please wait before submitting more." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = resourceSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid submission fields." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const normalizedTitle = d.title.trim().toLowerCase();

    // Duplicate detection against existing approved resources and pending submissions
    const [existingResources, existingSubmissions] = await Promise.all([
      listCollection<Resource>(COLLECTIONS.RESOURCES),
      listCollection<Submission>(COLLECTIONS.SUBMISSIONS),
    ]);

    const duplicateResource = existingResources.find(
      (r) =>
        (d.sourceUrl && r.sourceUrl.toLowerCase() === d.sourceUrl.toLowerCase()) ||
        (d.subjectId &&
          r.subjectId === d.subjectId &&
          r.title.toLowerCase() === normalizedTitle)
    );

    const duplicatePending = existingSubmissions.find(
      (s) =>
        s.status === "pending" &&
        ((d.sourceUrl && s.sourceUrl?.toLowerCase() === d.sourceUrl.toLowerCase()) ||
          (d.subjectId &&
            s.subjectId === d.subjectId &&
            s.title.toLowerCase() === normalizedTitle))
    );

    if (duplicatePending) {
      return NextResponse.json(
        { error: "A matching submission is already pending moderation review." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const submissionId = `sub-${crypto.randomUUID()}`;
    const submission: Submission = {
      id: submissionId,
      submittedByUserId: auth.user.id,
      submittedByName: auth.user.displayName,
      submissionKind: d.submissionKind,
      categoryId: d.categoryId,
      courseId: d.courseId,
      specializationId: d.specializationId,
      universityId: d.universityId,
      academicYear: d.academicYear,
      termNumber: d.termNumber,
      termSlug: d.termSlug,
      subjectId: d.subjectId,
      unitId: d.unitId,
      resourceType: d.resourceType,
      title: sanitizePlainText(d.title),
      description: sanitizePlainText(d.description),
      language: d.language,
      sourceUrl: d.sourceUrl || (d.storagePath ? `/api/uploads/${d.storagePath}` : undefined),
      storagePath: d.storagePath,
      fileFormat: d.fileFormat ?? (d.sourceUrl ? "Web Link" : "PDF"),
      fileSizeBytes: d.fileSizeBytes ?? 0,
      originalAuthor: d.originalAuthor ? sanitizePlainText(d.originalAuthor) : auth.user.displayName,
      license: d.license ? sanitizePlainText(d.license) : "Contributor Permitted / OER",
      ownershipOrPermissionConfirmed: d.ownershipOrPermissionConfirmed,
      suggestedPayload: d.suggestedPayload,
      duplicateWarningResourceId: duplicateResource?.id,
      status: "pending", // Students can NEVER self-publish directly
      createdAt: now,
      updatedAt: now,
    };

    const queueItem: ModerationQueueItem = {
      id: `mod-${submissionId}`,
      submissionId,
      targetType: "submission",
      title: submission.title,
      submittedByUserId: auth.user.id,
      submittedByName: auth.user.displayName,
      priority: duplicateResource ? "high" : "normal",
      status: "pending",
      notes: duplicateResource
        ? `Possible duplicate of existing resource (${duplicateResource.id})`
        : undefined,
      createdAt: now,
      updatedAt: now,
    };

    await Promise.all([
      upsertDoc(COLLECTIONS.SUBMISSIONS, submission),
      upsertDoc(COLLECTIONS.MODERATION_QUEUE, queueItem),
    ]);

    void sendTelegramAdminAlert(
      `New Resource Submission Pending Review\nTitle: ${submission.title}\nBy: ${auth.user.displayName}\nType: ${submission.resourceType}`
    );

    return NextResponse.json(
      {
        submission,
        duplicateWarning: duplicateResource
          ? { id: duplicateResource.id, title: duplicateResource.title }
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    captureException(err, { route: "/api/submissions", userId: auth.user.id });
    return NextResponse.json({ error: "Failed to submit resource." }, { status: 500 });
  }
}
