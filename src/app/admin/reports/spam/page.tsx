import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminReportsClient } from "@/components/admin/AdminReportsClient";
import { ResourceReport } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminSpamReportsPage() {
  const all = await listCollection<ResourceReport>(COLLECTIONS.REPORTS);
  const spamReports = all
    .filter((r) => r.reportType !== "copyright")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <AdminReportsClient
      title="Spam, Broken Link & Accuracy Reports"
      description="Moderate spam, broken source links, and syllabus tagging inaccuracies."
      initialReports={spamReports}
    />
  );
}
