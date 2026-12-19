import React, { Suspense } from "react";
import { COLLECTIONS } from "@/lib/db/collections";
import { getPopularSearches, listCollection } from "@/lib/db/repository";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { LoadingSkeleton } from "@/components/ui/StatePanels";
import { SearchExplorer } from "@/components/search/SearchExplorer";
import { Category, Course, Specialization, Subject, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Search Educational Resources, Courses & Notes",
  description:
    "Advanced multi-filter search across Indian university syllabi, BCA, B.Tech, B.Com, ITI notes, PYQs, and open educational resources.",
  path: "/search",
});

export default async function SearchPage() {
  const [categories, courses, specializations, universities, subjects, popularSearches] =
    await Promise.all([
      listCollection<Category>(COLLECTIONS.CATEGORIES),
      listCollection<Course>(COLLECTIONS.COURSES),
      listCollection<Specialization>(COLLECTIONS.SPECIALIZATIONS),
      listCollection<University>(COLLECTIONS.UNIVERSITIES),
      listCollection<Subject>(COLLECTIONS.SUBJECTS),
      getPopularSearches(6),
    ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Search", path: "/search" }]} />
      <h1 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
        Search UniCourseVault
      </h1>
      <p className="mb-6 text-sm text-slate-600 dark:text-slate-400">
        Filter across categories, courses, specializations, Indian universities, semesters, and subjects.
      </p>

      <Suspense fallback={<LoadingSkeleton count={6} />}>
        <SearchExplorer
          initialTaxonomy={{
            categories: categories.filter((c) => c.isActive).sort((a, b) => a.displayOrder - b.displayOrder),
            courses: courses.filter((c) => c.isActive),
            specializations: specializations.filter((s) => s.isActive),
            universities,
            subjects,
          }}
          popularSearches={popularSearches}
        />
      </Suspense>
    </div>
  );
}
