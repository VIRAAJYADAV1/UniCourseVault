import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { getPlatformStats, getPopularSearches, listCollection } from "@/lib/db/repository";
import { AuditLog, Resource, ResourceReport, Submission } from "@/types/domain";

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "admin:access");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [stats, submissions, reports, logs, resources, popularSearches] = await Promise.all([
    getPlatformStats(),
    listCollection<Submission>(COLLECTIONS.SUBMISSIONS),
    listCollection<ResourceReport>(COLLECTIONS.REPORTS),
    listCollection<AuditLog>(COLLECTIONS.AUDIT_LOGS),
    listCollection<Resource>(COLLECTIONS.RESOURCES),
    getPopularSearches(8),
  ]);

  const byTypeMap = new Map<string, number>();
  for (const r of resources) {
    byTypeMap.set(r.resourceType, (byTypeMap.get(r.resourceType) ?? 0) + 1);
  }

  return NextResponse.json({
    stats,
    recentSubmissions: submissions
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 8),
    recentReports: reports
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 8),
    recentAuditLogs: logs
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 12),
    resourcesByType: Array.from(byTypeMap.entries()).map(([type, count]) => ({ type, count })),
    popularSearches,
  });
}
