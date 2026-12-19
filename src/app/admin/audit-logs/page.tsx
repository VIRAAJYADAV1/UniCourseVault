import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { formatDate } from "@/lib/utils";
import { AuditLog } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  const logs = await listCollection<AuditLog>(COLLECTIONS.AUDIT_LOGS);
  const sorted = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Logs</h1>
        <p className="mt-1 text-xs text-slate-500">
          Immutable log of administrative mutations, moderation decisions, and role updates.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E192B]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
            <tr>
              <th className="px-4 py-3 font-semibold">Action</th>
              <th className="px-4 py-3 font-semibold">Summary</th>
              <th className="px-4 py-3 font-semibold">Actor</th>
              <th className="px-4 py-3 font-semibold">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  No audit events logged yet.
                </td>
              </tr>
            ) : (
              sorted.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-mono font-semibold text-blue-600">{log.action}</td>
                  <td className="px-4 py-3">{log.summary}</td>
                  <td className="px-4 py-3">
                    {log.actorEmail} ({log.actorRole})
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(log.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
