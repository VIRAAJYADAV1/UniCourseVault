"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EnrichedResource } from "@/lib/search/search-engine";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { ScrollReveal } from "@/components/ui/ScrollMotion";
import { Category } from "@/types/domain";

export function CategoryResourcesSection({
  categories,
  resources,
}: {
  categories: Category[];
  resources: EnrichedResource[];
}) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of resources) {
      map.set(r.categoryId, (map.get(r.categoryId) ?? 0) + 1);
    }
    return map;
  }, [resources]);

  const visibleResources = useMemo(() => {
    const list =
      selectedCategoryId === "all"
        ? resources
        : resources.filter((r) => r.categoryId === selectedCategoryId);
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  }, [resources, selectedCategoryId]);

  const activeCategory = categories.find((c) => c.id === selectedCategoryId);

  return (
    <section className="border-y border-white/40 bg-transparent py-12 dark:border-[#1B2D4A]/60">
      <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Category-Wise Learning Resources
            </h2>
            <p className="mt-1 text-sm text-[#0A1B33]/80 dark:text-slate-200">
              Select a category to browse verified OER, NPTEL lectures, IGNOU blocks, and syllabus notes.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href="/oer" className="text-emerald-600 hover:underline dark:text-emerald-400">
              Open OER
            </Link>
            <Link href="/trending" className="text-blue-600 hover:underline dark:text-blue-400">
              Trending
            </Link>
            <Link href="/latest" className="text-blue-600 hover:underline dark:text-blue-400">
              Latest
            </Link>
            <Link href="/most-downloaded" className="text-blue-600 hover:underline dark:text-blue-400">
              Most Downloaded
            </Link>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategoryId("all")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCategoryId === "all"
                ? "bg-[#0A1B33] text-[#F0D57A] ring-1 ring-[#D4AF37]/50 dark:bg-[#1D63D8] dark:text-white"
                : "uv-liquid-pill text-slate-100 hover:-translate-y-0.5 hover:border-[#1D63D8]/40 hover:text-[#F0D57A]"
            }`}
          >
            All Categories ({resources.length})
          </button>
          {categories.map((cat) => {
            const count = countByCategory.get(cat.id) ?? 0;
            if (count === 0) return null;
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#0A1B33] text-[#F0D57A] ring-1 ring-[#D4AF37]/50 dark:bg-[#1D63D8] dark:text-white"
                    : "uv-liquid-pill text-slate-100 hover:-translate-y-0.5 hover:border-[#1D63D8]/40 hover:text-[#F0D57A]"
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleResources.map((res) => (
            <ResourceCard key={res.id} resource={res} />
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <Link
            href={activeCategory ? `/categories/${activeCategory.slug}` : "/categories"}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D63D8] hover:underline dark:text-[#60A5FA]"
          >
            {activeCategory
              ? `View all in ${activeCategory.name}`
              : "Explore all 18 categories"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </ScrollReveal>
    </section>
  );
}
