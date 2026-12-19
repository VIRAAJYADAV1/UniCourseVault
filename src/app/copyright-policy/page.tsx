import Link from "next/link";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata = buildCanonicalMetadata({
  title: "Copyright Policy",
  description: "UniCourseVault copyright compliance, attribution standards, and takedown request process.",
  path: "/copyright-policy",
});

export default function CopyrightPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Copyright Policy", path: "/copyright-policy" }]} />
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Copyright Policy</h1>
      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0E192B] dark:text-slate-300">
        <p>
          UniCourseVault strictly prohibits uploading or redistributing copyrighted textbooks, paid coaching
          materials, or restricted university materials without explicit authorization.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Attribution &amp; Linking</h2>
        <p>
          When referencing official portals such as NPTEL, SWAYAM, IGNOU eGyanKosh, Bharat Skills,
          or university syllabus pages, UniCourseVault preserves original author credits, license terms,
          and direct outbound links rather than scraping or copying restricted files.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Takedown Requests</h2>
        <p>
          Rights holders can submit an immediate copyright review request via our{" "}
          <Link href="/report?type=copyright" className="font-semibold text-blue-600 underline">
            Report Resource
          </Link>{" "}
          page. Verified copyright claims result in prompt archiving and contributor review.
        </p>
      </div>
    </div>
  );
}
