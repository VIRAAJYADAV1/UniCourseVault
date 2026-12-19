import { NextRequest, NextResponse } from "next/server";
import { logSearchQuery } from "@/lib/db/repository";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { searchResources } from "@/lib/search/search-engine";

export async function GET(request: NextRequest) {
  const ip = getClientIdentifier(request.headers);
  const rl = checkRateLimit(`search:${ip}`, 90, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Search rate limit exceeded." }, { status: 429 });
  }

  const sp = request.nextUrl.searchParams;
  const q = sp.get("q") ?? undefined;
  const response = await searchResources({
    q,
    categoryId: sp.get("categoryId") || undefined,
    courseId: sp.get("courseId") || undefined,
    specializationId: sp.get("specializationId") || undefined,
    universityId: sp.get("universityId") || undefined,
    state: sp.get("state") || undefined,
    termSlug: sp.get("termSlug") || undefined,
    academicYear: sp.get("academicYear") || undefined,
    subjectId: sp.get("subjectId") || undefined,
    resourceType: sp.get("resourceType") || undefined,
    language: sp.get("language") || undefined,
    fileFormat: sp.get("fileFormat") || undefined,
    verificationStatus: sp.get("verificationStatus") || undefined,
    oerOnly: sp.get("oerOnly") === "true",
    sort: (sp.get("sort") as "relevance" | "latest" | "most_downloaded" | "trending" | "highest_rated") || undefined,
    page: sp.get("page") ? Number(sp.get("page")) : 1,
    pageSize: sp.get("pageSize") ? Number(sp.get("pageSize")) : 12,
  });

  if (q && q.trim().length >= 2) {
    await logSearchQuery(q, response.total);
  }

  return NextResponse.json(response);
}
