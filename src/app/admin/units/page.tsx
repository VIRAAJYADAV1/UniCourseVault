import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { Subject, Unit } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminUnitsPage() {
  const [units, subjects] = await Promise.all([
    listCollection<Unit>(COLLECTIONS.UNITS),
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
  ]);

  return (
    <AdminTaxonomyModule
      target="units"
      title="Unit Management"
      description="Organize subjects into syllabus units and module outlines."
      initialItems={units as unknown as Record<string, unknown>[]}
      fields={[
        {
          key: "subjectId",
          label: "Subject",
          type: "select",
          required: true,
          options: subjects.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` })),
        },
        { key: "unitNumber", label: "Unit Number", type: "number", defaultValue: 1 },
        { key: "name", label: "Unit Title", required: true },
        { key: "slug", label: "Slug" },
        { key: "description", label: "Short Description", type: "textarea", required: true },
        { key: "syllabusOutline", label: "Syllabus Outline", type: "textarea", required: true },
      ]}
      displayColumns={[
        { key: "unitNumber", label: "Unit #" },
        { key: "name", label: "Title" },
        { key: "subjectId", label: "Subject ID" },
      ]}
    />
  );
}
