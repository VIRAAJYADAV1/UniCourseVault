import { z } from "zod";

export const safeSlugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const lower = parsed.hostname.toLowerCase();
    // Block obvious SSRF / local metadata hosts in user-supplied external links
    if (
      lower === "localhost" ||
      lower === "127.0.0.1" ||
      lower === "0.0.0.0" ||
      lower === "169.254.169.254" ||
      lower.endsWith(".internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine((val) => isSafeHttpUrl(val), {
    message: "Please enter a valid public http:// or https:// URL.",
  });

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(safeSlugRegex, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().trim().min(10).max(500),
  icon: z.string().trim().min(1).max(40).default("BookOpen"),
  displayOrder: z.coerce.number().int().min(1).max(500).default(1),
  isActive: z.boolean().default(true),
});

export const courseSchema = z.object({
  categoryId: z.string().trim().min(1),
  name: z.string().trim().min(2).max(140),
  shortName: z.string().trim().min(2).max(40),
  slug: z.string().trim().regex(safeSlugRegex),
  qualificationLevel: z.enum([
    "undergraduate",
    "postgraduate",
    "diploma",
    "certificate",
    "professional",
    "research",
  ]),
  durationYears: z.coerce.number().min(0.5).max(8),
  academicStructure: z.enum(["semester", "year", "trimester"]),
  totalTerms: z.coerce.number().int().min(1).max(16),
  description: z.string().trim().min(10).max(800),
  eligibility: z.string().trim().max(300).optional(),
  isActive: z.boolean().default(true),
});

export const specializationSchema = z.object({
  courseId: z.string().trim().min(1),
  categoryId: z.string().trim().min(1),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(safeSlugRegex),
  description: z.string().trim().min(10).max(600),
  isActive: z.boolean().default(true),
});

export const universitySchema = z.object({
  institutionId: z.string().trim().min(1),
  officialName: z.string().trim().min(3).max(200),
  shortName: z.string().trim().min(2).max(40),
  slug: z.string().trim().regex(safeSlugRegex),
  institutionType: z.enum([
    "central_university",
    "state_university",
    "private_university",
    "deemed_university",
    "open_university",
    "autonomous_institution",
    "iit",
    "nit",
    "iim",
    "aiims",
    "ini",
    "affiliated_college",
    "technical_institution",
  ]),
  state: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  officialWebsite: safeUrlSchema,
  recognitionInfo: z.string().trim().min(2).max(300),
  accreditationInfo: z.string().trim().max(300).default("Not specified"),
  approvalInfo: z.string().trim().min(2).max(300),
  availableCourseIds: z.array(z.string().trim().min(1)).default([]),
  officialSyllabusUrls: z.array(safeUrlSchema).default([]),
  verificationStatus: z.enum(["verified", "pending_verification", "unverified"]).default("pending_verification"),
  lastVerifiedDate: z.string().trim().min(4),
  sourceReferenceUrl: safeUrlSchema.optional(),
});

export const subjectSchema = z.object({
  categoryId: z.string().trim().min(1),
  courseId: z.string().trim().min(1),
  specializationId: z.string().trim().optional(),
  universityId: z.string().trim().min(1),
  syllabusVersionId: z.string().trim().min(1),
  termNumber: z.coerce.number().int().min(1).max(16),
  termSlug: z.string().trim().regex(safeSlugRegex),
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().regex(safeSlugRegex),
  credits: z.coerce.number().min(0).max(20).optional(),
  description: z.string().trim().min(10).max(600),
  isElective: z.boolean().default(false),
});

export const unitSchema = z.object({
  subjectId: z.string().trim().min(1),
  unitNumber: z.coerce.number().int().min(1).max(20),
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().regex(safeSlugRegex),
  description: z.string().trim().min(5).max(600),
  syllabusOutline: z.string().trim().min(5).max(2000),
});

export const topicSchema = z.object({
  unitId: z.string().trim().min(1),
  subjectId: z.string().trim().min(1),
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().regex(safeSlugRegex),
  description: z.string().trim().min(5).max(600),
  orderIndex: z.coerce.number().int().min(1).max(100).default(1),
});

