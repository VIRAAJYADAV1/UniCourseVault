"use client";

import React, { useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { SourceRegistryEntry } from "@/types/domain";

export function AdminSourcesClient({ initialSources }: { initialSources: SourceRegistryEntry[] }) {
  const { showToast } = useApp();
  const [sources, setSources] = useState(initialSources);
  const [name, setName] = useState("");
  const [sourceType, setSourceType] = useState<SourceRegistryEntry["sourceType"]>("oer");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [license, setLicense] = useState("CC BY-SA 4.0");
  const [status, setStatus] = useState<SourceRegistryEntry["status"]>("pending");

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, sourceType, url, description, license, status }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("Failed to save source", d.error, "error");
      return;
    }
    setSources((prev) => [d.source, ...prev]);
    setName("");
    setUrl("");
    setDescription("");
    showToast("Source registered", d.source.name, "success");
  };

  const toggleApprove = async (s: SourceRegistryEntry, nextStatus: SourceRegistryEntry["status"]) => {
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...s, status: nextStatus }),
    });
    const d = await res.json();
    if (res.ok) {
      setSources((prev) => prev.map((x) => (x.id === s.id ? d.source : x)));
      showToast("Source updated", `Status set to ${nextStatus}`, "success");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Source Registry</h1>
        <p className="mt-1 text-xs text-slate-500">
          Maintain approved university portals, official OER repositories, and public GitHub sources.
        </p>
      </div>

      <form onSubmit={addSource} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-[#0E192B]">
        <h2 className="text-sm font-bold">Register Educational Source</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Source Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value as SourceRegistryEntry["sourceType"])}
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="university_website">University Website</option>
            <option value="official_portal">Official Education Portal</option>
            <option value="oer">Open Educational Resource</option>
            <option value="github_repo">GitHub Repository</option>
            <option value="public_course_site">Public Course Website</option>
          </select>
          <input
            type="url"
            required
            placeholder="https://..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          <input
            type="text"
            required
            placeholder="License (e.g. CC BY-SA 4.0)"
            value={license}
            onChange={(e) => setLicense(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <textarea
          rows={2}
          required
          placeholder="Description..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
        />
        <div className="flex items-center gap-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as SourceRegistryEntry["status"])}
            className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
          </select>
          <button type="submit" className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white">
            Register Source
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {sources.map((s) => (
          <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">{s.name}</h3>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 underline">
                  {s.url}
                </a>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize dark:bg-slate-800">
                {s.status}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{s.description}</p>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>Type: {s.sourceType} · License: {s.license} · Checked: {s.lastCheckedDate}</span>
              <div className="space-x-2">
                <button
                  type="button"
                  onClick={() => void toggleApprove(s, "approved")}
                  className="font-semibold text-emerald-600 hover:underline"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => void toggleApprove(s, "rejected")}
                  className="font-semibold text-red-600 hover:underline"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
