"use client";

import React, { useState } from "react";
import { ExternalLink, Search, Star } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

interface DiscoveredRepo {
  githubId: number;
  fullName: string;
  htmlUrl: string;
  description: string;
  stars: number;
  license: string;
  updatedAt: string;
  alreadyRegistered: boolean;
  checkedAt: string;
}

export function AdminGithubDiscoveryClient() {
  const { showToast } = useApp();
  const [query, setQuery] = useState("BCA notes university India");
  const [repos, setRepos] = useState<DiscoveredRepo[]>([]);
  const [loading, setLoading] = useState(false);
  const [rateInfo, setRateInfo] = useState<string | null>(null);

  const runSearch = async (customQuery?: string) => {
    const q = customQuery ?? query;
    setQuery(q);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/github-discovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("GitHub discovery error", data.error, "error");
        return;
      }
      setRepos(data.repositories ?? []);
      setRateInfo(
        `GitHub API rate limit remaining: ${data.rateRemaining ?? "unknown"} (${
          data.tokenConfigured ? "authenticated token active" : "unauthenticated public tier"
        })`
      );
    } finally {
      setLoading(false);
    }
  };

  const registerPendingSource = async (repo: DiscoveredRepo) => {
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: repo.fullName,
        sourceType: "github_repo",
        url: repo.htmlUrl,
        description: repo.description,
        license: repo.license,
        status: "pending", // Never auto-publishes unverified materials
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("Registration failed", d.error, "error");
      return;
    }
    setRepos((prev) =>
      prev.map((r) => (r.githubId === repo.githubId ? { ...r, alreadyRegistered: true } : r))
    );
    showToast(
      "Added to Source Registry (Pending)",
      "Approve the source in Source Registry after verifying its license.",
      "success"
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          GitHub Public Repository Discovery
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Search public GitHub repositories via the official REST API. Discovered repositories require manual license review and never auto-publish.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          "BCA notes",
          "B.Tech CSE notes",
          "AKTU previous year question papers",
          "university study material India",
        ].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => void runSearch(preset)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
          >
            {preset}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch();
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search GitHub public repositories..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Searching GitHub..." : "Search GitHub"}
        </button>
      </form>

      {rateInfo && <p className="text-xs text-slate-500">{rateInfo}</p>}

      <div className="space-y-3">
        {repos.map((repo) => (
          <div
            key={repo.githubId}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a
                href={repo.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:underline"
              >
                {repo.fullName} <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <span className="inline-flex items-center gap-1 text-xs text-amber-600">
                <Star className="h-3.5 w-3.5 fill-current" />
                {repo.stars}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{repo.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>License: <strong>{repo.license}</strong></span>
              {repo.alreadyRegistered ? (
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  In Source Registry
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void registerPendingSource(repo)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
                >
                  Save to Source Registry (Pending)
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
