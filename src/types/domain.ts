export type UserRole =
  | "super_admin"
  | "admin"
  | "moderator"
  | "university_manager"
  | "contributor"
  | "student";

export type QualificationLevel =
  | "undergraduate"
  | "postgraduate"
  | "diploma"
  | "certificate"
  | "professional"
  | "research";

export type InstitutionType =
  | "central_university"
  | "state_university"
  | "private_university"
  | "deemed_university"
  | "open_university"
  | "autonomous_institution"
  | "iit"
  | "nit"
  | "iim"
  | "aiims"
  | "ini"
  | "affiliated_college"
  | "technical_institution";

export type AcademicStructureType = "semester" | "year" | "trimester";

export type ResourceType =
  | "study_notes"
  | "handwritten_notes"
  | "pdf_notes"
  | "previous_year_questions"
  | "solved_papers"
  | "important_questions"
  | "question_banks"
  | "assignments"
  | "assignment_solutions"
  | "practical_files"
  | "lab_manuals"
  | "reference_books"
  | "open_textbooks"
  | "video_lectures"
  | "audio_lessons"
  | "projects"
  | "research_papers"
  | "syllabus_documents"
  | "course_materials";

export type ResourceStatus =
  | "pending"
  | "under_review"
  | "approved"
  | "rejected"
  | "reported"
  | "archived";

export type VerificationStatus = "verified" | "pending_verification" | "unverified";

