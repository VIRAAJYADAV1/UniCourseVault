import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { CollectionName, COLLECTIONS } from "./collections";
import {
  DEFAULT_SYSTEM_SETTINGS,
  SEED_ACADEMIC_SESSIONS,
  SEED_CATEGORIES,
  SEED_CONTRIBUTORS,
  SEED_COURSES,
  SEED_INSTITUTIONS,
  SEED_PLATFORM_REVIEWS,
  SEED_RESOURCES,
  SEED_SOURCE_REGISTRY,
  SEED_SPECIALIZATIONS,
  SEED_SUBJECTS,
  SEED_SYLLABUS_VERSIONS,
  SEED_TOPICS,
  SEED_UNITS,
  SEED_UNIVERSITIES,
} from "./seed-data";
import { getAdminFirestore, shouldUseFirestoreDriver } from "@/lib/firebase/admin";
import { sendTelegramAdminAlert } from "@/lib/notifications/telegram";
import {
  AuditLog,
  Bookmark,
  Category,
  ContactMessage,
  ContributorProfile,
  Course,
  ModerationQueueItem,
  Notification,
  PlatformReview,
  Resource,
  ResourceReport,
  ResourceReview,
  SearchQueryLog,
  SourceRegistryEntry,
  Specialization,
  Subject,
  Submission,
  SyllabusVersion,
  SystemSettings,
  Topic,
  Unit,
  University,
  UserActivity,
  UserProfile,
  UserRole,
} from "@/types/domain";

type DataStore = Record<CollectionName, Record<string, Record<string, unknown>>>;

function getLocalDataFilePath(): string {
  if (process.env.EDUVAULT_DATA_FILE) {
    return path.resolve(process.env.EDUVAULT_DATA_FILE);
  }
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), "eduvault", "eduvault.json");
  }
  return path.resolve(process.cwd(), ".data", "eduvault.json");
}

function buildInitialStore(): DataStore {
  const store = Object.values(COLLECTIONS).reduce((acc, col) => {
    acc[col] = {};
    return acc;
  }, {} as DataStore);

  const insertMany = <T extends { id: string }>(col: CollectionName, items: T[]) => {
    for (const item of items) {
      store[col][item.id] = item as unknown as Record<string, unknown>;
    }
  };

  insertMany(COLLECTIONS.CATEGORIES, SEED_CATEGORIES);
  insertMany(COLLECTIONS.COURSES, SEED_COURSES);
  insertMany(COLLECTIONS.SPECIALIZATIONS, SEED_SPECIALIZATIONS);
  insertMany(COLLECTIONS.INSTITUTIONS, SEED_INSTITUTIONS);
  insertMany(COLLECTIONS.UNIVERSITIES, SEED_UNIVERSITIES);
  insertMany(COLLECTIONS.ACADEMIC_SESSIONS, SEED_ACADEMIC_SESSIONS);
  insertMany(COLLECTIONS.SYLLABUS_VERSIONS, SEED_SYLLABUS_VERSIONS);
  insertMany(COLLECTIONS.SUBJECTS, SEED_SUBJECTS);
  insertMany(COLLECTIONS.UNITS, SEED_UNITS);
  insertMany(COLLECTIONS.TOPICS, SEED_TOPICS);
  insertMany(COLLECTIONS.RESOURCES, SEED_RESOURCES);
  insertMany(COLLECTIONS.SOURCE_REGISTRY, SEED_SOURCE_REGISTRY);
  insertMany(COLLECTIONS.CONTRIBUTORS, SEED_CONTRIBUTORS);
  insertMany(COLLECTIONS.PLATFORM_REVIEWS, SEED_PLATFORM_REVIEWS);
  store[COLLECTIONS.SYSTEM_SETTINGS]["global"] =
    DEFAULT_SYSTEM_SETTINGS as unknown as Record<string, unknown>;

  return store;
}

