"use client";

import React, { useState } from "react";
import { useApp } from "@/components/providers/AppProvider";

export function ContactForm() {
  const { showToast } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("Could not send message", data.error, "error");
        return;
      }
      setSubmitted(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      showToast("Message received", "Our team will review your inquiry shortly.", "success");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
        <p className="font-bold">Thank you for contacting UniCourseVault.</p>
        <p className="mt-1 text-xs">
          Your message has been logged for our team. Need to send another note?{" "}
          <button type="button" onClick={() => setSubmitted(false)} className="underline font-semibold">
            Reset form
          </button>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Full Name
          </label>
          <input
            id="contact-name"
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="uv-liquid-pill mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none dark:text-white"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Email Address
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="uv-liquid-pill mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none dark:text-white"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Subject
        </label>
        <input
          id="contact-subject"
          type="text"
          required
          minLength={4}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="uv-liquid-pill mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none dark:text-white"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Message
        </label>
        <textarea
          id="contact-message"
          rows={5}
          required
          minLength={15}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="uv-liquid-pill mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none dark:text-white"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
