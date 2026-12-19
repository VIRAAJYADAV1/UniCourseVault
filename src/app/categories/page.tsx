import Link from "next/link";
import { Layers, Search } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ScrollReveal } from "@/components/ui/ScrollMotion";
import { Category, Course, Resource } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Explore All Academic Categories",
  description:
    "Browse all 18+ educational categories on UniCourseVault including Computer & IT, Engineering, Management, Commerce, Medical, Law, Science, and Vocational education.",
  path: "/categories",
});

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase();

  const [categories, courses, resources] = await Promise.all([
    listCollection<Category>(COLLECTIONS.CATEGORIES),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<Resource>(COLLECTIONS.RESOURCES),
  ]);

  const active = categories
    .filter((c) => c.isActive)
    .filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    )
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Categories", path: "/categories" }]} />

      <div className="uv-liquid-pill flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Explore Academic Categories
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Browse India&apos;s educational streams from undergraduate degrees to ITI skill tracks.
          </p>
        </div>

        <form method="GET" className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <input
            type="search"
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Filter categories..."
            className="uv-liquid-pill w-full rounded-full py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
          />
        </form>
      </div>

      <ScrollReveal className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {active.map((cat) => {
          const courseCount = courses.filter((c) => c.categoryId === cat.id && c.isActive).length;
          const catResources = resources.filter(
            (r) => r.categoryId === cat.id && r.status === "approved"
          );

          return (
            <div
              key={cat.id}
              className="uv-liquid-pill uv-card-hover group flex flex-col justify-between rounded-2xl p-5 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D63D8]/12 text-[#0B1F3A] dark:bg-[#1D63D8]/25 dark:text-blue-300">
                    <Layers className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {courseCount} courses · {catResources.length} resources
                  </span>
                </div>
                <Link href={`/categories/${cat.slug}`} className="mt-4 block">
                  <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                    {cat.name}
                  </h2>
                </Link>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {cat.description}
                </p>
              </div>

              {catResources.length > 0 && (
                <div className="mt-4 border-t border-white/40 pt-3 dark:border-white/10">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Featured Resources
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs">
                    {catResources.slice(0, 2).map((res) => (
                      <li key={res.id} className="truncate">
                        <Link
                          href={`/resources/${res.slug}`}
                          className="text-blue-600 hover:underline dark:text-blue-400"
                        >
                          {res.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </ScrollReveal>
    </div>
  );
}
