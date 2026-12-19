import { notFound } from "next/navigation";
import { Award, CheckCircle2 } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { getById } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { ContributorProfile } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ contributorId: string }>;
}) {
  const { contributorId } = await params;
  const contrib = await getById<ContributorProfile>(COLLECTIONS.CONTRIBUTORS, contributorId);
  if (!contrib) {
    return buildCanonicalMetadata({
      title: "Contributor Not Found",
      description: "Contributor profile not found.",
      path: `/contributors/${contributorId}`,
      noIndex: true,
    });
  }
  return buildCanonicalMetadata({
    title: `${contrib.displayName} — UniCourseVault Contributor`,
    description: contrib.bio,
    path: `/contributors/${contrib.id}`,
  });
}

export default async function ContributorDetailsPage({
  params,
}: {
  params: Promise<{ contributorId: string }>;
}) {
  const { contributorId } = await params;
  const contrib = await getById<ContributorProfile>(COLLECTIONS.CONTRIBUTORS, contributorId);
  if (!contrib) notFound();

  const resources = await getEnrichedApprovedResources();
  const contributed = resources.filter((r) => r.contributorId === contrib.userId);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { name: "Contributors", path: "/contributors" },
          { name: contrib.displayName, path: `/contributors/${contrib.id}` },
        ]}
      />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {contrib.displayName}
          </h1>
          {contrib.isVerifiedEducator && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified Educator
            </span>
          )}
        </div>
        {contrib.institutionName && (
          <p className="mt-1 text-sm text-slate-500">{contrib.institutionName}</p>
        )}
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{contrib.bio}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {contrib.badges.map((b) => (
            <span
              key={b}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-200"
            >
              <Award className="h-3.5 w-3.5" />
              {b}
            </span>
          ))}
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Verified Contributions ({contributed.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {contributed.map((r) => (
            <ResourceCard key={r.id} resource={r} />
          ))}
        </div>
      </section>
    </div>
  );
}
