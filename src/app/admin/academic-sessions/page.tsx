import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AdminTaxonomyModule } from "@/components/admin/AdminTaxonomyModule";
import { AcademicSession, Course, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminAcademicSessionsPage() {
  const [sessions, universities, courses] = await Promise.all([
    listCollection<AcademicSession>(COLLECTIONS.ACADEMIC_SESSIONS),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    listCollection<Course>(COLLECTIONS.COURSES),
  ]);

  return (
    <AdminTaxonomyModule
      target="academic_sessions"
      title="Academic Session Management"
      description="Configure university-specific academic years and active cohorts."
      initialItems={sessions as unknown as Record<string, unknown>[]}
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
        { key: "label", label: "Session Label (e.g. 2026-2027)", required: true },
        { key: "startYear", label: "Start Year", type: "number", defaultValue: 2026 },
        { key: "endYear", label: "End Year", type: "number", defaultValue: 2027 },
        { key: "isCurrent", label: "Current Active Session", type: "checkbox", defaultValue: true },
      ]}
      displayColumns={[
        { key: "label", label: "Label" },
        { key: "universityId", label: "University" },
        { key: "courseId", label: "Course" },
        { key: "isCurrent", label: "Current" },
      ]}
    />
  );
}
