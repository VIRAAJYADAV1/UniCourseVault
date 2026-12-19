"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export interface TaxonomyField {
  key: string;
  label: string;
  type?: "text" | "number" | "textarea" | "select" | "checkbox";
  required?: boolean;
  defaultValue?: string | number | boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
}

export function AdminTaxonomyModule({
  target,
  title,
  description,
  initialItems,
  fields,
  displayColumns,
}: {
  target: string;
  title: string;
  description: string;
  initialItems: Record<string, unknown>[];
  fields: TaxonomyField[];
  displayColumns: { key: string; label: string }[];
}) {
  const { showToast } = useApp();
  const [items, setItems] = useState<Record<string, unknown>[]>(initialItems);
  const [formState, setFormState] = useState<Record<string, unknown>>(() => {
    const init: Record<string, unknown> = {};
    for (const f of fields) {
      init[f.key] = f.defaultValue ?? (f.type === "checkbox" ? true : "");
    }
    return init;
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...formState };
      if (typeof payload.availableCourseIds === "string") {
        payload.availableCourseIds = payload.availableCourseIds
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);
      }
      if (typeof payload.officialSyllabusUrls === "string") {
        payload.officialSyllabusUrls = payload.officialSyllabusUrls
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);
      }

      const res = await fetch("/api/admin/taxonomy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, data: payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("Save failed", data.error, "error");
        return;
      }
      setItems((prev) => [data.item, ...prev.filter((i) => i.id !== data.item.id)]);
      showToast("Saved", `${title} record saved and audit-logged.`, "success");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(
      `/api/admin/taxonomy?target=${encodeURIComponent(target)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const d = await res.json();
      showToast("Delete failed", d.error, "error");
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
    showToast("Deleted", `Removed record ${id}.`, "info");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-[#0E192B]"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
          <Plus className="h-4 w-4 text-blue-600" />
          Add / Update Record
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
              {f.type === "checkbox" ? (
                <label className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={Boolean(formState[f.key])}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, [f.key]: e.target.checked }))
                    }
                  />
                  {f.label}
                </label>
              ) : (
                <>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {f.label}
                  </label>
                  {f.type === "select" ? (
                    <select
                      required={f.required}
                      value={String(formState[f.key] ?? "")}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="">Select...</option>
                      {f.options?.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  ) : f.type === "textarea" ? (
                    <textarea
                      rows={2}
                      required={f.required}
                      value={String(formState[f.key] ?? "")}
                      placeholder={f.placeholder}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  ) : (
                    <input
                      type={f.type ?? "text"}
                      required={f.required}
                      value={String(formState[f.key] ?? "")}
                      placeholder={f.placeholder}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, [f.key]: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Record"}
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E192B]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <tr>
              {displayColumns.map((col) => (
                <th key={col.key} className="px-4 py-3 font-semibold">{col.label}</th>
              ))}
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => (
              <tr key={String(item.id)}>
                {displayColumns.map((col) => (
                  <td key={col.key} className="px-4 py-3 text-slate-700 dark:text-slate-300">
                    {String(item[col.key] ?? "—")}
                  </td>
                ))}
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => void handleDelete(String(item.id))}
                    aria-label={`Delete ${String(item.id)}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:border-red-900"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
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
