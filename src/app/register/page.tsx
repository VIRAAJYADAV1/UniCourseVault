"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, MailCheck, ShieldCheck, UserPlus } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, showToast } = useApp();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpEnabled, setOtpEnabled] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/send-otp")
      .then((r) => r.json())
      .then((d: { otpEnabled?: boolean }) => {
        if (active && d.otpEnabled) {
          setOtpEnabled(true);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handleSendOtp = async () => {
    setError(null);
    setInfoMessage(null);
    if (!email.trim()) {
      setError("Please enter your Gmail or university email first.");
      return;
    }
    setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, displayName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to send verification code.");
      }
      setOtpToken(data.otpToken ?? "");
      setOtpCode("");
      setOtpSent(true);
      setInfoMessage(data.message ?? "6-digit OTP sent to your email inbox.");
      showToast("OTP Sent", "Check your Gmail/email inbox for the 6-digit code.", "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send OTP.";
      setError(
        /failed to fetch/i.test(msg)
          ? "Could not reach server. Please try again in a moment."
          : msg
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpEnabled && !otpSent) {
      await handleSendOtp();
      return;
    }
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError(
        "Password must be 8+ characters with at least 1 uppercase letter, 1 lowercase letter, and 1 number."
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          email,
          password,
          ...(otpEnabled ? { otpCode, otpToken } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Registration failed");
      }
      await refreshUser();
      showToast("Account created", "Welcome to UniCourseVault!", "success");
      router.push("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not register account.";
      setError(
        /failed to fetch/i.test(msg)
          ? "Could not reach server. Please try again in a moment."
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-[#0E192B]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <UserPlus className="h-4 w-4" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Create Student Account</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {otpEnabled
                ? "Verified 6-digit Gmail OTP required to join"
                : "Bookmark notes, track courses, and contribute OER"}
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{infoMessage}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="mt-5 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email Address (Gmail / University)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setOtpSent(false);
                  setOtpToken("");
                  setOtpCode("");
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              {otpEnabled && (
                <button
                  type="button"
                  onClick={() => void handleSendOtp()}
                  disabled={sendingOtp}
                  className="shrink-0 rounded-xl border border-[#1D63D8]/40 bg-[#1D63D8]/10 px-3 py-2 text-xs font-semibold text-[#1D63D8] hover:bg-[#1D63D8]/20 disabled:opacity-50 dark:text-[#93C5FD]"
                >
                  {sendingOtp ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                </button>
              )}
            </div>
          </div>

          {otpEnabled && otpSent && (
            <div>
              <label htmlFor="reg-otp" className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                6-Digit Gmail OTP Code
              </label>
              <input
                id="reg-otp"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter 6-digit code from inbox"
                className="mt-1 w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3.5 py-2.5 text-center text-base font-bold tracking-[0.35em] text-slate-900 dark:border-emerald-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password
            </label>
            <div className="relative mt-1">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Minimum 8 characters with uppercase, lowercase, and at least one number.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || sendingOtp}
            className="w-full rounded-xl bg-[#0B1F3A] py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {otpEnabled && !otpSent
              ? sendingOtp
                ? "Sending OTP..."
                : "Send 6-Digit OTP to Email"
              : loading
                ? "Creating account..."
                : otpEnabled
                  ? "Verify OTP & Create Account"
                  : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
