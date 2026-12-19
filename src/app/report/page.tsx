import React, { Suspense } from "react";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ReportForm } from "@/components/forms/ReportForm";

export const metadata = buildCanonicalMetadata({
  title: "Report a Resource or Copyright Concern",
  description: "Report copyright infringement, spam, broken links, or incorrect university/subject tags on UniCourseVault.",
  path: "/report",
});

export default function ReportResourcePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Report Resource", path: "/report" }]} />
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
        Report Resource / Takedown Request
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Flag copyright issues, spam, broken source URLs, or inaccurate syllabus tags for immediate moderator review.
      </p>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0E192B]">
        <Suspense fallback={<p className="text-sm text-slate-500">Loading report form...</p>}>
          <ReportForm />
        </Suspense>
      </div>
    </div>
  );
}
