import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminSourcesClient } from "@/components/admin/AdminSourcesClient";
import { SourceRegistryEntry } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminSourcesPage() {
  const sources = await listCollection<SourceRegistryEntry>(COLLECTIONS.SOURCE_REGISTRY);
  return (
    <AdminSourcesClient
      initialSources={[...sources].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))}
    />
  );
}
