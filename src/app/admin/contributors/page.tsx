import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";
import { ContributorProfile, UserProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminContributorsPage() {
  const [users, contributors] = await Promise.all([
    listCollection<UserProfile>(COLLECTIONS.USER_PROFILES),
    listCollection<ContributorProfile>(COLLECTIONS.CONTRIBUTORS),
  ]);
  const safeUsers = users.map(({ passwordHash: _omit, ...u }) => {
    void _omit;
    return u;
  });

  return (
    <AdminUsersClient
      mode="contributors"
      initialUsers={safeUsers}
      initialContributors={contributors}
    />
  );
}
