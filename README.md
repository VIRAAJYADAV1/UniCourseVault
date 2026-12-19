# UniCourseVault — India's All-in-One Educational Resource Network

**Tagline:** *One Platform. Every Learning Resource.*

UniCourseVault is a production-ready educational resource discovery and curation platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Firebase (Auth, Firestore, Storage, Cloud Functions, App Check)**, **PDF.js**, **Zod**, and **Vitest**.

---

## Key Capabilities

- **Multi-Level Indian Academic Taxonomy:**
  `Category → Course → Specialization → University → Academic Year → Semester/Term → Subject → Unit → Topic → Resource`
  Supports distinct university syllabus versions and structures (Semester, Annual/Year, Trimester) across UG, PG, Diploma, Certificate, Professional, and Research tracks (BCA, MCA, B.Tech, M.Tech, B.Sc, M.Sc, BBA, MBA, B.Com, M.Com, ITI, Polytechnic, and extensible via Admin).
- **26+ Public Discovery & Compliance Pages:** Home, Categories, Category Details, Courses, Course Details, Specialization Details, Universities, University Details, Semester Details, Subject Details, Unit Details, Resource Details (with PDF.js preview), Search Results, Trending, Latest, Most Downloaded, OER, Contributors, About, Contact, Help, Privacy, Terms, Copyright Policy, Community Guidelines, and Report Resource.
- **Typo-Tolerant Search & Multi-Facet Filtering:** Filter by Category, Course, Specialization, University, State, Semester/Term, Academic Year, Subject, Resource Type, Language, File Type, and Verification Status, with instant suggestions and recent/popular searches.
- **10-Step Moderated Community Contributions:** Authenticated users can upload permitted files (verified by extension, MIME type, size, and binary magic bytes) or submit authorized OER URLs. All submissions enter the moderation queue (`pending`) and require moderator approval before public listing.
- **24-Module Protected Admin Console (`/admin`):** Server-side RBAC (`super_admin`, `admin`, `moderator`, `university_manager`, `contributor`, `student`), full taxonomy CRUD, moderation queue, live GitHub REST API repository discovery, copyright & spam report handling, audit logs, SEO dashboard, analytics, and system settings.
- **Technical SEO & Security:** SSR/dynamic rendering, canonical URLs, dynamic `sitemap.xml`, `robots.txt`, Schema.org JSON-LD (`EducationalOrganization`, `BreadcrumbList`, `Course`, `LearningResource`), CSP/HSTS/X-Frame-Options headers, CSRF origin checks, rate limiting, `firestore.rules`, and `storage.rules`.

---

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set at least `EDUVAULT_SESSION_SECRET` (32+ random characters).
   - By default (`EDUVAULT_STORAGE_DRIVER=local`), UniCourseVault persists all 25 collections to `.data/eduvault.json` and file uploads to `.data/uploads/` so you can run, test, and verify every workflow immediately without cloud credentials.
   - To run against live **Firebase (Auth + Cloud Firestore + Storage)**, set `EDUVAULT_STORAGE_DRIVER=firestore` and fill in your Firebase Client + Admin SDK environment variables (see [docs/DEPLOYMENT_AND_SECURITY.md](docs/DEPLOYMENT_AND_SECURITY.md)).

3. **Seed & Migrate Database:**
   ```bash
   npm run seed
   npm run migrate
   ```

4. **Start Development Server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Admin Account Setup (No Default Public Admin)

UniCourseVault intentionally **never** seeds a default publicly accessible admin account.
To create your first `super_admin`:
1. Register a normal account at `/register`.
2. Promote that email from the server CLI:
   ```bash
   npx tsx scripts/bootstrap-admin.ts your-admin-email@example.com
   ```
3. Sign out and sign back in to refresh your role session.

---

## Verification Commands

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Unit, integration, security, and E2E flow tests (Vitest)
npm run build       # Production Next.js build
```

See also:
- [Database Schema & Architecture](docs/ARCHITECTURE_AND_DATABASE.md)
- [Firebase Setup, Deployment, Security & Backup Guide](docs/DEPLOYMENT_AND_SECURITY.md)
