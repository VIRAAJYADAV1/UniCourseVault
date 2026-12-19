import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { Institution } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminInstitutionsPage() {
  const institutions = await listCollection<Institution>(COLLECTIONS.INSTITUTIONS);
  return (
    <AdminTaxonomyModule
      target="institutions"
      title="Institution Management"
      description="Manage parent institutions, autonomous institutes, and affiliated colleges."
      initialItems={institutions as unknown as Record<string, unknown>[]}
      fields={[
        { key: "name", label: "Institution Name", required: true },
        { key: "slug", label: "Slug" },
        { key: "institutionType", label: "Type", defaultValue: "affiliated_college", required: true },
        { key: "state", label: "State", required: true },
        { key: "district", label: "District", required: true },
        { key: "officialWebsite", label: "Official Website URL", required: true },
        { key: "recognitionInfo", label: "Recognition Info", required: true },
        { key: "approvalInfo", label: "Approval Info", required: true },
        { key: "lastVerifiedDate", label: "Last Verified Date", defaultValue: "2026-12-18" },
      ]}
      displayColumns={[
        { key: "name", label: "Name" },
        { key: "institutionType", label: "Type" },
        { key: "state", label: "State" },
      ]}
    />
  );
}
