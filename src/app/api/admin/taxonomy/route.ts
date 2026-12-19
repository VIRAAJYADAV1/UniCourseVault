import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { CollectionName, COLLECTIONS } from "@/lib/db/collections";
import { createAuditLog, deleteDoc, listCollection, upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { Permission } from "@/lib/security/rbac";
import { sanitizePlainText, sanitizeSlug } from "@/lib/security/sanitize";
import {
  categorySchema,
  courseSchema,
  specializationSchema,
  subjectSchema,
  topicSchema,
  unitSchema,
  universitySchema,
} from "@/lib/validation/schemas";

const TARGET_MAP: Record<
  string,
  { collection: CollectionName; permission: Permission }
> = {
  categories: { collection: COLLECTIONS.CATEGORIES, permission: "categories:manage" },
  courses: { collection: COLLECTIONS.COURSES, permission: "courses:manage" },
  specializations: { collection: COLLECTIONS.SPECIALIZATIONS, permission: "courses:manage" },
  universities: { collection: COLLECTIONS.UNIVERSITIES, permission: "universities:manage" },
  institutions: { collection: COLLECTIONS.INSTITUTIONS, permission: "universities:manage" },
  academic_sessions: { collection: COLLECTIONS.ACADEMIC_SESSIONS, permission: "syllabus:manage" },
  syllabus_versions: { collection: COLLECTIONS.SYLLABUS_VERSIONS, permission: "syllabus:manage" },
  subjects: { collection: COLLECTIONS.SUBJECTS, permission: "syllabus:manage" },
  units: { collection: COLLECTIONS.UNITS, permission: "syllabus:manage" },
  topics: { collection: COLLECTIONS.TOPICS, permission: "syllabus:manage" },
};

export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("target") ?? "categories";
  const cfg = TARGET_MAP[target];
  if (!cfg) {
    return NextResponse.json({ error: "Invalid taxonomy target." }, { status: 400 });
  }
  const auth = await requireApiPermission(request, "admin:access");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const items = await listCollection<Record<string, unknown>>(cfg.collection);
  return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const target = body?.target as string;
  const cfg = TARGET_MAP[target];
  if (!cfg) {
    return NextResponse.json({ error: "Invalid taxonomy target." }, { status: 400 });
  }

  const auth = await requireApiPermission(request, cfg.permission);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const payload = body?.data ?? {};
  const now = new Date().toISOString();
  let validated: Record<string, unknown>;

  try {
    switch (target) {
      case "categories": {
        const res = categorySchema.parse({
          ...payload,
          slug: sanitizeSlug(payload.slug || payload.name || ""),
        });
        validated = {
          ...res,
          name: sanitizePlainText(res.name),
          description: sanitizePlainText(res.description),
        };
        break;
      }
      case "courses": {
        const res = courseSchema.parse({
          ...payload,
          slug: sanitizeSlug(payload.slug || payload.shortName || payload.name || ""),
        });
        validated = {
          ...res,
          name: sanitizePlainText(res.name),
          shortName: sanitizePlainText(res.shortName),
          description: sanitizePlainText(res.description),
        };
        break;
      }
      case "specializations": {
        const res = specializationSchema.parse({
          ...payload,
          slug: sanitizeSlug(payload.slug || payload.name || ""),
        });
        validated = {
          ...res,
          name: sanitizePlainText(res.name),
          description: sanitizePlainText(res.description),
        };
        break;
      }
      case "universities": {
        const res = universitySchema.parse({
          ...payload,
          slug: sanitizeSlug(payload.slug || payload.shortName || payload.officialName || ""),
        });
        validated = res;
        break;
      }
      case "subjects": {
        const res = subjectSchema.parse({
          ...payload,
          slug: sanitizeSlug(payload.slug || payload.name || ""),
        });
        validated = res;
        break;
      }
      case "units": {
        const res = unitSchema.parse({
          ...payload,
          slug: sanitizeSlug(payload.slug || payload.name || ""),
        });
        validated = res;
        break;
      }
      case "topics": {
        const res = topicSchema.parse({
          ...payload,
          slug: sanitizeSlug(payload.slug || payload.name || ""),
        });
        validated = res;
        break;
      }
      default: {
        if (!payload.name && !payload.label && !payload.versionName) {
          return NextResponse.json({ error: "Name or label is required." }, { status: 400 });
        }
        validated = { ...payload };
      }
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Validation failed." },
      { status: 400 }
    );
  }

  const id = (typeof payload.id === "string" && payload.id) || `${target.slice(0, 4)}-${crypto.randomUUID()}`;
  const doc = {
    id,
    ...validated,
    createdAt: typeof payload.createdAt === "string" ? payload.createdAt : now,
    updatedAt: now,
  };

  await upsertDoc(cfg.collection, doc);
  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: `UPSERT_${target.toUpperCase()}`,
    targetCollection: cfg.collection,
    targetId: id,
    summary: `Saved ${target} record (${String(doc["name" as keyof typeof doc] ?? doc["officialName" as keyof typeof doc] ?? doc["label" as keyof typeof doc] ?? id)})`,
  });

  return NextResponse.json({ item: doc }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const target = request.nextUrl.searchParams.get("target") ?? "";
  const id = request.nextUrl.searchParams.get("id") ?? "";
  const cfg = TARGET_MAP[target];
  if (!cfg || !id) {
    return NextResponse.json({ error: "target and id are required." }, { status: 400 });
  }

  const auth = await requireApiPermission(request, cfg.permission);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await deleteDoc(cfg.collection, id);
  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: `DELETE_${target.toUpperCase()}`,
    targetCollection: cfg.collection,
    targetId: id,
    summary: `Deleted ${target} record ${id}`,
  });

  return NextResponse.json({ ok: true });
}
