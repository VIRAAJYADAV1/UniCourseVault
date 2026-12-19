import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { Course, SyllabusVersion, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminSyllabusPage() {
  const [syllabi, universities, courses] = await Promise.all([
    listCollection<SyllabusVersion>(COLLECTIONS.SYLLABUS_VERSIONS),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    listCollection<Course>(COLLECTIONS.COURSES),
  ]);

  return (
    <AdminTaxonomyModule
      target="syllabus_versions"
      title="Syllabus Management"
      description="Define university-specific syllabus versions, semester/year schemes, and official syllabus URLs."
      initialItems={syllabi as unknown as Record<string, unknown>[]}
      fields={[
        {
          key: "universityId",
          label: "University",
          type: "select",
          required: true,
          options: universities.map((u) => ({ value: u.id, label: u.shortName })),
        },
        {
          key: "courseId",
          label: "Course",
          type: "select",
          required: true,
          options: courses.map((c) => ({ value: c.id, label: c.shortName })),
        },
        { key: "versionName", label: "Syllabus Version Name", required: true, placeholder: "NEP-2020 CBCS" },
        { key: "effectiveFromYear", label: "Effective From Year", type: "number", defaultValue: 2024 },
        {
          key: "structureType",
          label: "Structure Type",
          type: "select",
          defaultValue: "semester",
          options: [
            { value: "semester", label: "Semester" },
            { value: "year", label: "Year" },
            { value: "trimester", label: "Trimester" },
          ],
        },
        { key: "termNumber", label: "Term Number", type: "number", defaultValue: 1 },
        { key: "termSlug", label: "Term Slug (e.g. semester-1)", required: true, defaultValue: "semester-1" },
        { key: "termLabel", label: "Term Label (e.g. Semester 1)", required: true, defaultValue: "Semester 1" },
        { key: "officialSyllabusUrl", label: "Official Syllabus URL" },
      ]}
      displayColumns={[
        { key: "versionName", label: "Version" },
        { key: "universityId", label: "University" },
        { key: "courseId", label: "Course" },
        { key: "termLabel", label: "Term" },
      ]}
    />
  );
}
