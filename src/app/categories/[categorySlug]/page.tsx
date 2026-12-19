import Link from "next/link";
import { notFound } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { getBySlug, listCollection } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { EmptyState } from "@/components/ui/StatePanels";
import { Category, Course, Specialization } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categorySlug: string }>;
}) {
  const { categorySlug } = await params;
  const cat = await getBySlug<Category>(COLLECTIONS.CATEGORIES, categorySlug);
  if (!cat) {
    return buildCanonicalMetadata({
      title: "Category Not Found",
      description: "The requested educational category could not be found.",
      path: `/categories/${categorySlug}`,
      noIndex: true,
    });
  }
  return buildCanonicalMetadata({
    title: `${cat.name} — Courses, Notes & Syllabus`,
    description: cat.description,
    path: `/categories/${cat.slug}`,
  });
}

export default async function CategoryDetailsPage({
  params,
}: {
  params: Promise<{ categorySlug: string }>;
}) {
  const { categorySlug } = await params;
  const cat = await getBySlug<Category>(COLLECTIONS.CATEGORIES, categorySlug);
  if (!cat) notFound();

  const [courses, specs, resources] = await Promise.all([
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<Specialization>(COLLECTIONS.SPECIALIZATIONS),
    getEnrichedApprovedResources(),
  ]);

  const catCourses = courses.filter((c) => c.categoryId === cat.id && c.isActive);
  const catSpecs = specs.filter((s) => s.categoryId === cat.id && s.isActive);
  const catResources = resources.filter((r) => r.categoryId === cat.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: "Categories", path: "/categories" },
          { name: cat.name, path: `/categories/${cat.slug}` },
        ]}
      />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          {cat.name}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-300">
          {cat.description}
        </p>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Programmes &amp; Degrees ({catCourses.length})
        </h2>
        {catCourses.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No programmes mapped yet"
              description="Administrators or contributors can suggest programmes for this category."
              actionHref="/submit"
              actionLabel="Suggest a Programme"
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {catCourses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className="uv-liquid-pill uv-card-hover rounded-2xl p-5 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-200">
                    {course.shortName}
                  </span>
                  <GraduationCap className="h-4 w-4 text-slate-400" />
                </div>
                <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                  {course.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                  {course.description}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {catSpecs.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Specializations</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {catSpecs.map((sp) => {
              const parent = courses.find((c) => c.id === sp.courseId);
              if (!parent) return null;
              return (
                <Link
                  key={sp.id}
                  href={`/courses/${parent.slug}/specializations/${sp.slug}`}
                  className="uv-liquid-pill rounded-full px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:-translate-y-0.5 hover:border-[#1D63D8]/50 dark:text-slate-200 dark:hover:border-[#D4AF37]/50"
                >
                  {parent.shortName} · {sp.name}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Verified Resources ({catResources.length})
        </h2>
        <div className="mt-4">
          {catResources.length === 0 ? (
            <EmptyState
              title="No approved resources in this category yet"
              description="Contribute open study notes, PYQs, or official syllabus links to help students."
              actionHref="/submit"
              actionLabel="Submit Resource"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {catResources.map((r) => (
                <ResourceCard key={r.id} resource={r} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
