import Link from "next/link";
import { getPlatformStats, getSystemSettings } from "@/lib/db/repository";
import { getSiteUrl } from "@/lib/seo/schema";

export const dynamic = "force-dynamic";

export default async function AdminSeoPage() {
  const [stats, settings] = await Promise.all([getPlatformStats(), getSystemSettings()]);
  const siteUrl = getSiteUrl();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">SEO Management</h1>
        <p className="mt-1 text-xs text-slate-500">
          Technical SEO health, indexable educational URLs, structured data, and Search Console verification status.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <h2 className="text-sm font-bold">Crawlability &amp; Endpoints</h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li>
              Canonical Base URL: <code>{siteUrl}</code>
            </li>
            <li>
              XML Sitemap:{" "}
              <Link href="/sitemap.xml" className="text-blue-600 underline">
                /sitemap.xml
              </Link>
            </li>
            <li>
              Robots Policy:{" "}
              <Link href="/robots.txt" className="text-blue-600 underline">
                /robots.txt
              </Link>{" "}
              (Allows Google, Bing, ChatGPT, Perplexity, Claude &amp; Gemini; disallows /admin, /dashboard, /api, /submit)
            </li>
            <li>
              AI Chatbot Index:{" "}
              <Link href="/llms.txt" className="text-blue-600 underline">
                /llms.txt
              </Link>{" "}
              &amp;{" "}
              <Link href="/llms-full.txt" className="text-blue-600 underline">
                /llms-full.txt
              </Link>
            </li>
            <li>
              Indexable Resources: <strong>{stats.totalApprovedResources}</strong> verified pages
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <h2 className="text-sm font-bold">Verification &amp; Structured Data</h2>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li>
              Google Search Console Token:{" "}
              <strong>
                {settings.googleSiteVerificationCode ||
                  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
                  "Not configured (set in System Settings)"}
              </strong>
            </li>
            <li>
              GA4 Measurement ID:{" "}
              <strong>
                {settings.gaMeasurementId ||
                  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
                  "Not configured"}
              </strong>
            </li>
            <li>Schema.org JSON-LD active: EducationalOrganization, WebSite (SearchAction), BreadcrumbList, Course, LearningResource</li>
          </ul>
          <Link
            href="/admin/settings"
            className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline"
          >
            Configure Verification Codes →
          </Link>
        </div>
      </div>
    </div>
  );
}
