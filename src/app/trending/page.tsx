import { Flame } from "lucide-react";
import { searchResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { ScrollReveal } from "@/components/ui/ScrollMotion";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Trending Educational Resources",
  description: "Discover study notes, syllabi, and open courseware currently trending among students based on real engagement.",
  path: "/trending",
});

export default async function TrendingResourcesPage() {
  const results = await searchResources({ sort: "trending", pageSize: 24 });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Trending Resources", path: "/trending" }]} />
      <div className="uv-liquid-pill rounded-3xl p-6">
        <div className="flex items-center gap-2.5">
          <Flame className="h-6 w-6 text-amber-500" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Trending Learning Resources
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Ranked strictly from real student views and resource downloads — zero fabricated metrics.
        </p>
      </div>

      <ScrollReveal className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {results.items.map((r) => (
          <ResourceCard key={r.id} resource={r} />
        ))}
      </ScrollReveal>
    </div>
  );
}
