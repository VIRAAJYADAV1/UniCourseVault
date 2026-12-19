import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, CheckCircle2, ExternalLink } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { getBySlug, listCollection } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { formatInstitutionType } from "@/lib/utils";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { Course, SyllabusVersion, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ universitySlug: string }>;
}) {
  const { universitySlug } = await params;
  const uni = await getBySlug<University>(COLLECTIONS.UNIVERSITIES, universitySlug);
  if (!uni) {
    return buildCanonicalMetadata({
      title: "University Not Found",
      description: "University record not found.",
      path: `/universities/${universitySlug}`,
      noIndex: true,
    });
  }
  return buildCanonicalMetadata({
    title: `${uni.officialName} (${uni.shortName}) — Syllabi, Courses & Study Resources`,
    description: `${uni.officialName} (${uni.state}) verified programmes, official syllabus portals, recognition details, and learning resources on UniCourseVault.`,
    path: `/universities/${uni.slug}`,
  });
}

export default async function UniversityDetailsPage({
  params,
}: {
  params: Promise<{ universitySlug: string }>;
}) {
  const { universitySlug } = await params;
  const uni = await getBySlug<University>(COLLECTIONS.UNIVERSITIES, universitySlug);
  if (!uni) notFound();

  const [courses, syllabusVersions, resources] = await Promise.all([
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<SyllabusVersion>(COLLECTIONS.SYLLABUS_VERSIONS),
    getEnrichedApprovedResources(),
  ]);

  const offeredCourses = courses.filter((c) => uni.availableCourseIds.includes(c.id));
  const uniSyllabi = syllabusVersions.filter((sv) => sv.universityId === uni.id);
  const uniResources = resources.filter((r) => r.universityId === uni.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: "Universities", path: "/universities" },
          { name: uni.shortName, path: `/universities/${uni.slug}` },
        ]}
      />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3 py-1 text-xs font-bold text-white">
              <Building2 className="h-3.5 w-3.5" />
              {uni.shortName}
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {formatInstitutionType(uni.institutionType)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified · Last checked {uni.lastVerifiedDate}
            </span>
          </div>
          <a
            href={uni.officialWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="uv-liquid-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-blue-600 transition hover:-translate-y-0.5 dark:text-blue-400"
          >
            Official Website <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {uni.officialName}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {uni.district}, {uni.state} · Institution ID: <code>{uni.institutionId}</code>
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-white/40 bg-white/25 p-4 text-xs backdrop-blur-sm sm:grid-cols-3 dark:border-white/10 dark:bg-white/5">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">Statutory Recognition</p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{uni.recognitionInfo}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">Accreditation</p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{uni.accreditationInfo}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">Approvals</p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">{uni.approvalInfo}</p>
          </div>
        </div>

        {uni.officialSyllabusUrls.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Official Syllabus Links:
            </span>
            {uni.officialSyllabusUrls.map((url) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700 hover:underline dark:bg-blue-950 dark:text-blue-300"
              >
                {url} <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        )}
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Available Programmes &amp; Terms ({offeredCourses.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offeredCourses.map((course) => {
            const terms = uniSyllabi.filter((sv) => sv.courseId === course.id);
            return (
              <div
                key={course.id}
                className="uv-liquid-pill uv-card-hover rounded-2xl p-5"
              >
                <Link
                  href={`/courses/${course.slug}`}
                  className="text-base font-bold text-slate-900 hover:text-blue-600 dark:text-white"
                >
                  {course.shortName} — {course.name}
                </Link>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {terms.map((t) => (
                    <Link
                      key={t.id}
                      href={`/courses/${course.slug}/${uni.slug}/${t.termSlug}`}
                      className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-200"
                    >
                      {t.termLabel}
                    </Link>
                  ))}
                  {terms.length === 0 && (
                    <Link
                      href={`/search?courseId=${course.id}&universityId=${uni.id}`}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Browse resources →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {uniResources.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Verified Resources for {uni.shortName} ({uniResources.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {uniResources.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
