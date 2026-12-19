"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatResourceType } from "@/lib/utils";
import { Resource } from "@/types/domain";

export function AdminResourcesClient({ initialResources }: { initialResources: Resource[] }) {
  const { showToast } = useApp();
  const [resources, setResources] = useState(initialResources);

  const updateStatus = async (id: string, status: Resource["status"], verificationStatus: Resource["verificationStatus"]) => {
    const res = await fetch("/api/admin/resources", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, verificationStatus }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("Update failed", d.error, "error");
      return;
    }
    setResources((prev) => prev.map((r) => (r.id === id ? d.resource : r)));
    showToast("Resource updated", `${d.resource.title} updated.`, "success");
  };

  const remove = async (id: string) => {
    const res = await fetch(`/api/admin/resources?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setResources((prev) => prev.filter((r) => r.id !== id));
      showToast("Resource deleted", undefined, "info");
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Resource Management</h1>
        <p className="mt-1 text-xs text-slate-500">
          Manage publication lifecycle, verification status, and compliance across all platform resources.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E192B]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
            <tr>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Verification</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {resources.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">
                  <Link href={`/resources/${r.slug}`} className="font-semibold text-blue-600 hover:underline">
                    {r.title}
                  </Link>
                  <p className="text-[11px] text-slate-500">{r.license}</p>
                </td>
                <td className="px-4 py-3">{formatResourceType(r.resourceType)}</td>
                <td className="px-4 py-3 capitalize">{r.status}</td>
                <td className="px-4 py-3 capitalize">{r.verificationStatus.replace("_", " ")}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => void updateStatus(r.id, "approved", "verified")}
                    className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateStatus(r.id, "archived", r.verificationStatus)}
                    className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800"
                  >
                    Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(r.id)}
                    className="inline-flex items-center rounded-lg border border-red-200 px-2 py-1 text-[11px] text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
