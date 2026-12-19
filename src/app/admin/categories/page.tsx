import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { Category } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const categories = await listCollection<Category>(COLLECTIONS.CATEGORIES);
  return (
    <AdminTaxonomyModule
      target="categories"
      title="Category Management"
      description="Add or update top-level educational categories without modifying code."
      initialItems={categories as unknown as Record<string, unknown>[]}
      fields={[
        { key: "name", label: "Category Name", required: true },
        { key: "slug", label: "Slug", placeholder: "auto-generated if blank" },
        { key: "displayOrder", label: "Display Order", type: "number", defaultValue: categories.length + 1 },
        { key: "icon", label: "Lucide Icon", defaultValue: "BookOpen" },
        { key: "description", label: "Description", type: "textarea", required: true },
        { key: "isActive", label: "Active", type: "checkbox", defaultValue: true },
      ]}
      displayColumns={[
        { key: "displayOrder", label: "#" },
        { key: "name", label: "Name" },
        { key: "slug", label: "Slug" },
        { key: "isActive", label: "Active" },
      ]}
    />
  );
}
