import { Globe } from "lucide-react";
import { searchResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { ScrollReveal } from "@/components/ui/ScrollMotion";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Open Educational Resources (OER)",
  description: "Free, openly licensed study materials from NPTEL, IGNOU eGyanKosh, DGT Bharat Skills, and Creative Commons contributors.",
  path: "/oer",
});

export default async function OerDirectoryPage() {
  const results = await searchResources({ oerOnly: true, sort: "latest", pageSize: 24 });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Open Educational Resources", path: "/oer" }]} />
      <div className="uv-liquid-pill rounded-3xl p-6">
        <div className="flex items-center gap-2.5">
          <Globe className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Open Educational Resources (OER)
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Freely accessible, openly licensed educational materials (Creative Commons, NPTEL, eGyanKosh, Bharat Skills) with full attribution.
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
