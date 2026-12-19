import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminModerationClient } from "@/components/admin/AdminModerationClient";
import { Submission } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminSubmissionsPage() {
  const submissions = await listCollection<Submission>(COLLECTIONS.SUBMISSIONS);
  return (
    <AdminModerationClient
      title="Community Submissions"
      initialSubmissions={[...submissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
    />
  );
}
