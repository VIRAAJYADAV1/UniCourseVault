import { COLLECTIONS } from "../src/lib/db/collections";
import { listCollection, upsertDoc } from "../src/lib/db/repository";
import { Resource, University, UserProfile } from "../src/types/domain";

/**
 * Idempotent migration script: ensures backwards-compatible defaults on existing records
 * without deleting or overwriting user-created production data.
 */
async function main() {
  console.log("Running UniCourseVault non-destructive database migrations...");

  const resources = await listCollection<Resource>(COLLECTIONS.RESOURCES);
  let migratedResources = 0;
  for (const res of resources) {
    if (res.tags === undefined || res.ratingCount === undefined) {
      await upsertDoc(COLLECTIONS.RESOURCES, {
        ...res,
        tags: res.tags ?? [],
        ratingAverage: res.ratingAverage ?? 0,
        ratingCount: res.ratingCount ?? 0,
        viewCount: res.viewCount ?? 0,
        downloadCount: res.downloadCount ?? 0,
        updatedAt: new Date().toISOString(),
      });
      migratedResources += 1;
    }
  }

  const universities = await listCollection<University>(COLLECTIONS.UNIVERSITIES);
  let migratedUniversities = 0;
  for (const uni of universities) {
    if (!uni.accreditationInfo || !uni.officialSyllabusUrls) {
      await upsertDoc(COLLECTIONS.UNIVERSITIES, {
        ...uni,
        accreditationInfo: uni.accreditationInfo ?? "Not specified",
        officialSyllabusUrls: uni.officialSyllabusUrls ?? [],
        updatedAt: new Date().toISOString(),
      });
      migratedUniversities += 1;
    }
  }

  const users = await listCollection<UserProfile>(COLLECTIONS.USER_PROFILES);
  let migratedUsers = 0;
  for (const user of users) {
    if (!user.notificationSettings || !user.preferredCourseIds) {
      await upsertDoc(COLLECTIONS.USER_PROFILES, {
        ...user,
        preferredCourseIds: user.preferredCourseIds ?? [],
        notificationSettings: user.notificationSettings ?? {
          emailModerationUpdates: true,
          emailNewResources: false,
          inAppAlerts: true,
        },
        updatedAt: new Date().toISOString(),
      });
      migratedUsers += 1;
    }
  }

  console.log("Migration summary:", {
    migratedResources,
    migratedUniversities,
    migratedUsers,
  });
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
