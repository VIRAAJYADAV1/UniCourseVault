"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Award, Bell, Bookmark, Clock, Download, FileCheck2, Settings } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatDate } from "@/lib/utils";
import {
  ContributorProfile,
  Course,
  Notification,
  Resource,
  Submission,
  University,
  UserActivity,
} from "@/types/domain";

export function StudentDashboardClient({
  bookmarkedResources,
  recentViews,
  downloadHistory,
  submissions,
  contributor,
  notifications,
  courses,
  universities,
}: {
  bookmarkedResources: Resource[];
  recentViews: (UserActivity & { resource?: Resource })[];
  downloadHistory: (UserActivity & { resource?: Resource })[];
  submissions: Submission[];
  contributor: ContributorProfile | null;
  notifications: Notification[];
  courses: Course[];
  universities: University[];
}) {
  const { user, refreshUser, showToast } = useApp();
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [preferredCourseIds, setPreferredCourseIds] = useState<string[]>(
    user?.preferredCourseIds ?? []
  );
  const [preferredUniversityId, setPreferredUniversityId] = useState(
    user?.preferredUniversityId ?? ""
  );
  const [emailModerationUpdates, setEmailModerationUpdates] = useState(
    user?.notificationSettings.emailModerationUpdates ?? true
  );
  const [emailNewResources, setEmailNewResources] = useState(
    user?.notificationSettings.emailNewResources ?? false
  );
  const [inAppAlerts, setInAppAlerts] = useState(
    user?.notificationSettings.inAppAlerts ?? true
  );
  const [saving, setSaving] = useState(false);

  const togglePreferredCourse = (id: string) => {
    setPreferredCourseIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const savePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          preferredCourseIds,
          preferredUniversityId,
          notificationSettings: {
            emailModerationUpdates,
            emailNewResources,
            inAppAlerts,
          },
        }),
      });
      if (res.ok) {
        await refreshUser();
        showToast("Preferences saved", "Your student profile settings were updated.", "success");
      } else {
        const d = await res.json();
        showToast("Update failed", d.error, "error");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Overview Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
          <Bookmark className="h-5 w-5 text-blue-600" />
          <p className="mt-2 text-2xl font-bold">{bookmarkedResources.length}</p>
          <p className="text-xs text-slate-500">Saved Bookmarks</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
          <FileCheck2 className="h-5 w-5 text-emerald-600" />
          <p className="mt-2 text-2xl font-bold">{submissions.length}</p>
          <p className="text-xs text-slate-500">Submitted Resources</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
          <Download className="h-5 w-5 text-indigo-600" />
          <p className="mt-2 text-2xl font-bold">{downloadHistory.length}</p>
          <p className="text-xs text-slate-500">Downloads Tracked</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]">
          <Award className="h-5 w-5 text-amber-500" />
          <p className="mt-2 text-2xl font-bold">{contributor?.badges.length ?? 0}</p>
          <p className="text-xs text-slate-500">Contributor Badges</p>
        </div>
      </div>

      {/* Bookmarks & Submissions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Bookmark className="h-4 w-4 text-blue-600" />
              Saved Resources &amp; Bookmarks
            </h2>
            <Link href="/search" className="text-xs font-semibold text-blue-600 hover:underline">
              Explore more
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {bookmarkedResources.length === 0 ? (
              <p className="text-xs text-slate-500">No saved bookmarks yet.</p>
            ) : (
              bookmarkedResources.map((r) => (
                <Link
                  key={r.id}
                  href={`/resources/${r.slug}`}
                  className="block rounded-xl border border-slate-100 p-3 hover:border-blue-300 dark:border-slate-800"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{r.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{r.fileFormat} · {r.license}</p>
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <FileCheck2 className="h-4 w-4 text-emerald-600" />
              Your Submissions &amp; Moderation Status
            </h2>
            <Link href="/submit" className="text-xs font-semibold text-emerald-600 hover:underline">
              + New Submission
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {submissions.length === 0 ? (
              <p className="text-xs text-slate-500">You have not submitted any resources yet.</p>
            ) : (
              submissions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{s.title}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        s.status === "approved"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : s.status === "rejected"
                            ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {s.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Submitted {formatDate(s.createdAt)}
                    {s.moderatorNotes ? ` · Note: ${s.moderatorNotes}` : ""}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recently Viewed, Download History, and Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Clock className="h-4 w-4 text-blue-600" />
            Recently Viewed
          </h2>
          <ul className="mt-3 space-y-2 text-xs">
            {recentViews.length === 0 ? (
              <li className="text-slate-500">No recent views yet.</li>
            ) : (
              recentViews.map((v) => (
                <li key={v.id}>
                  {v.resource ? (
                    <Link href={`/resources/${v.resource.slug}`} className="text-blue-600 hover:underline">
                      {v.resource.title}
                    </Link>
                  ) : (
                    <span>Resource {v.resourceId}</span>
                  )}
                </li>
              ))
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Download className="h-4 w-4 text-emerald-600" />
            Download History
          </h2>
          <ul className="mt-3 space-y-2 text-xs">
            {downloadHistory.length === 0 ? (
              <li className="text-slate-500">No downloads recorded yet.</li>
            ) : (
              downloadHistory.map((d) => (
                <li key={d.id}>
                  {d.resource ? (
                    <Link href={`/resources/${d.resource.slug}`} className="text-blue-600 hover:underline">
                      {d.resource.title}
                    </Link>
                  ) : (
                    <span>Resource {d.resourceId}</span>
                  )}
                </li>
              ))
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Bell className="h-4 w-4 text-amber-500" />
            Notifications
          </h2>
          <ul className="mt-3 space-y-2 text-xs">
            {notifications.length === 0 ? (
              <li className="text-slate-500">No notifications yet.</li>
            ) : (
              notifications.map((n) => (
                <li key={n.id} className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-900">
                  <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                  <p className="mt-0.5 text-slate-600 dark:text-slate-400">{n.message}</p>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>

      {/* Preferred Courses & Notification Settings */}
      <form
        onSubmit={savePreferences}
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0E192B]"
      >
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <Settings className="h-4 w-4 text-blue-600" />
          Profile, Preferred Courses &amp; Notification Settings
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Display Name
            </label>
            <input
              id="pref-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div>
            <label htmlFor="pref-uni" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preferred University
            </label>
            <select
              id="pref-uni"
              value={preferredUniversityId}
              onChange={(e) => setPreferredUniversityId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">None selected</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.shortName} — {u.officialName}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Preferred Programmes
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {courses.map((c) => {
              const selected = preferredCourseIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => togglePreferredCourse(c.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    selected
                      ? "bg-[#0B1F3A] text-white"
                      : "border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  }`}
                >
                  {c.shortName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-5 text-xs text-slate-700 dark:text-slate-300">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={emailModerationUpdates}
              onChange={(e) => setEmailModerationUpdates(e.target.checked)}
            />
            Moderation status updates
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={emailNewResources}
              onChange={(e) => setEmailNewResources(e.target.checked)}
            />
            New resources in preferred courses
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={inAppAlerts}
              onChange={(e) => setInAppAlerts(e.target.checked)}
            />
            In-app notifications
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
