# UniCourseVault Deployment, Firebase, Security & Recovery Guide

## 1. Firebase Project Setup

1. Create a Firebase project in the Firebase Console.
2. Enable **Firebase Authentication** (Email/Password and optionally Google provider).
3. Enable **Cloud Firestore** in production mode.
4. Enable **Firebase Storage**.
5. Enable **Firebase App Check** (reCAPTCHA v3) and set `NEXT_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY`.
6. Generate a Service Account JSON in Firebase Project Settings → Service Accounts (for `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` — **never** expose these to client code).

## 2. Deploy Security Rules, Indexes & Cloud Functions

```bash
npm install -g firebase-tools
firebase login
firebase use --add

# Deploy Firestore rules, Storage rules, and composite indexes
firebase deploy --only firestore:rules,firestore:indexes,storage

# Build and deploy Cloud Functions
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

## 3. Running Firebase Emulator Suite Locally

Note: The Firebase Emulator Suite requires **Java JDK 11+** installed on your machine.
```bash
firebase emulators:start
```
Then set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, `FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199`, and `EDUVAULT_STORAGE_DRIVER=firestore` to test directly against emulators.

## 4. Production Hosting (Vercel or Firebase App Hosting)

1. Set all environment variables from `.env.example` in your hosting provider dashboard (`EDUVAULT_STORAGE_DRIVER=firestore`, `EDUVAULT_SESSION_SECRET`, Firebase Client + Admin vars, optional `GITHUB_API_TOKEN`, `NEXT_PUBLIC_SITE_URL`).
2. Run initial non-destructive seed:
   ```bash
   EDUVAULT_STORAGE_DRIVER=firestore npm run seed
   ```
3. Register your primary admin account via `/register`, then promote it:
   ```bash
   EDUVAULT_STORAGE_DRIVER=firestore npx tsx scripts/bootstrap-admin.ts admin@yourdomain.in
   ```

## 5. Security Controls Summary

- **RBAC Enforcement:** Verified server-side in `src/lib/auth/server-auth.ts` + `src/lib/security/rbac.ts` and mirrored in `firestore.rules` / `storage.rules` via Firebase Custom Claims.
- **File Upload Safety:** Validates file extension, MIME type, size limit, and binary magic bytes (`%PDF-`, PNG, JPEG, OpenXML ZIP, rejecting PE `MZ`, ELF, and `#!` scripts) before storage. Pending uploads are never publicly served until a moderator approves the submission.
- **HTTP Security Headers:** CSP, HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy` configured in `next.config.ts`.

## 6. Backup & Recovery Strategy

1. **Automated Cloud Firestore Backups:** Enable scheduled daily Firestore exports to a dedicated Google Cloud Storage bucket with object versioning and retention lock:
   ```bash
   gcloud firestore export gs://YOUR_BACKUP_BUCKET/$(date +%Y-%m-%d)
   ```
2. **Storage Bucket Versioning:** Enable Object Versioning on your Firebase Storage bucket to protect uploaded educational materials against accidental deletion.
3. **Recovery Drill:** Restore into a staging Firebase project using `gcloud firestore import gs://YOUR_BACKUP_BUCKET/DATE` and verify `npm run migrate` before switching DNS.
4. **Never Delete Production Data:** `scripts/seed.ts` and `scripts/migrate.ts` are strictly non-destructive and skip/merge existing records.
