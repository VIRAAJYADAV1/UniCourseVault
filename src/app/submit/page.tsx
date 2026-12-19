import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { SubmitResourceWorkflow } from "@/components/forms/SubmitResourceWorkflow";
import { Category, Course, Subject, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Submit Educational Resource",
  description: "Contribute verified notes, PYQs, practical files, or suggest universities and courses for UniCourseVault.",
  path: "/submit",
  noIndex: true,
});

export default async function SubmitResourcePage() {
  const [categories, courses, universities, subjects] = await Promise.all([
    listCollection<Category>(COLLECTIONS.CATEGORIES),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Submit Resource", path: "/submit" }]} />
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
        Community Contribution Workflow
      </h1>
      <p className="mt-1 mb-6 text-sm text-slate-600 dark:text-slate-400">
        Follow the 10-step verified submission pipeline. All resources enter moderation review before publishing.
      </p>

      <SubmitResourceWorkflow
        categories={categories.filter((c) => c.isActive).sort((a, b) => a.displayOrder - b.displayOrder)}
        courses={courses.filter((c) => c.isActive)}
        universities={universities}
        subjects={subjects}
      />
    </div>
  );
}
