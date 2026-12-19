"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";

export function ConsentBanner({
  enabled,
  gaMeasurementId,
}: {
  enabled: boolean;
  gaMeasurementId?: string;
}) {
  const [status, setStatus] = useState<"unknown" | "accepted" | "declined">("accepted");

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const saved = localStorage.getItem("eduvault_analytics_consent");
      if (saved === "accepted" || saved === "declined") {
        setStatus(saved);
      } else if (enabled) {
        setStatus("unknown");
      }
    });
    return () => cancelAnimationFrame(id);
  }, [enabled]);

  const decide = (choice: "accepted" | "declined") => {
    localStorage.setItem("eduvault_analytics_consent", choice);
    setStatus(choice);
  };

  return (
    <>
      {status === "accepted" && gaMeasurementId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
            strategy="afterInteractive"
          />
          <Script id="eduvault-ga-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaMeasurementId}', { anonymize_ip: true });
            `}
          </Script>
        </>
      )}

      {enabled && status === "unknown" && (
        <aside
          aria-label="Privacy and analytics consent"
          className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              UniCourseVault uses strictly necessary session cookies for authentication and optional privacy-friendly
              analytics to improve search discovery.{" "}
              <Link href="/privacy-policy" className="font-semibold text-blue-600 underline">
                Privacy Policy
              </Link>
              .
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => decide("declined")}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => decide("accepted")}
                className="rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Accept All
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
