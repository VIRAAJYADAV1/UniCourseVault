import { describe, expect, it, beforeEach } from "vitest";
import { canAccessAdmin, hasPermission } from "@/lib/security/rbac";
import {
  clearRateLimitBucketsForTest,
  checkRateLimit,
} from "@/lib/security/rate-limit";
import {
  sanitizePlainText,
  sanitizeSlug,
  validateUploadedFile,
} from "@/lib/security/sanitize";
import {
  hashPassword,
  signLocalSessionToken,
  verifyLocalSessionToken,
  verifyPassword,
} from "@/lib/security/session";
import {
  isSafeHttpUrl,
  registerSchema,
  reportSchema,
  resourceSubmissionSchema,
} from "@/lib/validation/schemas";

describe("Validation Schemas & URL Safety", () => {
  it("accepts strong registration passwords and rejects weak ones", () => {
    const valid = registerSchema.safeParse({
      displayName: "Aarav Sharma",
      email: "aarav@example.in",
      password: "Password123",
    });
    expect(valid.success).toBe(true);

    const weak = registerSchema.safeParse({
      displayName: "Aarav",
      email: "aarav@example.in",
      password: "weak",
    });
    expect(weak.success).toBe(false);
  });

  it("blocks SSRF/local metadata URLs and javascript: schemes", () => {
    expect(isSafeHttpUrl("https://nptel.ac.in/courses/106105171")).toBe(true);
    expect(isSafeHttpUrl("http://127.0.0.1:8080/secret")).toBe(false);
    expect(isSafeHttpUrl("http://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
  });

  it("requires ownership/permission confirmation on community submissions", () => {
    const rejected = resourceSubmissionSchema.safeParse({
      submissionKind: "resource",
      categoryId: "cat-computer-it",
      courseId: "course-bca",
      universityId: "uni-aktu",
      subjectId: "subj-comp-fund",
      resourceType: "study_notes",
      title: "Unit 1 Notes",
      description: "Detailed handwritten notes for unit 1 computer fundamentals.",
      sourceUrl: "https://example.org/notes.pdf",
      ownershipOrPermissionConfirmed: false,
    });
    expect(rejected.success).toBe(false);

    const accepted = resourceSubmissionSchema.safeParse({
      submissionKind: "resource",
      categoryId: "cat-computer-it",
      courseId: "course-bca",
      universityId: "uni-aktu",
      subjectId: "subj-comp-fund",
      resourceType: "study_notes",
      title: "Unit 1 Notes",
      description: "Detailed handwritten notes for unit 1 computer fundamentals.",
      sourceUrl: "https://example.org/notes.pdf",
      ownershipOrPermissionConfirmed: true,
    });
    expect(accepted.success).toBe(true);
  });

  it("validates report schema properly", () => {
    const res = reportSchema.safeParse({
      reportType: "copyright",
      reason: "Unauthorized copyrighted book",
      details: "This PDF reproduces chapter 3 of a commercial textbook without license.",
      reporterEmail: "legal@publisher.in",
    });
    expect(res.success).toBe(true);
  });
});

describe("Sanitization, File Magic Bytes & RBAC", () => {
  beforeEach(() => {
    clearRateLimitBucketsForTest();
  });

  it("strips XSS script tags and event handlers", () => {
    const dirty = `<script>alert(1)</script><img src=x onerror="steal()">Hello <b>World</b>`;
    const clean = sanitizePlainText(dirty);
    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("onerror=");
    expect(clean).toContain("Hello");
  });

  it("generates clean URL slugs", () => {
    expect(sanitizeSlug("BCA Semester 1 — Computer Fundamentals!")).toBe(
      "bca-semester-1-computer-fundamentals"
    );
  });

  it("rejects executables disguised as PDFs and accepts real PDF magic bytes", () => {
    const fakeExe = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03]); // MZ executable header
    const resFake = validateUploadedFile(fakeExe, "notes.pdf", "application/pdf");
    expect(resFake.valid).toBe(false);

    const realPdf = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF", "utf8");
    const resReal = validateUploadedFile(realPdf, "notes.pdf", "application/pdf");
    expect(resReal.valid).toBe(true);
    expect(resReal.detectedExtension).toBe(".pdf");
  });

  it("enforces least-privilege RBAC across roles", () => {
    expect(canAccessAdmin("student")).toBe(false);
    expect(canAccessAdmin("contributor")).toBe(false);
    expect(canAccessAdmin("moderator")).toBe(true);
    expect(hasPermission("moderator", "submissions:moderate")).toBe(true);
    expect(hasPermission("moderator", "users:manage")).toBe(false);
    expect(hasPermission("super_admin", "users:manage")).toBe(true);
    expect(hasPermission("super_admin", "settings:manage")).toBe(true);
  });

  it("hashes and verifies passwords & signs session tokens securely", () => {
    const hash = hashPassword("UniCourseVault@2026");
    expect(verifyPassword("UniCourseVault@2026", hash)).toBe(true);
    expect(verifyPassword("wrong-password", hash)).toBe(false);

    const token = signLocalSessionToken({
      id: "usr-1",
      email: "student@example.in",
      role: "student",
    });
    const decoded = verifyLocalSessionToken(token);
    expect(decoded?.uid).toBe("usr-1");
    expect(decoded?.role).toBe("student");
    expect(verifyLocalSessionToken(`${token}tampered`)).toBeNull();
  });

  it("enforces rate limits per key", () => {
    expect(checkRateLimit("test:ip", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("test:ip", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("test:ip", 2, 60_000).allowed).toBe(false);
  });
});
