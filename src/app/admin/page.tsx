import Link from "next/link";
import { COLLECTIONS } from "@/lib/db/collections";
import { getPlatformStats, listCollection } from "@/lib/db/repository";
import { formatDate } from "@/lib/utils";
import { AuditLog, ResourceReport, Submission } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, submissions, reports, logs] = await Promise.all([
    getPlatformStats(),
    listCollection<Submission>(COLLECTIONS.SUBMISSIONS),
    listCollection<ResourceReport>(COLLECTIONS.REPORTS),
    listCollection<AuditLog>(COLLECTIONS.AUDIT_LOGS),
  ]);

  const recentSubmissions = [...submissions]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const openReports = reports.filter((r) => r.status === "open" || r.status === "investigating").slice(0, 5);
  const recentLogs = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  const cards = [
    { label: "Approved Resources", value: stats.totalApprovedResources, href: "/admin/resources" },
    { label: "Pending Submissions", value: stats.totalPendingSubmissions, href: "/admin/moderation" },
    { label: "Open Reports", value: stats.totalOpenReports, href: "/admin/reports/copyright" },
    { label: "Universities", value: stats.totalUniversities, href: "/admin/universities" },
    { label: "Courses", value: stats.totalCourses, href: "/admin/courses" },
    { label: "Registered Users", value: stats.totalUsers, href: "/admin/users" },
    { label: "Real Logged-In Users", value: stats.totalRealLogins, href: "/admin/users" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Admin Dashboard Overview
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Live counts computed directly from database collections.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-400 dark:border-slate-800 dark:bg-[#0E192B]"
          >
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{c.value}</p>
            <p className="mt-1 text-xs text-slate-500">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Submissions</h2>
            <Link href="/admin/moderation" className="text-xs font-semibold text-blue-600 hover:underline">
              Open Queue
            </Link>
          </div>
          <ul className="mt-3 space-y-2 text-xs">
            {recentSubmissions.length === 0 ? (
              <li className="text-slate-500">No community submissions yet.</li>
            ) : (
              recentSubmissions.map((s) => (
                <li key={s.id} className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="truncate font-medium">{s.title}</span>
                  <span className="shrink-0 capitalize text-slate-500">{s.status}</span>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Open Reports</h2>
            <Link href="/admin/reports/copyright" className="text-xs font-semibold text-blue-600 hover:underline">
              Review Reports
            </Link>
          </div>
          <ul className="mt-3 space-y-2 text-xs">
            {openReports.length === 0 ? (
              <li className="text-slate-500">No open copyright or spam reports.</li>
            ) : (
              openReports.map((r) => (
                <li key={r.id} className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="truncate font-medium">{r.reason}</span>
                  <span className="shrink-0 uppercase text-red-600">{r.reportType}</span>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Recent Audit Logs</h2>
          <Link href="/admin/audit-logs" className="text-xs font-semibold text-blue-600 hover:underline">
            Full Audit Trail
          </Link>
        </div>
        <ul className="mt-3 space-y-2 text-xs">
          {recentLogs.length === 0 ? (
            <li className="text-slate-500">No administrative actions logged yet.</li>
          ) : (
            recentLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <span>
                  <strong className="text-blue-600">{log.action}</strong> — {log.summary}
                </span>
                <span className="text-slate-400">
                  {log.actorEmail} · {formatDate(log.createdAt)}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
