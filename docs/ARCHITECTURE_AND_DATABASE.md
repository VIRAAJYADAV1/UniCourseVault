# UniCourseVault Architecture & Firestore Schema

## Architectural Layers

1. **Presentation & SEO Layer (`src/app/`, `src/components/`)**
   - Server Components fetch verified data directly from the repository layer for SEO-crawlable public pages (`/` through `/resources/[resourceSlug]`) with canonical URLs and Schema.org JSON-LD.
   - Client Components handle interactive filtering, instant search suggestions, PDF.js canvas previews, bookmarks, ratings, and admin CRUD tables.
2. **API & Security Boundary (`src/app/api/`, `src/lib/security/`, `src/lib/auth/`)**
   - Every mutating endpoint validates same-origin CSRF checks, sliding-window rate limits, Zod schemas, and server-side RBAC permissions (`requireApiPermission`).
3. **Repository & Search Layer (`src/lib/db/repository.ts`, `src/lib/search/search-engine.ts`)**
   - Abstracts Cloud Firestore (`firebase-admin`) and local persistent file storage (`.data/eduvault.json`) behind one typed interface.
   - Search engine supports multi-facet filtering, Levenshtein typo tolerance, relevance ranking, and pagination, with optional hooks for Typesense or Meilisearch.

---

## Database Collections (25 Normalized Collections)

| Collection | Primary Purpose | Key Fields |
|---|---|---|
| `categories` | Master academic categories | `id`, `name`, `slug`, `displayOrder`, `isActive` |
| `courses` | Degree/diploma/certificate programmes | `id`, `categoryId`, `shortName`, `slug`, `qualificationLevel`, `academicStructure`, `totalTerms` |
| `specializations` | Branch/stream specializations | `id`, `courseId`, `categoryId`, `name`, `slug` |
| `institutions` | Parent institutions & colleges | `id`, `name`, `institutionType`, `state`, `recognitionInfo`, `approvalInfo` |
| `universities` | University registry with separate recognition/accreditation/approval | `id`, `institutionId`, `officialName`, `slug`, `availableCourseIds`, `officialSyllabusUrls`, `verificationStatus` |
| `academic_sessions` | Cohort years per university & course | `id`, `universityId`, `courseId`, `label`, `isCurrent` |
| `syllabus_versions` | University-specific scheme/term mappings | `id`, `universityId`, `courseId`, `versionName`, `termSlug`, `officialSyllabusUrl` |
| `subjects` | Course subjects with university codes | `id`, `courseId`, `universityId`, `syllabusVersionId`, `termSlug`, `code`, `name`, `slug` |
| `units` | Syllabus units inside a subject | `id`, `subjectId`, `unitNumber`, `name`, `slug`, `syllabusOutline` |
| `topics` | Granular topics inside a unit | `id`, `unitId`, `subjectId`, `name`, `orderIndex` |
| `resources` | Approved & moderated learning resources | `id`, `slug`, `categoryId`, `courseId`, `universityId`, `subjectId`, `resourceType`, `sourceUrl`, `license`, `status`, `verificationStatus` |
| `source_registry` | Approved/pending OER portals & GitHub repos | `id`, `name`, `sourceType`, `url`, `license`, `status`, `lastCheckedDate` |
| `contributors` | Public contributor stats & earned badges | `id`, `userId`, `displayName`, `badges`, `approvedSubmissionsCount`, `isVerifiedEducator` |
| `user_profiles` | User accounts, roles & preferences | `id`, `email`, `role`, `preferredCourseIds`, `notificationSettings`, `isDisabled` |
| `submissions` | Pending/reviewed community submissions | `id`, `submittedByUserId`, `status`, `ownershipOrPermissionConfirmed`, `publishedResourceId` |
| `moderation_queue` | Prioritized review queue items | `id`, `submissionId`, `priority`, `status`, `assignedModeratorId` |
| `reports` | Copyright, spam & broken link reports | `id`, `resourceId`, `reportType`, `status`, `resolutionNotes` |
| `reviews` | Authenticated student ratings & comments | `id`, `resourceId`, `userId`, `rating`, `comment` |
| `bookmarks` | User-saved resources | `id`, `userId`, `resourceId` |
| `audit_logs` | Immutable admin & moderator action logs | `id`, `actorUserId`, `actorRole`, `action`, `targetCollection`, `targetId` |
| `notifications` | In-app moderation & system alerts | `id`, `userId`, `title`, `message`, `isRead` |
| `contact_messages` | Public contact form inquiries | `id`, `name`, `email`, `subject`, `message` |
| `search_queries` | Logged searches for popular query insights | `id`, `query`, `normalizedQuery`, `resultCount` |
| `user_activity` | Real view/download history per user | `id`, `userId`, `resourceId`, `activityType` |
| `system_settings` | Global platform settings (`global`) | `maxUploadSizeMb`, `googleSiteVerificationCode`, `gaMeasurementId` |
