import fs from "fs";
import path from "path";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/server-auth";
import { getSystemSettings } from "@/lib/db/repository";
import { getAdminStorage, shouldUseFirestoreDriver } from "@/lib/firebase/admin";
import { captureException } from "@/lib/monitoring/logger";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeFilename, validateUploadedFile } from "@/lib/security/sanitize";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const auth = await requireApiUser(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`upload:${auth.user.id}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload quota reached. Please try again later." },
      { status: 429 }
    );
  }

  try {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart form-data upload request." },
        { status: 400 }
      );
    }
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const settings = await getSystemSettings();
    const maxBytes = (settings.maxUploadSizeMb || 25) * 1024 * 1024;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validation = validateUploadedFile(buffer, file.name, file.type, maxBytes);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const safeName = sanitizeFilename(file.name);
    const objectName = `${crypto.randomUUID()}-${safeName}`;
    const relativePath = `${auth.user.id}/${objectName}`;

    if (shouldUseFirestoreDriver()) {
      const storage = await getAdminStorage();
      if (storage) {
        const bucket = storage.bucket();
        const remotePath = `submissions/${relativePath}`;
        await bucket.file(remotePath).save(buffer, {
          contentType: file.type || "application/octet-stream",
          metadata: {
            metadata: {
              uploadedBy: auth.user.id,
            },
          },
        });
        return NextResponse.json(
          {
            storagePath: `submissions/${relativePath}`,
            fileFormat: (validation.detectedExtension ?? ".pdf").replace(".", "").toUpperCase(),
            fileSizeBytes: buffer.length,
          },
          { status: 201 }
        );
      }
    }

    const baseDir = path.resolve(process.cwd(), ".data", "uploads", auth.user.id);
    fs.mkdirSync(baseDir, { recursive: true });
    const targetFile = path.join(baseDir, objectName);
    fs.writeFileSync(targetFile, buffer);

    return NextResponse.json(
      {
        storagePath: `submissions/${relativePath}`,
        fileFormat: (validation.detectedExtension ?? ".pdf").replace(".", "").toUpperCase(),
        fileSizeBytes: buffer.length,
      },
      { status: 201 }
    );
  } catch (err) {
    captureException(err, { route: "/api/uploads", userId: auth.user.id });
    return NextResponse.json({ error: "File upload failed." }, { status: 500 });
  }
}