let cachedStore: DataStore | null = null;
let cachedFilePath: string | null = null;
let cachedMtimeMs = -1;

function readLocalStore(): DataStore {
  const filePath = getLocalDataFilePath();
  if (!fs.existsSync(filePath)) {
    const initial = buildInitialStore();
    try {
      writeLocalStore(initial);
    } catch {
      cachedStore = initial;
      cachedFilePath = filePath;
    }
    return initial;
  }
  try {
    const stat = fs.statSync(filePath);
    if (cachedStore && cachedFilePath === filePath && cachedMtimeMs === stat.mtimeMs) {
      return cachedStore;
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<DataStore>;
    const normalized = {} as DataStore;
    for (const col of Object.values(COLLECTIONS)) {
      normalized[col] = parsed[col] ?? {};
    }
    if (Object.keys(normalized[COLLECTIONS.PLATFORM_REVIEWS]).length === 0) {
      for (const item of SEED_PLATFORM_REVIEWS) {
        normalized[COLLECTIONS.PLATFORM_REVIEWS][item.id] =
          item as unknown as Record<string, unknown>;
      }
    }
    cachedStore = normalized;
    cachedFilePath = filePath;
    cachedMtimeMs = stat.mtimeMs;
    return normalized;
  } catch {
    const fallback = buildInitialStore();
    writeLocalStore(fallback);
    return fallback;
  }
}

function writeLocalStore(store: DataStore): void {
  const filePath = getLocalDataFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store), "utf8");
  fs.renameSync(tmpPath, filePath);
  try {
    cachedStore = store;
    cachedFilePath = filePath;
    cachedMtimeMs = fs.statSync(filePath).mtimeMs;
  } catch {
    cachedMtimeMs = -1;
  }
}

export async function listCollection<T>(collectionName: CollectionName): Promise<T[]> {
  if (shouldUseFirestoreDriver()) {
    const db = (await getAdminFirestore())!;
    const snap = await db.collection(collectionName).get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
  }
  const store = readLocalStore();
  return Object.values(store[collectionName] ?? {}) as unknown as T[];
}

export async function getById<T>(collectionName: CollectionName, id: string): Promise<T | null> {
  if (!id) return null;
  if (shouldUseFirestoreDriver()) {
    const db = (await getAdminFirestore())!;
    const doc = await db.collection(collectionName).doc(id).get();
    return doc.exists ? ({ id: doc.id, ...doc.data() } as T) : null;
  }
  const store = readLocalStore();
  const item = store[collectionName]?.[id];
  return item ? (item as unknown as T) : null;
}

export async function getBySlug<T extends { slug: string }>(
  collectionName: CollectionName,
  slug: string
): Promise<T | null> {
  if (!slug) return null;
  if (shouldUseFirestoreDriver()) {
    const db = (await getAdminFirestore())!;
    const snap = await db.collection(collectionName).where("slug", "==", slug).limit(1).get();
    if (snap.empty) return null;
    const doc = snap.docs[0]!;
    return { id: doc.id, ...doc.data() } as unknown as T;
  }
  const items = await listCollection<T>(collectionName);
  return items.find((item) => item.slug === slug) ?? null;
}

export async function upsertDoc<T extends { id: string }>(
  collectionName: CollectionName,
  docData: T
): Promise<T> {
  if (shouldUseFirestoreDriver()) {
    const db = (await getAdminFirestore())!;
    await db.collection(collectionName).doc(docData.id).set(docData, { merge: true });
    return docData;
  }
  const store = readLocalStore();
  if (!store[collectionName]) {
    store[collectionName] = {};
  }
  store[collectionName][docData.id] = docData as unknown as Record<string, unknown>;
  writeLocalStore(store);
  return docData;
}

export async function deleteDoc(collectionName: CollectionName, id: string): Promise<boolean> {
  if (shouldUseFirestoreDriver()) {
    const db = (await getAdminFirestore())!;
    await db.collection(collectionName).doc(id).delete();
    return true;
  }
  const store = readLocalStore();
  if (store[collectionName]?.[id]) {
    delete store[collectionName][id];
    writeLocalStore(store);
    return true;
  }
  return false;
}