export const resourceTypeEnum = z.enum([
  "study_notes",
  "handwritten_notes",
  "pdf_notes",
  "previous_year_questions",
  "solved_papers",
  "important_questions",
  "question_banks",
  "assignments",
  "assignment_solutions",
  "practical_files",
  "lab_manuals",
  "reference_books",
  "open_textbooks",
  "video_lectures",
  "audio_lessons",
  "projects",
  "research_papers",
  "syllabus_documents",
  "course_materials",
]);

export const resourceSubmissionSchema = z
  .object({
    submissionKind: z.enum(["resource", "suggest_university", "suggest_course"]).default("resource"),
    categoryId: z.string().trim().min(1, "Select a category"),
    courseId: z.string().trim().optional(),
    specializationId: z.string().trim().optional(),
    universityId: z.string().trim().optional(),
    academicYear: z.string().trim().max(20).optional(),
    termNumber: z.coerce.number().int().min(1).max(16).optional(),
    termSlug: z.string().trim().max(60).optional(),
    subjectId: z.string().trim().optional(),
    unitId: z.string().trim().optional(),
    resourceType: resourceTypeEnum.optional(),
    title: z.string().trim().min(4, "Title must be at least 4 characters").max(180),
    description: z.string().trim().min(15, "Please add a clear description (min 15 chars)").max(1500),
    language: z.string().trim().min(2).max(40).default("English"),
    sourceUrl: z.string().trim().optional(),
    storagePath: z.string().trim().optional(),
    fileFormat: z.string().trim().max(20).optional(),
    fileSizeBytes: z.coerce.number().int().min(0).max(50 * 1024 * 1024).optional(),
    originalAuthor: z.string().trim().min(2).max(120).optional(),
    license: z.string().trim().min(2).max(120).optional(),
    ownershipOrPermissionConfirmed: z.boolean(),
    suggestedPayload: z.record(z.string()).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.ownershipOrPermissionConfirmed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ownershipOrPermissionConfirmed"],
        message: "You must confirm authorship, open license, or explicit sharing permission.",
      });
    }
    if (data.submissionKind === "resource") {
      if (!data.courseId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["courseId"], message: "Select a course" });
      }
      if (!data.universityId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["universityId"], message: "Select a university" });
      }
      if (!data.subjectId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["subjectId"], message: "Select a subject" });
      }
      if (!data.resourceType) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["resourceType"], message: "Select a resource type" });
      }
      const hasUrl = Boolean(data.sourceUrl && data.sourceUrl.length > 0);
      const hasFile = Boolean(data.storagePath && data.storagePath.length > 0);
      if (!hasUrl && !hasFile) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sourceUrl"],
          message: "Provide either an authorized external URL or upload a permitted file.",
        });
      }
      if (hasUrl && data.sourceUrl && !isSafeHttpUrl(data.sourceUrl)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sourceUrl"],
          message: "Please provide a valid public http:// or https:// URL.",
        });
      }
    }
  });

export const reportSchema = z.object({
  resourceId: z.string().trim().optional(),
  resourceTitle: z.string().trim().max(200).optional(),
  resourceUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isSafeHttpUrl(v), "Invalid URL"),
  reportType: z.enum(["copyright", "spam", "incorrect", "broken_link", "inappropriate"]),
  reason: z.string().trim().min(4).max(160),
  details: z.string().trim().min(15, "Provide enough detail for moderators to act").max(2000),
  reporterEmail: z.string().trim().email("Valid email required for report follow-up"),
});

export const reviewSchema = z.object({
  resourceId: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(800),
});

export const platformReviewSchema = z.object({
  reviewerName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  courseOrStream: z.string().trim().min(2, "Course or stream is required").max(80),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  comment: z.string().trim().min(8, "Please write at least 8 characters").max(400),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  subject: z.string().trim().min(4).max(150),
  message: z.string().trim().min(15).max(2000),
});
