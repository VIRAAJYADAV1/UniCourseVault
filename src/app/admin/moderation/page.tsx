import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminModerationClient } from "@/components/admin/AdminModerationClient";
import { Submission } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminModerationQueuePage() {
  const submissions = await listCollection<Submission>(COLLECTIONS.SUBMISSIONS);
  const pendingFirst = [...submissions]
    .filter((s) => s.status === "pending" || s.status === "under_review")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <AdminModerationClient
      title="Moderation Queue (Pending Review)"
      initialSubmissions={pendingFirst}
    />
  );
}
