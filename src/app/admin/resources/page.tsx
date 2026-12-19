import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminResourcesClient } from "@/components/admin/AdminResourcesClient";
import { Resource } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminResourcesPage() {
  const resources = await listCollection<Resource>(COLLECTIONS.RESOURCES);
  return (
    <AdminResourcesClient
      initialResources={[...resources].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))}
    />
  );
}