export type ReportType = "copyright" | "spam" | "incorrect" | "broken_link" | "inappropriate";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Course {
  id: string;
  categoryId: string;
  name: string;
  shortName: string;
  slug: string;
  qualificationLevel: QualificationLevel;
  durationYears: number;
  academicStructure: AcademicStructureType;
  totalTerms: number;
  description: string;
  eligibility?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Specialization {
  id: string;
  courseId: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface University {
  id: string;
  institutionId: string;
  officialName: string;
  shortName: string;
  slug: string;
  institutionType: InstitutionType;
  state: string;
  district: string;
  officialWebsite: string;
  recognitionInfo: string;
  accreditationInfo: string;
  approvalInfo: string;
  availableCourseIds: string[];
  officialSyllabusUrls: string[];
  verificationStatus: VerificationStatus;
  lastVerifiedDate: string;
  sourceReferenceUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Institution {
  id: string;
  name: string;
  slug: string;
  institutionType: InstitutionType;
  parentUniversityId?: string;
  state: string;
  district: string;
  officialWebsite: string;
  recognitionInfo: string;
  approvalInfo: string;
  verificationStatus: VerificationStatus;
  lastVerifiedDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface AcademicSession {
  id: string;
  universityId: string;
  courseId: string;
  label: string;
  startYear: number;
  endYear: number;
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SyllabusVersion {
  id: string;
  universityId: string;
  courseId: string;
  specializationId?: string;
  academicSessionId?: string;
  versionName: string;
  effectiveFromYear: number;
  structureType: AcademicStructureType;
  termNumber: number;
  termSlug: string;
  termLabel: string;
  officialSyllabusUrl?: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  categoryId: string;
  courseId: string;
  specializationId?: string;
  universityId: string;
  syllabusVersionId: string;
  termNumber: number;
  termSlug: string;
  code: string;
  name: string;
  slug: string;
  credits?: number;
  description: string;
  isElective: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Unit {
  id: string;
  subjectId: string;
  unitNumber: number;
  name: string;
  slug: string;
  description: string;
  syllabusOutline: string;
  createdAt: string;
  updatedAt: string;
}

export interface Topic {
  id: string;
  unitId: string;
  subjectId: string;
  name: string;
  slug: string;
  description: string;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface Resource {
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  courseId: string;
  specializationId?: string;
  universityId: string;
  academicYear: string;
  termType: AcademicStructureType;
  termNumber: number;
  termSlug: string;
  subjectId: string;
  unitId?: string;
  topicId?: string;
  resourceType: ResourceType;
  language: string;
  sourceUrl: string;
  storagePath?: string;
  originalAuthor: string;
  contributorId: string;
  contributorName: string;
  license: string;
  permissionConfirmed: boolean;
  isOpenEducationalResource: boolean;
  fileFormat: string;
  fileSizeBytes: number;
  status: ResourceStatus;
  verificationStatus: VerificationStatus;
  viewCount: number;
  downloadCount: number;
  ratingAverage: number;
  ratingCount: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SourceRegistryEntry {
  id: string;
  name: string;
  sourceType: "university_website" | "official_portal" | "oer" | "github_repo" | "public_course_site";
  url: string;
  description: string;
  license: string;
  categoryId?: string;
  courseId?: string;
  universityId?: string;
  status: "pending" | "approved" | "rejected" | "archived";
  lastCheckedDate: string;
  metadata?: Record<string, string | number | boolean>;
  createdAt: string;
  updatedAt: string;
}

export interface ContributorProfile {
  id: string;
  userId: string;
  displayName: string;
  bio: string;
  institutionName?: string;
  badges: string[];
  approvedSubmissionsCount: number;
  totalSubmissionsCount: number;
  helpfulVotesCount: number;
  isVerifiedEducator: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  role: UserRole;
  photoUrl?: string;
  preferredCourseIds: string[];
  preferredUniversityId?: string;
  notificationSettings: {
    emailModerationUpdates: boolean;
    emailNewResources: boolean;
    inAppAlerts: boolean;
  };
  passwordHash?: string;
  loginCount?: number;
  lastLoginAt?: string;
  isDisabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Submission {
  id: string;
  submittedByUserId: string;
  submittedByName: string;
  submissionKind: "resource" | "suggest_university" | "suggest_course";
  categoryId: string;
  courseId?: string;
  specializationId?: string;
  universityId?: string;
  academicYear?: string;
  termNumber?: number;
  termSlug?: string;
  subjectId?: string;
  unitId?: string;
  resourceType?: ResourceType;
  title: string;
  description: string;
  language?: string;
  sourceUrl?: string;
  storagePath?: string;
  fileFormat?: string;
  fileSizeBytes?: number;
  originalAuthor?: string;
  license?: string;
  ownershipOrPermissionConfirmed: boolean;
  suggestedPayload?: Record<string, string>;
  duplicateWarningResourceId?: string;
  status: ResourceStatus;
  moderatorNotes?: string;
  reviewedByUserId?: string;
  reviewedAt?: string;
  publishedResourceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ModerationQueueItem {
  id: string;
  submissionId: string;
  targetType: "submission" | "source" | "report";
  title: string;
  submittedByUserId: string;
  submittedByName: string;
  priority: "low" | "normal" | "high";
  status: ResourceStatus;
  assignedModeratorId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceReport {
  id: string;
  resourceId?: string;
  resourceTitle?: string;
  resourceUrl?: string;
  reportType: ReportType;
  reason: string;
  details: string;
  reporterEmail: string;
  reporterUserId?: string;
  status: "open" | "investigating" | "resolved" | "dismissed";
  resolutionNotes?: string;
  resolvedByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceReview {
  id: string;
  resourceId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformReview {
  id: string;
  reviewerName: string;
  courseOrStream: string;
  rating: number;
  comment: string;
  isFeatured?: boolean;
  createdAt: string;
}

export interface Bookmark {
  id: string;
  userId: string;
  resourceId: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorUserId: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "reviewed" | "replied";
  createdAt: string;
}

export interface SearchQueryLog {
  id: string;
  query: string;
  normalizedQuery: string;
  resultCount: number;
  createdAt: string;
}

export interface UserActivity {
  id: string;
  userId: string;
  resourceId: string;
  activityType: "view" | "download";
  createdAt: string;
}

export interface SystemSettings {
  id: "global";
  maxUploadSizeMb: number;
  allowedFileExtensions: string[];
  requireEmailVerificationForSubmissions: boolean;
  maintenanceMode: boolean;
  googleSiteVerificationCode: string;
  gaMeasurementId: string;
  enableAnalyticsConsentBanner: boolean;
  updatedAt: string;
}
