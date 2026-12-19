import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { createAuditLog, listCollection, upsertDoc } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { safeUrlSchema } from "@/lib/validation/schemas";
import { SourceRegistryEntry } from "@/types/domain";

const sourceSchema = z.object({
  id: z.string().trim().optional(),
  name: z.string().trim().min(2).max(160),
  sourceType: z.enum([
    "university_website",
    "official_portal",
    "oer",
    "github_repo",
    "public_course_site",
  ]),
  url: safeUrlSchema,
  description: z.string().trim().min(5).max(800),
  license: z.string().trim().min(2).max(120),
  status: z.enum(["pending", "approved", "rejected", "archived"]).default("pending"),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "sources:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const sources = await listCollection<SourceRegistryEntry>(COLLECTIONS.SOURCE_REGISTRY);
  return NextResponse.json({
    sources: sources.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiPermission(request, "sources:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = sourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid source entry." },
      { status: 400 }
    );
  }

  const existing = await listCollection<SourceRegistryEntry>(COLLECTIONS.SOURCE_REGISTRY);
  const duplicate = existing.find(
    (s) => s.url.toLowerCase() === parsed.data.url.toLowerCase() && s.id !== parsed.data.id
  );
  if (duplicate) {
    return NextResponse.json(
      { error: `Source URL already registered under "${duplicate.name}".` },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const id = parsed.data.id || `src-${crypto.randomUUID()}`;
  const entry: SourceRegistryEntry = {
    id,
    name: sanitizePlainText(parsed.data.name),
    sourceType: parsed.data.sourceType,
    url: parsed.data.url,
    description: sanitizePlainText(parsed.data.description),
    license: sanitizePlainText(parsed.data.license),
    status: parsed.data.status,
    lastCheckedDate: now.slice(0, 10),
    createdAt: now,
    updatedAt: now,
  };

  await upsertDoc(COLLECTIONS.SOURCE_REGISTRY, entry);
  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: "UPSERT_SOURCE_REGISTRY",
    targetCollection: COLLECTIONS.SOURCE_REGISTRY,
    targetId: id,
    summary: `Saved source "${entry.name}" (${entry.status})`,
  });

  return NextResponse.json({ source: entry }, { status: 201 });
}