export async function getUserByEmail(email: string): Promise<UserProfile | null> {
  const normalized = email.trim().toLowerCase();
  if (shouldUseFirestoreDriver()) {
    const db = (await getAdminFirestore())!;
    const snap = await db
      .collection(COLLECTIONS.USER_PROFILES)
      .where("email", "==", normalized)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0]!;
    return { id: doc.id, ...doc.data() } as UserProfile;
  }
  const users = await listCollection<UserProfile>(COLLECTIONS.USER_PROFILES);
  return users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export async function createAuditLog(params: {
  actorUserId: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<AuditLog> {
  const log: AuditLog = {
    id: `audit-${crypto.randomUUID()}`,
    ...params,
    createdAt: new Date().toISOString(),
  };
  const saved = await upsertDoc(COLLECTIONS.AUDIT_LOGS, log);
  if (params.action !== "user_login") {
    void sendTelegramAdminAlert(
      `Site Change / Admin Action\nAction: ${params.action}\nBy: ${params.actorEmail} (${params.actorRole})\nTarget: ${params.targetCollection}/${params.targetId}\nSummary: ${params.summary}`
    );
  }
  return saved;
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  linkUrl?: string;
}): Promise<Notification> {
  const notif: Notification = {
    id: `notif-${crypto.randomUUID()}`,
    userId: params.userId,
    title: params.title,
    message: params.message,
    linkUrl: params.linkUrl,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  return upsertDoc(COLLECTIONS.NOTIFICATIONS, notif);
}

export async function recordUserActivity(params: {
  userId: string;
  resourceId: string;
  activityType: "view" | "download";
}): Promise<void> {
  const activity: UserActivity = {
    id: `act-${crypto.randomUUID()}`,
    userId: params.userId,
    resourceId: params.resourceId,
    activityType: params.activityType,
    createdAt: new Date().toISOString(),
  };
  await upsertDoc(COLLECTIONS.USER_ACTIVITY, activity);
}

export async function incrementResourceCounter(
  resourceId: string,
  field: "viewCount" | "downloadCount"
): Promise<Resource | null> {
  const res = await getById<Resource>(COLLECTIONS.RESOURCES, resourceId);
  if (!res) return null;
  const updated: Resource = {
    ...res,
    [field]: (res[field] ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  return upsertDoc(COLLECTIONS.RESOURCES, updated);
}

export async function getSystemSettings(): Promise<SystemSettings> {
  const existing = await getById<SystemSettings>(COLLECTIONS.SYSTEM_SETTINGS, "global");
  return existing ?? DEFAULT_SYSTEM_SETTINGS;
}

export async function getPlatformStats() {
  const [
    categories,
    courses,
    specializations,
    universities,
    subjects,
    resources,
    submissions,
    reports,
    users,
    sources,
    contributors,
  ] = await Promise.all([
    listCollection<Category>(COLLECTIONS.CATEGORIES),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<Specialization>(COLLECTIONS.SPECIALIZATIONS),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
    listCollection<Resource>(COLLECTIONS.RESOURCES),
    listCollection<Submission>(COLLECTIONS.SUBMISSIONS),
    listCollection<ResourceReport>(COLLECTIONS.REPORTS),
    listCollection<UserProfile>(COLLECTIONS.USER_PROFILES),
    listCollection<SourceRegistryEntry>(COLLECTIONS.SOURCE_REGISTRY),
    listCollection<ContributorProfile>(COLLECTIONS.CONTRIBUTORS),
  ]);

  const approvedResources = resources.filter((r) => r.status === "approved");
  const pendingSubmissions = submissions.filter(
    (s) => s.status === "pending" || s.status === "under_review"
  );
  const openReports = reports.filter((r) => r.status === "open" || r.status === "investigating");

  return {
    totalCategories: categories.filter((c) => c.isActive).length,
    totalCourses: courses.filter((c) => c.isActive).length,
    totalSpecializations: specializations.filter((s) => s.isActive).length,
    totalUniversities: universities.length,
    totalSubjects: subjects.length,
    totalApprovedResources: approvedResources.length,
    totalOerResources: approvedResources.filter((r) => r.isOpenEducationalResource).length,
    totalPendingSubmissions: pendingSubmissions.length,
    totalOpenReports: openReports.length,
    totalUsers: users.length,
    totalRealLogins: users.filter((u) => (u.loginCount ?? 0) > 0).length,
    totalVerifiedUsers: users.filter((u) => u.emailVerified).length,
    totalContributors: contributors.length,
    totalSources: sources.length,
    totalDownloads: approvedResources.reduce((sum, r) => sum + (r.downloadCount || 0), 0),
    totalViews: approvedResources.reduce((sum, r) => sum + (r.viewCount || 0), 0),
  };
}

const recentSearchLogCache = new Map<string, number>();

export async function logSearchQuery(query: string, resultCount: number): Promise<void> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return;
  const normalizedQuery = trimmed.toLowerCase().slice(0, 120);
  const nowMs = Date.now();
  const lastLogged = recentSearchLogCache.get(normalizedQuery);
  if (lastLogged && nowMs - lastLogged < 30_000) {
    return;
  }
  recentSearchLogCache.set(normalizedQuery, nowMs);
  const entry: SearchQueryLog = {
    id: `sq-${crypto.randomUUID()}`,
    query: trimmed.slice(0, 120),
    normalizedQuery,
    resultCount,
    createdAt: new Date(nowMs).toISOString(),
  };
  await upsertDoc(COLLECTIONS.SEARCH_QUERIES, entry);
}

export async function getPopularSearches(limit = 6): Promise<{ query: string; count: number }[]> {
  const logs = await listCollection<SearchQueryLog>(COLLECTIONS.SEARCH_QUERIES);
  const counts = new Map<string, { query: string; count: number }>();
  for (const log of logs) {
    const prev = counts.get(log.normalizedQuery);
    if (prev) {
      prev.count += 1;
    } else {
      counts.set(log.normalizedQuery, { query: log.query, count: 1 });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export async function getSyllabusVersions(): Promise<SyllabusVersion[]> {
  return listCollection<SyllabusVersion>(COLLECTIONS.SYLLABUS_VERSIONS);
}

export async function getUnits(): Promise<Unit[]> {
  return listCollection<Unit>(COLLECTIONS.UNITS);
}

export async function getTopics(): Promise<Topic[]> {
  return listCollection<Topic>(COLLECTIONS.TOPICS);
}

export async function getBookmarksForUser(userId: string): Promise<Bookmark[]> {
  const all = await listCollection<Bookmark>(COLLECTIONS.BOOKMARKS);
  return all.filter((b) => b.userId === userId);
}

export async function getReviewsForResource(resourceId: string): Promise<ResourceReview[]> {
  const all = await listCollection<ResourceReview>(COLLECTIONS.REVIEWS);
  return all
    .filter((r) => r.resourceId === resourceId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getModerationQueue(): Promise<ModerationQueueItem[]> {
  const all = await listCollection<ModerationQueueItem>(COLLECTIONS.MODERATION_QUEUE);
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getContactMessages(): Promise<ContactMessage[]> {
  const all = await listCollection<ContactMessage>(COLLECTIONS.CONTACT_MESSAGES);
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPlatformReviews(): Promise<PlatformReview[]> {
  const all = await listCollection<PlatformReview>(COLLECTIONS.PLATFORM_REVIEWS);
  const items = all.length > 0 ? all : SEED_PLATFORM_REVIEWS;
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function resetAndSeedLocalStore(): Promise<void> {
  const initial = buildInitialStore();
  writeLocalStore(initial);
}
