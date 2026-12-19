import { notFound } from "next/navigation";
import { COLLECTIONS } from "@/lib/db/collections";
import { getBySlug, listCollection } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { EmptyState } from "@/components/ui/StatePanels";
import { Course, Subject, Topic, Unit, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{
    courseSlug: string;
    universitySlug: string;
    semesterSlug: string;
    subjectSlug: string;
    unitSlug: string;
  }>;
}) {
  const { courseSlug, universitySlug, semesterSlug, subjectSlug, unitSlug } = await params;
  const unit = await getBySlug<Unit>(COLLECTIONS.UNITS, unitSlug);
  if (!unit) {
    return buildCanonicalMetadata({
      title: "Unit Not Found",
      description: "Unit not found.",
      path: `/courses/${courseSlug}/${universitySlug}/${semesterSlug}/${subjectSlug}/${unitSlug}`,
      noIndex: true,
    });
  }
  return buildCanonicalMetadata({
    title: `Unit ${unit.unitNumber}: ${unit.name} — Topics & Notes`,
    description: unit.description,
    path: `/courses/${courseSlug}/${universitySlug}/${semesterSlug}/${subjectSlug}/${unit.slug}`,
  });
}

export default async function UnitDetailsPage({
  params,
}: {
  params: Promise<{
    courseSlug: string;
    universitySlug: string;
    semesterSlug: string;
    subjectSlug: string;
    unitSlug: string;
  }>;
}) {
  const { courseSlug, universitySlug, semesterSlug, subjectSlug, unitSlug } = await params;
  const [course, uni, subject, unit] = await Promise.all([
    getBySlug<Course>(COLLECTIONS.COURSES, courseSlug),
    getBySlug<University>(COLLECTIONS.UNIVERSITIES, universitySlug),
    getBySlug<Subject>(COLLECTIONS.SUBJECTS, subjectSlug),
    getBySlug<Unit>(COLLECTIONS.UNITS, unitSlug),
  ]);
  if (!course || !uni || !subject || !unit) notFound();

  const [topics, resources] = await Promise.all([
    listCollection<Topic>(COLLECTIONS.TOPICS),
    getEnrichedApprovedResources(),
  ]);

  const unitTopics = topics
    .filter((t) => t.unitId === unit.id)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  const unitResources = resources.filter(
    (r) => r.unitId === unit.id || (r.subjectId === subject.id && !r.unitId)
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: course.shortName, path: `/courses/${course.slug}` },
          { name: uni.shortName, path: `/courses/${course.slug}/${uni.slug}/${semesterSlug}` },
          {
            name: subject.name,
            path: `/courses/${course.slug}/${uni.slug}/${semesterSlug}/${subject.slug}`,
          },
          {
            name: `Unit ${unit.unitNumber}`,
            path: `/courses/${course.slug}/${uni.slug}/${semesterSlug}/${subject.slug}/${unit.slug}`,
          },
        ]}
      />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <span className="rounded-lg bg-blue-500/10 px-2.5 py-1 text-xs font-bold text-blue-800 dark:bg-blue-500/20 dark:text-blue-200">
          {subject.code} · Unit {unit.unitNumber}
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {unit.name}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{unit.description}</p>
        <div className="mt-4 rounded-xl border border-white/40 bg-white/25 p-4 text-xs text-slate-700 backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
          <strong>Syllabus Outline:</strong> {unit.syllabusOutline}
        </div>
      </div>

      {unitTopics.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Topics Covered ({unitTopics.length})
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unitTopics.map((topic) => (
              <div
                key={topic.id}
                className="uv-liquid-pill uv-card-hover rounded-2xl p-4"
              >
                <span className="text-[11px] font-bold text-slate-400">
                  Topic {topic.orderIndex}
                </span>
                <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {topic.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {topic.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Unit Study Materials ({unitResources.length})
        </h2>
        <div className="mt-4">
          {unitResources.length === 0 ? (
            <EmptyState
              title="No unit-specific files yet"
              description="Submit notes covering this unit to help peers."
              actionHref="/submit"
              actionLabel="Submit Resource"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {unitResources.map((r) => (
                <ResourceCard key={r.id} resource={r} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
