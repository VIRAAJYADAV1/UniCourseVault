import Link from "next/link";
import { notFound } from "next/navigation";
import { COLLECTIONS } from "@/lib/db/collections";
import { getBySlug, listCollection } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { EmptyState } from "@/components/ui/StatePanels";
import { Course, Specialization, Subject, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseSlug: string; specSlug: string }>;
}) {
  const { courseSlug, specSlug } = await params;
  const spec = await getBySlug<Specialization>(COLLECTIONS.SPECIALIZATIONS, specSlug);
  if (!spec) {
    return buildCanonicalMetadata({
      title: "Specialization Not Found",
      description: "Requested specialization could not be found.",
      path: `/courses/${courseSlug}/specializations/${specSlug}`,
      noIndex: true,
    });
  }
  return buildCanonicalMetadata({
    title: `${spec.name} Specialization — Subjects & Study Resources`,
    description: spec.description,
    path: `/courses/${courseSlug}/specializations/${spec.slug}`,
  });
}

export default async function SpecializationDetailsPage({
  params,
}: {
  params: Promise<{ courseSlug: string; specSlug: string }>;
}) {
  const { courseSlug, specSlug } = await params;
  const [course, spec] = await Promise.all([
    getBySlug<Course>(COLLECTIONS.COURSES, courseSlug),
    getBySlug<Specialization>(COLLECTIONS.SPECIALIZATIONS, specSlug),
  ]);
  if (!course || !spec) notFound();

  const [subjects, universities, resources] = await Promise.all([
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    getEnrichedApprovedResources(),
  ]);

  const uniMap = new Map(universities.map((u) => [u.id, u]));
  const specSubjects = subjects.filter((s) => s.specializationId === spec.id);
  const specResources = resources.filter(
    (r) => r.specializationId === spec.id || r.courseId === course.id
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: "Courses", path: "/courses" },
          { name: course.shortName, path: `/courses/${course.slug}` },
          { name: spec.name, path: `/courses/${course.slug}/specializations/${spec.slug}` },
        ]}
      />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
          {course.shortName} Specialization
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {spec.name}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
          {spec.description}
        </p>
      </div>

      {specSubjects.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Mapped Subjects ({specSubjects.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {specSubjects.map((subj) => {
              const uni = uniMap.get(subj.universityId);
              if (!uni) return null;
              return (
                <Link
                  key={subj.id}
                  href={`/courses/${course.slug}/${uni.slug}/${subj.termSlug}/${subj.slug}`}
                  className="uv-liquid-pill uv-card-hover rounded-2xl p-4 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
                >
                  <span className="text-xs font-bold text-blue-600">
                    {subj.code} · {uni.shortName}
                  </span>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                    {subj.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{subj.description}</p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Resources ({specResources.length})
        </h2>
        <div className="mt-4">
          {specResources.length === 0 ? (
            <EmptyState
              title="No specialization resources yet"
              description="Submit open notes or practical guides for this specialization."
              actionHref="/submit"
              actionLabel="Submit Resource"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {specResources.map((r) => (
                <ResourceCard key={r.id} resource={r} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
