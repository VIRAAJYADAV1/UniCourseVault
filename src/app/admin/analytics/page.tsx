import { COLLECTIONS } from "@/lib/db/collections";
import { getPlatformStats, getPopularSearches, listCollection } from "@/lib/db/repository";
import { formatResourceType } from "@/lib/utils";
import { Resource } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const [stats, resources, popularSearches] = await Promise.all([
    getPlatformStats(),
    listCollection<Resource>(COLLECTIONS.RESOURCES),
    getPopularSearches(10),
  ]);

  const byType = new Map<string, number>();
  for (const r of resources.filter((x) => x.status === "approved")) {
    byType.set(r.resourceType, (byType.get(r.resourceType) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Platform Analytics</h1>
        <p className="mt-1 text-xs text-slate-500">
          Real activity aggregates calculated directly from stored resources, views, downloads, and search logs.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
          <p className="text-2xl font-bold">{stats.totalViews}</p>
          <p className="text-xs text-slate-500">Total Resource Views</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
          <p className="text-2xl font-bold">{stats.totalDownloads}</p>
          <p className="text-xs text-slate-500">Total Downloads / Opens</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
          <p className="text-2xl font-bold">{stats.totalOerResources}</p>
          <p className="text-xs text-slate-500">Open Educational Resources</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
          <p className="text-2xl font-bold">{stats.totalSources}</p>
          <p className="text-xs text-slate-500">Registered Sources</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <h2 className="text-sm font-bold">Approved Resources by Type</h2>
          <ul className="mt-3 space-y-2 text-xs">
            {Array.from(byType.entries()).map(([type, count]) => (
              <li key={type} className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                <span>{formatResourceType(type)}</span>
                <strong>{count}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <h2 className="text-sm font-bold">Top Search Queries</h2>
          <ul className="mt-3 space-y-2 text-xs">
            {popularSearches.length === 0 ? (
              <li className="text-slate-500">No search queries recorded yet.</li>
            ) : (
              popularSearches.map((s) => (
                <li key={s.query} className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                  <span>{s.query}</span>
                  <strong>{s.count}</strong>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
