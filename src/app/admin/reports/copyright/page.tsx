import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminReportsClient } from "@/components/admin/AdminReportsClient";
import { ResourceReport } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminCopyrightReportsPage() {
  const all = await listCollection<ResourceReport>(COLLECTIONS.REPORTS);
  const copyrightReports = all
    .filter((r) => r.reportType === "copyright")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <AdminReportsClient
      title="Copyright Reports"
      description="Review copyright takedown notices and archive offending listings immediately."
      initialReports={copyrightReports}
    />
  );
}
