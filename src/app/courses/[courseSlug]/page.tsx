import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, Layers } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { getById, getBySlug, listCollection } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata, courseJsonLd } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { Category, Course, Specialization, SyllabusVersion, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const course = await getBySlug<Course>(COLLECTIONS.COURSES, courseSlug);
  if (!course) {
    return buildCanonicalMetadata({
      title: "Course Not Found",
      description: "Requested course was not found.",
      path: `/courses/${courseSlug}`,
      noIndex: true,
    });
  }
  return buildCanonicalMetadata({
    title: `${course.shortName} (${course.name}) — Syllabi, Universities & Notes`,
    description: course.description,
    path: `/courses/${course.slug}`,
  });
}

export default async function CourseDetailsPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const course = await getBySlug<Course>(COLLECTIONS.COURSES, courseSlug);
  if (!course) notFound();

  const [category, specializations, universities, syllabusVersions, resources] =
    await Promise.all([
      getById<Category>(COLLECTIONS.CATEGORIES, course.categoryId),
      listCollection<Specialization>(COLLECTIONS.SPECIALIZATIONS),
      listCollection<University>(COLLECTIONS.UNIVERSITIES),
      listCollection<SyllabusVersion>(COLLECTIONS.SYLLABUS_VERSIONS),
      getEnrichedApprovedResources(),
    ]);

  const courseSpecs = specializations.filter((s) => s.courseId === course.id && s.isActive);
  const offeringUniversities = universities.filter((u) =>
    u.availableCourseIds.includes(course.id)
  );
  const courseSyllabi = syllabusVersions.filter((sv) => sv.courseId === course.id);
  const courseResources = resources.filter((r) => r.courseId === course.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            courseJsonLd({
              name: `${course.shortName} — ${course.name}`,
              description: course.description,
              path: `/courses/${course.slug}`,
            })
          ),
        }}
      />

      <Breadcrumbs
        items={[
          { name: "Courses", path: "/courses" },
          { name: course.shortName, path: `/courses/${course.slug}` },
        ]}
      />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-[#0B1F3A] px-3 py-1 text-xs font-bold text-white">
            {course.shortName}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {course.qualificationLevel}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {course.durationYears} Years · {course.totalTerms} {course.academicStructure}s
          </span>
          {category && (
            <Link
              href={`/categories/${category.slug}`}
              className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300"
            >
              {category.name}
            </Link>
          )}
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {course.name}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          {course.description}
        </p>
        {course.eligibility && (
          <p className="mt-3 text-xs text-slate-500">
            <strong>Typical Eligibility:</strong> {course.eligibility}
          </p>
        )}
      </div>

      {courseSpecs.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Specializations</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courseSpecs.map((spec) => (
              <Link
                key={spec.id}
                href={`/courses/${course.slug}/specializations/${spec.slug}`}
                className="uv-liquid-pill uv-card-hover rounded-2xl p-4 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Layers className="h-4 w-4 text-blue-600" />
                  {spec.name}
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {spec.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Select University &amp; Academic Term
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Each university defines its own syllabus version and semester/year structure.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {offeringUniversities.map((uni) => {
            const uniTerms = courseSyllabi.filter((sv) => sv.universityId === uni.id);
            return (
              <div
                key={uni.id}
                className="uv-liquid-pill uv-card-hover rounded-2xl p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/universities/${uni.slug}`}
                    className="inline-flex items-center gap-2 text-base font-bold text-slate-900 hover:text-blue-600 dark:text-white"
                  >
                    <Building2 className="h-4 w-4 text-blue-600" />
                    {uni.shortName} — {uni.officialName}
                  </Link>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {uni.state} · {uni.recognitionInfo}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {uniTerms.length > 0 ? (
                    uniTerms.map((term) => (
                      <Link
                        key={term.id}
                        href={`/courses/${course.slug}/${uni.slug}/${term.termSlug}`}
                        className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-200"
                      >
                        {term.termLabel} ({term.versionName})
                      </Link>
                    ))
                  ) : (
                    <Link
                      href={`/search?courseId=${course.id}&universityId=${uni.id}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      Search {uni.shortName} {course.shortName} resources
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {courseResources.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Verified {course.shortName} Resources ({courseResources.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {courseResources.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
