import Link from "next/link";
import { Award, CheckCircle2, UserCheck } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ContributorProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Contributors Directory",
  description: "Meet educators, students, and OER curators contributing verified study resources to UniCourseVault.",
  path: "/contributors",
});

export default async function ContributorsDirectoryPage() {
  const contributors = await listCollection<ContributorProfile>(COLLECTIONS.CONTRIBUTORS);
  const sorted = [...contributors].sort(
    (a, b) => b.approvedSubmissionsCount - a.approvedSubmissionsCount
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Contributors", path: "/contributors" }]} />

      <div className="uv-liquid-pill flex flex-wrap items-end justify-between gap-4 rounded-3xl p-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Contributors Directory
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Badges and counts reflect strictly verified, moderator-approved contributions.
          </p>
        </div>
        <Link
          href="/submit"
          className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-700"
        >
          Become a Contributor
        </Link>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((c) => (
          <Link
            key={c.id}
            href={`/contributors/${c.id}`}
            className="uv-liquid-pill uv-card-hover rounded-2xl p-5 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <UserCheck className="h-4 w-4 text-blue-600" />
                {c.displayName}
              </span>
              {c.isVerifiedEducator && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Educator
                </span>
              )}
            </div>
            {c.institutionName && (
              <p className="mt-1 text-xs text-slate-500">{c.institutionName}</p>
            )}
            <p className="mt-2 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
              {c.bio}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {c.badges.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200"
                >
                  <Award className="h-3 w-3" />
                  {b}
                </span>
              ))}
            </div>
            <p className="mt-3 border-t border-white/40 pt-2.5 text-[11px] text-slate-600 dark:border-white/10 dark:text-slate-300">
              {c.approvedSubmissionsCount} approved contributions
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
