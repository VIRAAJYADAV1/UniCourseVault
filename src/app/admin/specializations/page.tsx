import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { Category, Course, Specialization } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminSpecializationsPage() {
  const [specs, courses, categories] = await Promise.all([
    listCollection<Specialization>(COLLECTIONS.SPECIALIZATIONS),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<Category>(COLLECTIONS.CATEGORIES),
  ]);

  return (
    <AdminTaxonomyModule
      target="specializations"
      title="Specialization Management"
      description="Manage branches, streams, and trade specializations under courses."
      initialItems={specs as unknown as Record<string, unknown>[]}
      fields={[
        {
          key: "categoryId",
          label: "Category",
          type: "select",
          required: true,
          options: categories.map((c) => ({ value: c.id, label: c.name })),
        },
        {
          key: "courseId",
          label: "Course",
          type: "select",
          required: true,
          options: courses.map((c) => ({ value: c.id, label: `${c.shortName} — ${c.name}` })),
        },
        { key: "name", label: "Specialization Name", required: true },
        { key: "slug", label: "Slug" },
        { key: "description", label: "Description", type: "textarea", required: true },
        { key: "isActive", label: "Active", type: "checkbox", defaultValue: true },
      ]}
      displayColumns={[
        { key: "name", label: "Specialization" },
        { key: "courseId", label: "Course ID" },
        { key: "slug", label: "Slug" },
      ]}
    />
  );
}
