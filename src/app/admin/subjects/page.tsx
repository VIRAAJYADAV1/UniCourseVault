import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { Category, Course, Subject, SyllabusVersion, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminSubjectsPage() {
  const [subjects, categories, courses, universities, syllabi] = await Promise.all([
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
    listCollection<Category>(COLLECTIONS.CATEGORIES),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    listCollection<SyllabusVersion>(COLLECTIONS.SYLLABUS_VERSIONS),
  ]);

  return (
    <AdminTaxonomyModule
      target="subjects"
      title="Subject Management"
      description="Manage university-specific subject codes, credits, and semester mappings."
      initialItems={subjects as unknown as Record<string, unknown>[]}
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
          options: courses.map((c) => ({ value: c.id, label: c.shortName })),
        },
        {
          key: "universityId",
          label: "University",
          type: "select",
          required: true,
          options: universities.map((u) => ({ value: u.id, label: u.shortName })),
        },
        {
          key: "syllabusVersionId",
          label: "Syllabus Version",
          type: "select",
          required: true,
          options: syllabi.map((s) => ({ value: s.id, label: `${s.versionName} (${s.termLabel})` })),
        },
        { key: "code", label: "Subject Code (e.g. BCA-101)", required: true },
        { key: "name", label: "Subject Name", required: true },
        { key: "slug", label: "Slug" },
        { key: "termNumber", label: "Term Number", type: "number", defaultValue: 1 },
        { key: "termSlug", label: "Term Slug", defaultValue: "semester-1", required: true },
        { key: "credits", label: "Credits", type: "number", defaultValue: 4 },
        { key: "description", label: "Description", type: "textarea", required: true },
        { key: "isElective", label: "Elective Subject", type: "checkbox", defaultValue: false },
      ]}
      displayColumns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Subject" },
        { key: "termSlug", label: "Term" },
        { key: "universityId", label: "University" },
      ]}
    />
  );
}
