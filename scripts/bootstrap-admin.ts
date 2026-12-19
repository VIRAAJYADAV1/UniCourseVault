import { COLLECTIONS } from "../src/lib/db/collections";
import { createAuditLog, getUserByEmail, upsertDoc } from "../src/lib/db/repository";
import { getAdminAuth, shouldUseFirestoreDriver } from "../src/lib/firebase/admin";

/**
 * Promotes an already-registered user to super_admin via server CLI.
 * UniCourseVault intentionally never seeds a default publicly accessible admin account.
 *
 * Usage: npx tsx scripts/bootstrap-admin.ts admin@yourdomain.in
 */
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Usage: npx tsx scripts/bootstrap-admin.ts <registered-user-email>");
    process.exit(1);
  }

  const user = await getUserByEmail(email);
  if (!user) {
    console.error(`No user profile found for ${email}. Register the account first.`);
    process.exit(1);
  }

  await upsertDoc(COLLECTIONS.USER_PROFILES, {
    ...user,
    role: "super_admin",
    updatedAt: new Date().toISOString(),
  });

  if (shouldUseFirestoreDriver()) {
    const auth = await getAdminAuth();
    if (auth) {
      await auth.setCustomUserClaims(user.id, { role: "super_admin" });
    }
  }

  await createAuditLog({
    actorUserId: "system-cli",
    actorEmail: "system-cli@local",
    actorRole: "super_admin",
    action: "BOOTSTRAP_SUPER_ADMIN",
    targetCollection: COLLECTIONS.USER_PROFILES,
    targetId: user.id,
    summary: `Promoted ${user.email} to super_admin via bootstrap CLI.`,
  });

  console.log(`Successfully promoted ${user.email} (${user.id}) to super_admin.`);
}

main().catch((err) => {
  console.error("Bootstrap failed:", err);
  process.exit(1);
});
