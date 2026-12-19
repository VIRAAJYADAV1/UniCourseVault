import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserFromRequest } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { hasPermission } from "@/lib/security/rbac";
import { Resource } from "@/types/domain";

const CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length < 2 || segments.some((s) => s.includes("..") || s.includes("\\"))) {
    return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
  }

  // Expected format: /api/uploads/submissions/{userId}/{filename}
  const normalizedStoragePath = segments.join("/");
  const uploaderUserId = segments[0] === "submissions" ? segments[1] : segments[0];

  const approvedResources = await listCollection<Resource>(COLLECTIONS.RESOURCES);
  const isApprovedPublic = approvedResources.some(
    (r) =>
      r.status === "approved" &&
      (r.storagePath === normalizedStoragePath ||
        r.sourceUrl === `/api/uploads/${normalizedStoragePath}`)
  );

  if (!isApprovedPublic) {
    const user = await getCurrentUserFromRequest(request);
    const isOwner = Boolean(user && user.id === uploaderUserId);
    const isMod = Boolean(user && hasPermission(user.role, "submissions:moderate"));
    if (!isOwner && !isMod) {
      return NextResponse.json({ error: "Unauthorized file access." }, { status: 403 });
    }
  }

  const relativeInsideUploads =
    segments[0] === "submissions" ? segments.slice(1).join("/") : segments.join("/");
  const uploadRoot = path.resolve(process.cwd(), ".data", "uploads");
  const resolvedFile = path.resolve(uploadRoot, relativeInsideUploads);

  if (!resolvedFile.startsWith(uploadRoot + path.sep) || !fs.existsSync(resolvedFile)) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const ext = path.extname(resolvedFile).toLowerCase();
  const contentType = CONTENT_TYPES[ext] ?? "application/octet-stream";
  const fileBuffer = fs.readFileSync(resolvedFile);

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename="${path.basename(resolvedFile)}"`,
      "Cache-Control": isApprovedPublic ? "public, max-age=3600" : "private, no-store",
    },
  });
}
