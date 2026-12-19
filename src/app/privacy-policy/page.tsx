import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata = buildCanonicalMetadata({
  title: "Privacy Policy",
  description: "UniCourseVault privacy policy covering authentication cookies, analytics consent, and user data protection.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Privacy Policy", path: "/privacy-policy" }]} />
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Privacy Policy</h1>
      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0E192B] dark:text-slate-300">
        <p>
          UniCourseVault collects only the minimum information required to provide secure authentication,
          saved bookmarks, resource submissions, and moderation accountability.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Authentication &amp; Cookies</h2>
        <p>
          We use HTTP-only, signed session cookies strictly for maintaining your logged-in state and
          enforcing role-based access controls. Optional analytics scripts load only after explicit user consent.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">2. Data Security</h2>
        <p>
          Passwords and session tokens are protected with strong cryptographic hashing and transport
          security headers. We never sell student data to third parties.
        </p>
      </div>
    </div>
  );
}
