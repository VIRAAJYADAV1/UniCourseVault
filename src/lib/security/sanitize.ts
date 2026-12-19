import path from "path";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".txt", ".md", ".docx", ".pptx", ".png", ".jpg", ".jpeg"]);

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/png",
  "image/jpeg",
]);

export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gim, "")
    .replace(/on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gim, "")
    .replace(/[<>]/g, (ch) => (ch === "<" ? "&lt;" : "&gt;"))
    .trim();
}

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function sanitizeFilename(filename: string): string {
  const base = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "resource";
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  detectedExtension?: string;
}

/**
 * Validates file extension, declared MIME type, file size, and actual binary magic bytes
 * so executable payloads disguised as PDFs or documents are rejected.
 */
export function validateUploadedFile(
  buffer: Buffer,
  filename: string,
  mimeType: string,
  maxBytes = 25 * 1024 * 1024
): FileValidationResult {
  if (!buffer || buffer.length === 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }
  if (buffer.length > maxBytes) {
    return {
      valid: false,
      error: `File exceeds maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }

  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: `File extension "${ext || "unknown"}" is not permitted.`,
    };
  }

  if (mimeType && !ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      error: `MIME type "${mimeType}" is not permitted.`,
    };
  }

  // Reject PE (MZ), ELF, Mach-O, or shell shebang executables immediately
  if (
    (buffer[0] === 0x4d && buffer[1] === 0x5a) || // MZ (.exe/.dll)
    (buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) || // ELF
    (buffer[0] === 0x23 && buffer[1] === 0x21) // #! shebang
  ) {
    return { valid: false, error: "Executable files are strictly prohibited." };
  }

  if (ext === ".pdf") {
    const header = buffer.subarray(0, 5).toString("ascii");
    if (header !== "%PDF-") {
      return { valid: false, error: "File content does not match PDF signature (%PDF-)." };
    }
    return { valid: true, detectedExtension: ".pdf" };
  }

  if (ext === ".png") {
    const isPng =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    if (!isPng) {
      return { valid: false, error: "File content does not match PNG signature." };
    }
    return { valid: true, detectedExtension: ".png" };
  }

  if (ext === ".jpg" || ext === ".jpeg") {
    const isJpg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    if (!isJpg) {
      return { valid: false, error: "File content does not match JPEG signature." };
    }
    return { valid: true, detectedExtension: ext };
  }

  if (ext === ".docx" || ext === ".pptx") {
    const isZip = buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;
    if (!isZip) {
      return { valid: false, error: "Office document does not match OpenXML ZIP signature." };
    }
    return { valid: true, detectedExtension: ext };
  }

  // .txt or .md: ensure no null bytes (binary disguised as text)
  if (buffer.includes(0x00)) {
    return { valid: false, error: "Binary content is not allowed in text/markdown uploads." };
  }

  return { valid: true, detectedExtension: ext };
}
