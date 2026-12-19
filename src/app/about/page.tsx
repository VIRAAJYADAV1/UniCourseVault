import Link from "next/link";
import { BookOpen, CheckCircle2, ShieldCheck } from "lucide-react";
import { getPlatformStats } from "@/lib/db/repository";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "About UniCourseVault",
  description: "Learn about UniCourseVault's mission to organize verified open educational resources across Indian universities, colleges, and technical institutes.",
  path: "/about",
});

export default async function AboutPage() {
  const stats = await getPlatformStats();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "About Us", path: "/about" }]} />
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
        About UniCourseVault
      </h1>
      <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
        One Platform. Every Learning Resource.
      </p>

      <div className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0E192B] dark:text-slate-300">
        <p>
          Indian higher education spans Central Universities, State Technical Universities, IITs,
          NITs, Open Universities like IGNOU, Polytechnic Institutes, and ITI skill centres — each
          with distinct syllabus versions, semester or annual structures, and subject codes.
        </p>
        <p>
          UniCourseVault organizes open educational resources, official syllabus links, community-authored
          notes, lab manuals, and previous year question papers under a structured taxonomy:
          <strong>
            {" "}
            Category → Course → Specialization → University → Academic Year → Semester → Subject → Unit → Topic → Resource
          </strong>.
        </p>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
            <BookOpen className="h-5 w-5 text-blue-600" />
            <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
              {stats.totalApprovedResources}
            </p>
            <p className="text-xs text-slate-500">Verified Resources</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
              {stats.totalUniversities}
            </p>
            <p className="text-xs text-slate-500">Verified Institutions</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">100%</p>
            <p className="text-xs text-slate-500">Moderator-Reviewed Publishing</p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Editorial &amp; Copyright Principles
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs">
            <li>We never fabricate university recognition, accreditation, or affiliation records.</li>
            <li>We never automatically republish copyrighted textbooks or paywalled materials.</li>
            <li>All community contributions require explicit permission confirmation and pass moderation before appearing publicly.</li>
            <li>Original author credits, licenses, and official source URLs are preserved on every listing.</li>
          </ul>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/submit" className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white">
            Contribute a Resource
          </Link>
          <Link href="/contact" className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700">
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
