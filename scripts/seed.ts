import { COLLECTIONS } from "../src/lib/db/collections";
import { getById, upsertDoc } from "../src/lib/db/repository";
import {
  DEFAULT_SYSTEM_SETTINGS,
  SEED_ACADEMIC_SESSIONS,
  SEED_CATEGORIES,
  SEED_CONTRIBUTORS,
  SEED_COURSES,
  SEED_INSTITUTIONS,
  SEED_RESOURCES,
  SEED_SOURCE_REGISTRY,
  SEED_SPECIALIZATIONS,
  SEED_SUBJECTS,
  SEED_SYLLABUS_VERSIONS,
  SEED_TOPICS,
  SEED_UNITS,
  SEED_UNIVERSITIES,
} from "../src/lib/db/seed-data";

async function seedIfMissing<T extends { id: string }>(
  collectionName: (typeof COLLECTIONS)[keyof typeof COLLECTIONS],
  items: T[]
): Promise<number> {
  let inserted = 0;
  for (const item of items) {
    const existing = await getById<T>(collectionName, item.id);
    if (!existing) {
      await upsertDoc(collectionName, item);
      inserted += 1;
    }
  }
  return inserted;
}

async function main() {
  console.log("Seeding UniCourseVault database (non-destructive merge)...");
  const counts = {
    categories: await seedIfMissing(COLLECTIONS.CATEGORIES, SEED_CATEGORIES),
    courses: await seedIfMissing(COLLECTIONS.COURSES, SEED_COURSES),
    specializations: await seedIfMissing(COLLECTIONS.SPECIALIZATIONS, SEED_SPECIALIZATIONS),
    institutions: await seedIfMissing(COLLECTIONS.INSTITUTIONS, SEED_INSTITUTIONS),
    universities: await seedIfMissing(COLLECTIONS.UNIVERSITIES, SEED_UNIVERSITIES),
    academicSessions: await seedIfMissing(COLLECTIONS.ACADEMIC_SESSIONS, SEED_ACADEMIC_SESSIONS),
    syllabusVersions: await seedIfMissing(COLLECTIONS.SYLLABUS_VERSIONS, SEED_SYLLABUS_VERSIONS),
    subjects: await seedIfMissing(COLLECTIONS.SUBJECTS, SEED_SUBJECTS),
    units: await seedIfMissing(COLLECTIONS.UNITS, SEED_UNITS),
    topics: await seedIfMissing(COLLECTIONS.TOPICS, SEED_TOPICS),
    resources: await seedIfMissing(COLLECTIONS.RESOURCES, SEED_RESOURCES),
    sources: await seedIfMissing(COLLECTIONS.SOURCE_REGISTRY, SEED_SOURCE_REGISTRY),
    contributors: await seedIfMissing(COLLECTIONS.CONTRIBUTORS, SEED_CONTRIBUTORS),
    settings: await seedIfMissing(COLLECTIONS.SYSTEM_SETTINGS, [DEFAULT_SYSTEM_SETTINGS]),
  };
  console.log("Seed complete (newly inserted records):", counts);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
