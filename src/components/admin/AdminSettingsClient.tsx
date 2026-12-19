"use client";

import React, { useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import { SystemSettings } from "@/types/domain";

export function AdminSettingsClient({ initialSettings }: { initialSettings: SystemSettings }) {
  const { showToast } = useApp();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const d = await res.json();
      if (!res.ok) {
        showToast("Settings update failed", d.error, "error");
        return;
      }
      setSettings(d.settings);
      showToast("Settings saved", "Global UniCourseVault settings updated.", "success");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0E192B]">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">System Settings</h1>
      <p className="text-xs text-slate-500">
        Restricted to Super Admin. Configures upload limits, SEO verification codes, and analytics consent controls.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold">Max File Upload Size (MB)</label>
          <input
            type="number"
            min={1}
            max={50}
            value={settings.maxUploadSizeMb}
            onChange={(e) =>
              setSettings((s) => ({ ...s, maxUploadSizeMb: Number(e.target.value) }))
            }
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold">Google Search Console Verification Code</label>
          <input
            type="text"
            value={settings.googleSiteVerificationCode}
            onChange={(e) =>
              setSettings((s) => ({ ...s, googleSiteVerificationCode: e.target.value }))
            }
            placeholder="google-site-verification token"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold">GA4 Measurement ID</label>
          <input
            type="text"
            value={settings.gaMeasurementId}
            onChange={(e) => setSettings((s) => ({ ...s, gaMeasurementId: e.target.value }))}
            placeholder="G-XXXXXXXXXX"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.requireEmailVerificationForSubmissions}
            onChange={(e) =>
              setSettings((s) => ({
                ...s,
                requireEmailVerificationForSubmissions: e.target.checked,
              }))
            }
          />
          Require verified email before submitting resources
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.enableAnalyticsConsentBanner}
            onChange={(e) =>
              setSettings((s) => ({ ...s, enableAnalyticsConsentBanner: e.target.checked }))
            }
          />
          Enable privacy-conscious analytics consent banner
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={settings.maintenanceMode}
            onChange={(e) => setSettings((s) => ({ ...s, maintenanceMode: e.target.checked }))}
          />
          Maintenance mode banner
        </label>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save System Settings"}
      </button>
    </form>
  );
}
