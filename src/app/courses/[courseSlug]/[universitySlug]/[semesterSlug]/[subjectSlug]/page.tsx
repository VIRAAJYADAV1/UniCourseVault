import Link from "next/link";
import { notFound } from "next/navigation";
import { Layers } from "lucide-react";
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
  }>;
}) {
  const { courseSlug, universitySlug, semesterSlug, subjectSlug } = await params;
  const [course, uni, subject] = await Promise.all([
    getBySlug<Course>(COLLECTIONS.COURSES, courseSlug),
    getBySlug<University>(COLLECTIONS.UNIVERSITIES, universitySlug),
    getBySlug<Subject>(COLLECTIONS.SUBJECTS, subjectSlug),
  ]);
  if (!course || !uni || !subject) {
    return buildCanonicalMetadata({
      title: "Subject Not Found",
      description: "Subject page not found.",
      path: `/courses/${courseSlug}/${universitySlug}/${semesterSlug}/${subjectSlug}`,
      noIndex: true,
    });
  }
  return buildCanonicalMetadata({
    title: `${subject.name} (${subject.code}) — ${course.shortName} ${uni.shortName} Notes & Units`,
    description: subject.description,
    path: `/courses/${course.slug}/${uni.slug}/${semesterSlug}/${subject.slug}`,
  });
}

export default async function SubjectDetailsPage({
  params,
}: {
  params: Promise<{
    courseSlug: string;
    universitySlug: string;
    semesterSlug: string;
    subjectSlug: string;
  }>;
}) {
  const { courseSlug, universitySlug, semesterSlug, subjectSlug } = await params;
  const [course, uni, subject] = await Promise.all([
    getBySlug<Course>(COLLECTIONS.COURSES, courseSlug),
    getBySlug<University>(COLLECTIONS.UNIVERSITIES, universitySlug),
    getBySlug<Subject>(COLLECTIONS.SUBJECTS, subjectSlug),
  ]);
  if (!course || !uni || !subject) notFound();

  const [units, topics, resources] = await Promise.all([
    listCollection<Unit>(COLLECTIONS.UNITS),
    listCollection<Topic>(COLLECTIONS.TOPICS),
    getEnrichedApprovedResources(),
  ]);

  const subjectUnits = units
    .filter((u) => u.subjectId === subject.id)
    .sort((a, b) => a.unitNumber - b.unitNumber);
  const subjectResources = resources.filter((r) => r.subjectId === subject.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: "Courses", path: "/courses" },
          { name: course.shortName, path: `/courses/${course.slug}` },
          { name: uni.shortName, path: `/courses/${course.slug}/${uni.slug}/${semesterSlug}` },
          {
            name: subject.name,
            path: `/courses/${course.slug}/${uni.slug}/${semesterSlug}/${subject.slug}`,
          },
        ]}
      />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-[#0B1F3A] px-2.5 py-1 font-mono text-xs font-bold text-white">
            {subject.code}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {course.shortName} · {uni.shortName} · {semesterSlug}
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {subject.name}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          {subject.description}
        </p>
      </div>

      {subjectUnits.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Syllabus Units ({subjectUnits.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {subjectUnits.map((unit) => {
              const unitTopics = topics
                .filter((t) => t.unitId === unit.id)
                .sort((a, b) => a.orderIndex - b.orderIndex);
              return (
                <Link
                  key={unit.id}
                  href={`/courses/${course.slug}/${uni.slug}/${semesterSlug}/${subject.slug}/${unit.slug}`}
                  className="uv-liquid-pill uv-card-hover rounded-2xl p-5 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-600">
                    <Layers className="h-3.5 w-3.5" />
                    Unit {unit.unitNumber}
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                    {unit.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {unit.syllabusOutline}
                  </p>
                  {unitTopics.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {unitTopics.map((t) => (
                        <span
                          key={t.id}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {t.name}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Study Materials &amp; PYQs ({subjectResources.length})
          </h2>
          <Link
            href="/submit"
            className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            + Contribute Notes for {subject.code}
          </Link>
        </div>
        <div className="mt-4">
          {subjectResources.length === 0 ? (
            <EmptyState
              title="No resources published for this subject yet"
              description="Submit open notes, lab manuals, or solved question papers to help students."
              actionHref="/submit"
              actionLabel="Submit Resource"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {subjectResources.map((r) => (
                <ResourceCard key={r.id} resource={r} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
