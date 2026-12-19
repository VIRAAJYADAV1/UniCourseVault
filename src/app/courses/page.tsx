import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ScrollReveal } from "@/components/ui/ScrollMotion";
import { Category, Course } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Course Directory — UG, PG, Diploma & Vocational Programmes",
  description:
    "Explore BCA, MCA, B.Tech, M.Tech, B.Sc, M.Sc, BBA, MBA, B.Com, M.Com, ITI, Polytechnic and more programmes across Indian universities.",
  path: "/courses",
});

export default async function CoursesDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const [courses, categories] = await Promise.all([
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<Category>(COLLECTIONS.CATEGORIES),
  ]);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const filtered = courses
    .filter((c) => c.isActive)
    .filter((c) => (!sp.level || c.qualificationLevel === sp.level))
    .filter((c) => (!sp.category || c.categoryId === sp.category));

  const levels = [
    "undergraduate",
    "postgraduate",
    "diploma",
    "certificate",
    "professional",
    "research",
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Courses", path: "/courses" }]} />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Course Directory
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Filter by qualification level to explore university-specific syllabi, semesters, and subjects.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/courses"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
              !sp.level
                ? "bg-[#0A1B33] text-[#F0D57A] ring-1 ring-[#D4AF37]/50 dark:bg-[#1D63D8] dark:text-white"
                : "uv-liquid-pill text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
            }`}
          >
            All Levels
          </Link>
          {levels.map((lvl) => (
            <Link
              key={lvl}
              href={`/courses?level=${lvl}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-all duration-200 ${
                sp.level === lvl
                  ? "bg-[#0A1B33] text-[#F0D57A] ring-1 ring-[#D4AF37]/50 dark:bg-[#1D63D8] dark:text-white"
                  : "uv-liquid-pill text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
              }`}
            >
              {lvl}
            </Link>
          ))}
        </div>
      </div>

      <ScrollReveal className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => {
          const cat = catMap.get(course.categoryId);
          return (
            <Link
              key={course.id}
              href={`/courses/${course.slug}`}
              className="uv-liquid-pill uv-card-hover group flex flex-col justify-between rounded-2xl p-5 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-[#0A1B33]/10 px-2.5 py-1 text-xs font-bold text-[#0B1F3A] dark:bg-[#1D63D8]/25 dark:text-blue-200">
                    {course.shortName}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] capitalize text-slate-600 dark:text-slate-300">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {course.qualificationLevel}
                  </span>
                </div>
                <h2 className="mt-3 text-base font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                  {course.name}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                  {course.description}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/40 pt-3 text-[11px] text-slate-600 dark:border-white/10 dark:text-slate-300">
                <span>{cat?.name ?? "General"}</span>
                <span>
                  {course.durationYears} yrs · {course.totalTerms} {course.academicStructure}s
                </span>
              </div>
            </Link>
          );
        })}
      </ScrollReveal>
    </div>
  );
}
