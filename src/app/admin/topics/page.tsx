import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { Subject, Topic, Unit } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminTopicsPage() {
  const [topics, units, subjects] = await Promise.all([
    listCollection<Topic>(COLLECTIONS.TOPICS),
    listCollection<Unit>(COLLECTIONS.UNITS),
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
  ]);

  return (
    <AdminTaxonomyModule
      target="topics"
      title="Topic Management"
      description="Map granular syllabus topics under units for precise resource tagging."
      initialItems={topics as unknown as Record<string, unknown>[]}
      fields={[
        {
          key: "subjectId",
          label: "Subject",
          type: "select",
          required: true,
          options: subjects.map((s) => ({ value: s.id, label: `${s.code} — ${s.name}` })),
        },
        {
          key: "unitId",
          label: "Unit",
          type: "select",
          required: true,
          options: units.map((u) => ({ value: u.id, label: `Unit ${u.unitNumber}: ${u.name}` })),
        },
        { key: "name", label: "Topic Name", required: true },
        { key: "slug", label: "Slug" },
        { key: "orderIndex", label: "Order Index", type: "number", defaultValue: 1 },
        { key: "description", label: "Description", type: "textarea", required: true },
      ]}
      displayColumns={[
        { key: "orderIndex", label: "#" },
        { key: "name", label: "Topic" },
        { key: "unitId", label: "Unit ID" },
      ]}
    />
  );
}
