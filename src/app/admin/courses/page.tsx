import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { Category, Course } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage() {
  const [courses, categories] = await Promise.all([
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<Category>(COLLECTIONS.CATEGORIES),
  ]);

  return (
    <AdminTaxonomyModule
      target="courses"
      title="Course Management"
      description="Create and manage UG, PG, Diploma, Certificate, Professional, and Research programmes."
      initialItems={courses as unknown as Record<string, unknown>[]}
      fields={[
        {
          key: "categoryId",
          label: "Category",
          type: "select",
          required: true,
          options: categories.map((c) => ({ value: c.id, label: c.name })),
        },
        { key: "shortName", label: "Short Name (e.g. BCA)", required: true },
        { key: "name", label: "Full Course Name", required: true },
        { key: "slug", label: "Slug" },
        {
          key: "qualificationLevel",
          label: "Qualification Level",
          type: "select",
          required: true,
          defaultValue: "undergraduate",
          options: [
            { value: "undergraduate", label: "Undergraduate" },
            { value: "postgraduate", label: "Postgraduate" },
            { value: "diploma", label: "Diploma" },
            { value: "certificate", label: "Certificate" },
            { value: "professional", label: "Professional" },
            { value: "research", label: "Research" },
          ],
        },
        {
          key: "academicStructure",
          label: "Academic Structure",
          type: "select",
          required: true,
          defaultValue: "semester",
          options: [
            { value: "semester", label: "Semester" },
            { value: "year", label: "Annual / Year" },
            { value: "trimester", label: "Trimester" },
          ],
        },
        { key: "durationYears", label: "Duration (Years)", type: "number", defaultValue: 3 },
        { key: "totalTerms", label: "Total Terms", type: "number", defaultValue: 6 },
        { key: "description", label: "Description", type: "textarea", required: true },
        { key: "isActive", label: "Active", type: "checkbox", defaultValue: true },
      ]}
      displayColumns={[
        { key: "shortName", label: "Code" },
        { key: "name", label: "Course" },
        { key: "qualificationLevel", label: "Level" },
        { key: "totalTerms", label: "Terms" },
      ]}
    />
  );
}
