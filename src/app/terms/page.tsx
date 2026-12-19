import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata = buildCanonicalMetadata({
  title: "Terms and Conditions",
  description: "Terms of use governing UniCourseVault educational discovery, submissions, and moderation.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Terms & Conditions", path: "/terms" }]} />
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Terms &amp; Conditions</h1>
      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0E192B] dark:text-slate-300">
        <p>
          By accessing UniCourseVault, you agree to use all educational materials strictly for lawful
          academic study and in accordance with each resource&apos;s stated license.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Contributor Representations</h2>
        <p>
          Contributors affirm that every uploaded file or submitted link is either original work,
          openly licensed (such as Creative Commons / MIT), or officially public educational material
          they have permission to reference.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">2. Moderation &amp; Removal</h2>
        <p>
          UniCourseVault reserves the right to reject, archive, or remove any submission or listing that
          violates academic integrity, copyright law, or community guidelines.
        </p>
      </div>
    </div>
  );
}
