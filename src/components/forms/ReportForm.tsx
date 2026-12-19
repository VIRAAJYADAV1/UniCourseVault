"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useApp } from "@/components/providers/AppProvider";

export function ReportForm() {
  const sp = useSearchParams();
  const { user, showToast } = useApp();

  const [resourceId, setResourceId] = useState(sp.get("resourceId") ?? "");
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [reportType, setReportType] = useState(sp.get("type") ?? "copyright");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [reporterEmail, setReporterEmail] = useState(user?.email ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceId: resourceId || undefined,
          resourceTitle: resourceTitle || undefined,
          resourceUrl: resourceUrl || undefined,
          reportType,
          reason,
          details,
          reporterEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("Report submission failed", data.error, "error");
        return;
      }
      setSubmittedId(data.reportId);
      showToast("Report submitted", "Moderators have received your report.", "success");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
        <p className="font-bold">Report Logged (Reference: {submittedId})</p>
        <p className="mt-1 text-xs">
          Our moderation team reviews copyright and accuracy reports promptly and logs all actions.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="report-type" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Report Category
          </label>
          <select
            id="report-type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="copyright">Copyright / Takedown Request</option>
            <option value="spam">Spam / Promotional Content</option>
            <option value="incorrect">Incorrect Syllabus / Subject Mapping</option>
            <option value="broken_link">Broken Source Link</option>
            <option value="inappropriate">Inappropriate Content</option>
          </select>
        </div>

        <div>
          <label htmlFor="report-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Your Email
          </label>
          <input
            id="report-email"
            type="email"
            required
            value={reporterEmail}
            onChange={(e) => setReporterEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="report-res-id" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Resource ID (optional)
          </label>
          <input
            id="report-res-id"
            type="text"
            value={resourceId}
            onChange={(e) => setResourceId(e.target.value)}
            placeholder="e.g., res-comp-fund-notes"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <div>
          <label htmlFor="report-res-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Resource Title (optional)
          </label>
          <input
            id="report-res-title"
            type="text"
            value={resourceTitle}
            onChange={(e) => setResourceTitle(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </div>

      <div>
        <label htmlFor="report-url" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Resource URL (optional)
        </label>
        <input
          id="report-url"
          type="url"
          value={resourceUrl}
          onChange={(e) => setResourceUrl(e.target.value)}
          placeholder="https://..."
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div>
        <label htmlFor="report-reason" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Summary Reason
        </label>
        <input
          id="report-reason"
          type="text"
          required
          minLength={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Briefly state the issue..."
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div>
        <label htmlFor="report-details" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Detailed Description / Proof
        </label>
        <textarea
          id="report-details"
          rows={4}
          required
          minLength={15}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Provide specific details, copyright ownership info, or syllabus correction references..."
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
      >
        {submitting ? "Submitting Report..." : "Submit Report"}
      </button>
    </form>
  );
}
