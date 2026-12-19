"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoogleAuthProvider, signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { Eye, EyeOff, Lock, MailCheck, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { getFirebaseClientAuth, isFirebaseClientConfigured } from "@/lib/firebase/client";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, showToast } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firebaseReady = isFirebaseClientConfigured();

  const submitCredentials = async (resending = false) => {
    setLoading(true);
    setError(null);
    try {
      const fbAuth = getFirebaseClientAuth();
      let signedInRole: string | undefined;
      if (fbAuth && process.env.NEXT_PUBLIC_EDUVAULT_FIREBASE_LOGIN === "true") {
        const cred = await signInWithEmailAndPassword(fbAuth, email, password);
        const idToken = await cred.user.getIdToken();
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Login failed");
        signedInRole = data.user?.role;
      } else {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            ...(!resending && otpStep ? { otpCode, otpToken } : {}),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Login failed");

        if (data.requiresOtp) {
          setOtpToken(data.otpToken ?? "");
          setOtpStep(true);
          setOtpCode("");
          setOtpMessage(data.message ?? "6-digit OTP sent to your email.");
          showToast("OTP Sent", "Check your Gmail/email inbox for the 6-digit login code.", "info");
          return;
        }
        signedInRole = data.user?.role;
      }

      await refreshUser();
      showToast("Welcome back", "Signed in to UniCourseVault.", "success");
      const isAdminRole =
        signedInRole === "super_admin" ||
        signedInRole === "admin" ||
        signedInRole === "moderator";
      router.push(isAdminRole ? "/admin" : "/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid email or password.";
      setError(
        /failed to fetch/i.test(msg)
          ? "Could not reach server. Please try again in a moment."
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCredentials(false);
  };

  const handleGoogleLogin = async () => {
    const fbAuth = getFirebaseClientAuth();
    if (!fbAuth) {
      showToast(
        "Firebase Google Login not configured",
        "Configure NEXT_PUBLIC_FIREBASE_* environment variables to enable Google Sign-In.",
        "info"
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(fbAuth, provider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "Google login failed");
      }
      await refreshUser();
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google Sign-In failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-[#0E192B]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
            <Lock className="h-4 w-4" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Sign in to UniCourseVault</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {otpStep
                ? "Enter the 6-digit OTP sent to your email to verify login"
                : "Access saved notes, submissions, and dashboard"}
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </div>
        )}

        {otpMessage && otpStep && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{otpMessage}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              readOnly={otpStep}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs font-medium text-blue-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                readOnly={otpStep}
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
          </div>

          {otpStep && (
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-otp" className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  6-Digit Verification OTP
                </label>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void submitCredentials(true)}
                    className="font-semibold text-blue-600 hover:underline disabled:opacity-50"
                  >
                    Resend OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep(false);
                      setOtpCode("");
                      setOtpToken("");
                      setOtpMessage(null);
                    }}
                    className="text-slate-500 hover:underline"
                  >
                    Change
                  </button>
                </div>
              </div>
              <input
                id="login-otp"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter 6-digit OTP from email"
                className="mt-1 w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3.5 py-2.5 text-center text-base font-bold tracking-[0.35em] text-slate-900 dark:border-emerald-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0B1F3A] py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading
              ? otpStep
                ? "Verifying OTP..."
                : "Checking credentials..."
              : otpStep
                ? "Verify OTP & Sign In"
                : "Sign In"}
          </button>
        </form>

        {firebaseReady && (
          <button
            type="button"
            onClick={() => void handleGoogleLogin()}
            disabled={loading}
            className="mt-3 w-full rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Continue with Google
          </button>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          New to UniCourseVault?{" "}
          <Link href="/register" className="font-semibold text-blue-600 hover:underline">
            Create a free student account
          </Link>
        </p>
      </div>
    </div>
  );
}
