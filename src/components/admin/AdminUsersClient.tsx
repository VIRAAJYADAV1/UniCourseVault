"use client";

import React, { useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { ContributorProfile, UserProfile, UserRole } from "@/types/domain";

const ROLES: UserRole[] = [
  "student",
  "contributor",
  "university_manager",
  "moderator",
  "admin",
  "super_admin",
];

export function AdminUsersClient({
  mode,
  initialUsers,
  initialContributors,
}: {
  mode: "users" | "contributors";
  initialUsers: Omit<UserProfile, "passwordHash">[];
  initialContributors: ContributorProfile[];
}) {
  const { showToast } = useApp();
  const [users, setUsers] = useState(initialUsers);
  const [contributors, setContributors] = useState(initialContributors);

  const updateUser = async (userId: string, patch: { role?: UserRole; isDisabled?: boolean }) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...patch }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("Permission / Update Error", d.error, "error");
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...patch } : u)));
    showToast("User updated", "Role/status saved and audit-logged.", "success");
  };

  const deleteUserAccount = async (userId: string, email: string) => {
    const res = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("Delete failed", d.error ?? "Unable to remove user.", "error");
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    showToast("User deleted", `${email} removed from registry.`, "success");
  };

  const toggleVerifiedEducator = async (userId: string, nextVal: boolean) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isVerifiedEducator: nextVal }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast("Update failed", d.error, "error");
      return;
    }
    setContributors((prev) =>
      prev.map((c) => (c.userId === userId ? { ...c, isVerifiedEducator: nextVal } : c))
    );
    showToast("Contributor updated", undefined, "success");
  };

  if (mode === "contributors") {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Contributor Management
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Verify educator profiles and inspect verified submission counts and badges.
          </p>
        </div>

        <div className="space-y-3">
          {contributors.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0E192B]"
            >
              <div>
                <p className="text-sm font-bold">{c.displayName}</p>
                <p className="text-xs text-slate-500">
                  Approved: {c.approvedSubmissionsCount} · Badges: {c.badges.join(", ") || "None"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleVerifiedEducator(c.userId, !c.isVerifiedEducator)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                  c.isVerifiedEducator
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                }`}
              >
                {c.isVerifiedEducator ? "Verified Educator ✓" : "Mark Verified Educator"}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const totalRealLogins = users.filter((u) => (u.loginCount ?? 0) > 0).length;
  const totalVerified = users.filter((u) => u.emailVerified).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">User Management</h1>
          <p className="mt-1 text-xs text-slate-500">
            Role assignments require Super Admin authorization and are enforced server-side.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold dark:border-slate-800 dark:bg-[#0E192B]">
            Registered: {users.length}
          </span>
          <span className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            Real Logins: {totalRealLogins}
          </span>
          <span className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
            Verified: {totalVerified}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E192B]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
            <tr>
              <th className="px-4 py-3 font-semibold">User</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Real Logins</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{u.displayName}</p>
                  <p className="text-[11px] text-slate-500">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Role for ${u.email}`}
                    value={u.role}
                    onChange={(e) => void updateUser(u.id, { role: e.target.value as UserRole })}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {u.loginCount ?? 0} {(u.loginCount ?? 0) === 1 ? "login" : "logins"}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {u.emailVerified ? "Verified" : "Unverified"}
                    {u.lastLoginAt ? ` · ${new Date(u.lastLoginAt).toLocaleString("en-IN")}` : ""}
                  </p>
                </td>
                <td className="px-4 py-3">
                  {u.isDisabled ? (
                    <span className="text-red-600 font-semibold">Disabled</span>
                  ) : (
                    <span className="text-emerald-600 font-semibold">Active</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => void updateUser(u.id, { isDisabled: !u.isDisabled })}
                    className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold dark:border-slate-700"
                  >
                    {u.isDisabled ? "Enable" : "Disable"}
                  </button>
                  {u.id !== "usr-super-admin-owner" && (
                    <button
                      type="button"
                      onClick={() => void deleteUserAccount(u.id, u.email)}
                      className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
