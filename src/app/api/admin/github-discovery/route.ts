import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { createAuditLog, listCollection } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { SourceRegistryEntry } from "@/types/domain";

const githubSearchSchema = z.object({
  query: z.string().trim().min(2).max(120),
});

interface GitHubRepoItem {
  id: number;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  updated_at: string;
  license: { spdx_id?: string; name?: string } | null;
  topics?: string[];
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiPermission(request, "sources:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rl = checkRateLimit(`gh-discovery:${auth.user.id}`, 15, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Discovery rate limit reached." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = githubSearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid search query." }, { status: 400 });
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "UniCourseVault-OER-Discovery/1.0",
  };
  if (process.env.GITHUB_API_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_API_TOKEN}`;
  }

  try {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(
      parsed.data.query
    )}&sort=stars&order=desc&per_page=12`;

    const res = await fetch(url, { headers, next: { revalidate: 0 } });
    const rateRemaining = res.headers.get("x-ratelimit-remaining");

    if (!res.ok) {
      return NextResponse.json(
        {
          error: `GitHub API returned status ${res.status}. Configure GITHUB_API_TOKEN in .env.local for higher rate limits.`,
          rateRemaining,
        },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { items?: GitHubRepoItem[] };
    const existingSources = await listCollection<SourceRegistryEntry>(COLLECTIONS.SOURCE_REGISTRY);
    const existingUrls = new Set(existingSources.map((s) => s.url.toLowerCase()));

    const repositories = (data.items ?? []).map((repo) => ({
      githubId: repo.id,
      fullName: repo.full_name,
      htmlUrl: repo.html_url,
      description: repo.description ?? "No repository description provided.",
      stars: repo.stargazers_count,
      license: repo.license?.spdx_id || repo.license?.name || "Unspecified (Verify before approval)",
      updatedAt: repo.updated_at,
      alreadyRegistered: existingUrls.has(repo.html_url.toLowerCase()),
      checkedAt: new Date().toISOString(),
    }));

    await createAuditLog({
      actorUserId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "GITHUB_SOURCE_DISCOVERY",
      targetCollection: COLLECTIONS.SOURCE_REGISTRY,
      targetId: parsed.data.query,
      summary: `Searched GitHub public repositories for "${parsed.data.query}" (${repositories.length} results)`,
    });

    return NextResponse.json({
      repositories,
      rateRemaining,
      tokenConfigured: Boolean(process.env.GITHUB_API_TOKEN),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `GitHub discovery failed: ${err.message}`
            : "GitHub discovery failed.",
      },
      { status: 502 }
    );
  }
}
