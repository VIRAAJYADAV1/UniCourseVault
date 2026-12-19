import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ExternalLink } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { getBySlug, listCollection } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { EmptyState } from "@/components/ui/StatePanels";
import { Course, Subject, SyllabusVersion, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string; universitySlug: string; semesterSlug: string }>;
}) {
  const { courseSlug, universitySlug, semesterSlug } = await params;
  const [course, uni] = await Promise.all([
    getBySlug<Course>(COLLECTIONS.COURSES, courseSlug),
    getBySlug<University>(COLLECTIONS.UNIVERSITIES, universitySlug),
  ]);
  if (!course || !uni) {
    return buildCanonicalMetadata({
      title: "Semester Not Found",
      description: "Requested academic term not found.",
      path: `/courses/${courseSlug}/${universitySlug}/${semesterSlug}`,
      noIndex: true,
    });
  }
  const termLabel = semesterSlug.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
  return buildCanonicalMetadata({
    title: `${course.shortName} ${uni.shortName} ${termLabel} — Subjects & Study Resources`,
    description: `Explore verified subjects, syllabus versions, notes, and previous year questions for ${course.shortName} ${termLabel} at ${uni.officialName}.`,
    path: `/courses/${course.slug}/${uni.slug}/${semesterSlug}`,
  });
}

export default async function SemesterDetailsPage({
  params,
}: {
  params: Promise<{ courseSlug: string; universitySlug: string; semesterSlug: string }>;
}) {
  const { courseSlug, universitySlug, semesterSlug } = await params;
  const [course, uni] = await Promise.all([
    getBySlug<Course>(COLLECTIONS.COURSES, courseSlug),
    getBySlug<University>(COLLECTIONS.UNIVERSITIES, universitySlug),
  ]);
  if (!course || !uni) notFound();

  const [syllabusVersions, subjects, resources] = await Promise.all([
    listCollection<SyllabusVersion>(COLLECTIONS.SYLLABUS_VERSIONS),
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
    getEnrichedApprovedResources(),
  ]);

  const syllabus = syllabusVersions.find(
    (sv) => sv.courseId === course.id && sv.universityId === uni.id && sv.termSlug === semesterSlug
  );
  const termSubjects = subjects.filter(
    (s) => s.courseId === course.id && s.universityId === uni.id && s.termSlug === semesterSlug
  );
  const termResources = resources.filter(
    (r) => r.courseId === course.id && r.universityId === uni.id && r.termSlug === semesterSlug
  );

  const termLabel =
    syllabus?.termLabel ||
    semesterSlug.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: "Courses", path: "/courses" },
          { name: course.shortName, path: `/courses/${course.slug}` },
          { name: uni.shortName, path: `/universities/${uni.slug}` },
          { name: termLabel, path: `/courses/${course.slug}/${uni.slug}/${semesterSlug}` },
        ]}
      />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {course.shortName} · {uni.shortName} · {termLabel}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {syllabus
            ? `${syllabus.versionName} (Effective from ${syllabus.effectiveFromYear})`
            : `Academic term resources for ${uni.officialName}`}
        </p>
        {syllabus?.officialSyllabusUrl && (
          <a
            href={syllabus.officialSyllabusUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
          >
            Official University Syllabus Reference <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Subjects in {termLabel} ({termSubjects.length})
        </h2>
        <div className="mt-4">
          {termSubjects.length === 0 ? (
            <EmptyState
              title="No subjects mapped for this semester yet"
              description="University managers can add syllabus subjects in the admin panel, or students can submit resources."
              actionHref="/submit"
              actionLabel="Submit Resource"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {termSubjects.map((subj) => (
                <Link
                  key={subj.id}
                  href={`/courses/${course.slug}/${uni.slug}/${semesterSlug}/${subj.slug}`}
                  className="uv-liquid-pill uv-card-hover group rounded-2xl p-5 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded bg-blue-50 px-2 py-0.5 font-mono font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                      {subj.code}
                    </span>
                    {subj.credits !== undefined && (
                      <span className="text-slate-500">{subj.credits} Credits</span>
                    )}
                  </div>
                  <h3 className="mt-3 flex items-center gap-2 text-base font-bold text-slate-900 group-hover:text-blue-600 dark:text-white">
                    <BookOpen className="h-4 w-4 text-blue-600 shrink-0" />
                    {subj.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {subj.description}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {termResources.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            All {termLabel} Resources ({termResources.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {termResources.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
