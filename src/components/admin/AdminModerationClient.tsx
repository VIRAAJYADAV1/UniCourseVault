"use client";

import React, { useState } from "react";
import { Check, Eye, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatDate } from "@/lib/utils";
import { Submission } from "@/types/domain";

export function AdminModerationClient({
  initialSubmissions,
  title,
}: {
  initialSubmissions: Submission[];
  title: string;
}) {
  const { showToast } = useApp();
  const [submissions, setSubmissions] = useState<Submission[]>(initialSubmissions);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [oerById, setOerById] = useState<Record<string, boolean>>({});

  const act = async (submissionId: string, action: "approve" | "reject" | "under_review") => {
    const res = await fetch("/api/admin/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        submissionId,
        action,
        moderatorNotes: notesById[submissionId] ?? "",
        isOpenEducationalResource: Boolean(oerById[submissionId]),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("Moderation failed", data.error, "error");
      return;
    }
    setSubmissions((prev) =>
      prev.map((s) => (s.id === submissionId ? data.submission : s))
    );
    showToast(
      `Submission ${action}`,
      data.publishedResourceId
        ? `Published verified resource ${data.publishedResourceId}.`
        : "Submission status updated.",
      "success"
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
        <p className="mt-1 text-xs text-slate-500">
          Review ownership/license permissions and metadata before publishing into live resources.
        </p>
      </div>

      {submissions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-[#0E192B]">
          No community submissions in the queue.
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{sub.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Submitted by {sub.submittedByName} · {formatDate(sub.createdAt)} · Kind:{" "}
                    {sub.submissionKind}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize dark:bg-slate-800">
                  {sub.status.replace("_", " ")}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{sub.description}</p>

              <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-500">
                <span>License: {sub.license ?? "Unspecified"}</span>
                <span>Permission Confirmed: {sub.ownershipOrPermissionConfirmed ? "Yes" : "No"}</span>
                {sub.sourceUrl && (
                  <a
                    href={sub.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-blue-600 underline"
                  >
                    Inspect Source / File
                  </a>
                )}
              </div>

              {sub.duplicateWarningResourceId && (
                <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  Duplicate Warning: Matches existing resource ID <code>{sub.duplicateWarningResourceId}</code>
                </p>
              )}

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    placeholder="Moderator review note..."
                    value={notesById[sub.id] ?? ""}
                    onChange={(e) =>
                      setNotesById((prev) => ({ ...prev, [sub.id]: e.target.value }))
                    }
                    className="flex-1 min-w-[200px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={Boolean(oerById[sub.id])}
                      onChange={(e) =>
                        setOerById((prev) => ({ ...prev, [sub.id]: e.target.checked }))
                      }
                    />
                    Mark as OER
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void act(sub.id, "approve")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve &amp; Publish
                  </button>
                  <button
                    type="button"
                    onClick={() => void act(sub.id, "under_review")}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Under Review
                  </button>
                  <button
                    type="button"
                    onClick={() => void act(sub.id, "reject")}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
