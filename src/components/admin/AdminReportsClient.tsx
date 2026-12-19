"use client";

import React, { useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { formatDate } from "@/lib/utils";
import { ResourceReport } from "@/types/domain";

export function AdminReportsClient({
  title,
  description,
  initialReports,
}: {
  title: string;
  description: string;
  initialReports: ResourceReport[];
}) {
  const { showToast } = useApp();
  const [reports, setReports] = useState(initialReports);

  const updateReport = async (
    id: string,
    status: ResourceReport["status"],
    archiveReportedResource = false
  ) => {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, archiveReportedResource }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("Update failed", d.error, "error");
      return;
    }
    setReports((prev) => prev.map((r) => (r.id === id ? d.report : r)));
    showToast("Report updated", `Status set to ${status}.`, "success");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>

      {reports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#0E192B]">
          No reports in this category.
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold">{rep.reason}</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize dark:bg-slate-800">
                  {rep.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{rep.details}</p>
              <p className="mt-2 text-[11px] text-slate-500">
                Type: {rep.reportType} · Reporter: {rep.reporterEmail} · {formatDate(rep.createdAt)}
                {rep.resourceId ? ` · Resource: ${rep.resourceId}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void updateReport(rep.id, "resolved", Boolean(rep.resourceId))}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Resolve &amp; Archive Resource
                </button>
                <button
                  type="button"
                  onClick={() => void updateReport(rep.id, "resolved", false)}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Mark Resolved
                </button>
                <button
                  type="button"
                  onClick={() => void updateReport(rep.id, "dismissed", false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
