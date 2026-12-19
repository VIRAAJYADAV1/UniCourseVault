"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export default function VerifyEmailPage() {
  const { user, refreshUser, showToast } = useApp();
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-email", { method: "PATCH" });
      if (res.ok) {
        await refreshUser();
        showToast("Email Verified", "Your account email is now marked verified.", "success");
      } else {
        showToast("Verification failed", "Please sign in first.", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 text-center dark:border-slate-800 dark:bg-[#0E192B]">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
          Email Verification
        </h1>
        {!user ? (
          <p className="mt-2 text-xs text-slate-500">
            Please <Link href="/login" className="text-blue-600 underline">sign in</Link> to verify your email address.
          </p>
        ) : user.emailVerified ? (
          <p className="mt-2 text-xs text-emerald-600">
            Your email ({user.email}) is verified.{" "}
            <Link href="/dashboard" className="underline font-semibold">Go to Dashboard</Link>
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Confirm verification for <strong>{user.email}</strong>.
            </p>
            <button
              type="button"
              onClick={() => void handleVerify()}
              disabled={loading}
              className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {loading ? "Verifying..." : "Verify Email Address"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
