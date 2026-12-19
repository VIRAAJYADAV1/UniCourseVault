import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { University } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminUniversitiesPage() {
  const universities = await listCollection<University>(COLLECTIONS.UNIVERSITIES);
  return (
    <AdminTaxonomyModule
      target="universities"
      title="University Management"
      description="Maintain verified Indian universities with separate recognition, accreditation, and approval fields."
      initialItems={universities as unknown as Record<string, unknown>[]}
      fields={[
        { key: "institutionId", label: "Institution ID", required: true },
        { key: "officialName", label: "Official Name", required: true },
        { key: "shortName", label: "Short Name", required: true },
        { key: "slug", label: "Slug" },
        {
          key: "institutionType",
          label: "Institution Type",
          type: "select",
          required: true,
          defaultValue: "state_university",
          options: [
            { value: "central_university", label: "Central University" },
            { value: "state_university", label: "State University" },
            { value: "private_university", label: "Private University" },
            { value: "deemed_university", label: "Deemed-to-be University" },
            { value: "open_university", label: "Open University" },
            { value: "autonomous_institution", label: "Autonomous Institution" },
            { value: "iit", label: "IIT" },
            { value: "nit", label: "NIT" },
            { value: "iim", label: "IIM" },
            { value: "aiims", label: "AIIMS" },
            { value: "ini", label: "Other INI" },
            { value: "affiliated_college", label: "Affiliated College" },
            { value: "technical_institution", label: "Technical Institution" },
          ],
        },
        { key: "state", label: "State", required: true },
        { key: "district", label: "District", required: true },
        { key: "officialWebsite", label: "Official Website URL", required: true },
        { key: "recognitionInfo", label: "Recognition Info (e.g. UGC)", required: true },
        { key: "accreditationInfo", label: "Accreditation Info (e.g. NAAC)", defaultValue: "Not specified" },
        { key: "approvalInfo", label: "Approval Info (e.g. AICTE)", required: true },
        { key: "availableCourseIds", label: "Course IDs (comma separated)", placeholder: "course-bca,course-btech" },
        { key: "officialSyllabusUrls", label: "Official Syllabus URLs (comma separated)" },
        {
          key: "verificationStatus",
          label: "Verification Status",
          type: "select",
          defaultValue: "pending_verification",
          options: [
            { value: "verified", label: "Verified" },
            { value: "pending_verification", label: "Pending Verification" },
            { value: "unverified", label: "Unverified" },
          ],
        },
        { key: "lastVerifiedDate", label: "Last Verified Date (YYYY-MM-DD)", required: true, defaultValue: "2026-12-18" },
      ]}
      displayColumns={[
        { key: "shortName", label: "Short Name" },
        { key: "officialName", label: "Official Name" },
        { key: "state", label: "State" },
        { key: "verificationStatus", label: "Status" },
      ]}
    />
  );
}
