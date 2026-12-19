"use client";

import React, { useMemo, useState } from "react";
import { MessageSquarePlus, Pause, Play, Send, Sparkles, Star, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { PlatformReview } from "@/types/domain";

interface ReviewsMarqueeSectionProps {
  initialReviews: PlatformReview[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "UV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ReviewsMarqueeSection({ initialReviews }: ReviewsMarqueeSectionProps) {
  const { showToast } = useApp();
  const [reviews, setReviews] = useState<PlatformReview[]>(initialReviews);
  const [isPaused, setIsPaused] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [reviewerName, setReviewerName] = useState("");
  const [courseOrStream, setCourseOrStream] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return "5.0";
    const total = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  const marqueeItems = useMemo(() => [...reviews, ...reviews], [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/platform-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerName,
          courseOrStream,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("Could not save review", data.error ?? "Please check your details.", "error");
        return;
      }
      setReviews((prev) => [data.review as PlatformReview, ...prev]);
      setReviewerName("");
      setCourseOrStream("");
      setRating(5);
      setComment("");
      setShowForm(false);
      showToast("Review published", "Thank you for rating UniCourseVault!", "success");
    } catch {
      showToast("Network error", "Unable to submit your review right now.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Student Reviews and Ratings"
      className="border-t border-white/40 bg-transparent py-12 dark:border-[#1B2D4A]/60"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Royal-Navy & Gold Review Box matching Moderated Quality */}
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#0A1B33] to-[#102A52] p-6 text-white shadow-lg">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-1 text-[11px] font-semibold text-[#F0D57A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {averageRating} ★ Verified Student Reviews
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                  {reviews.length} Reviews
                </span>
              </div>
              <h2 className="mt-3 text-xl font-bold sm:text-2xl">
                Loved by Learners Across India
              </h2>
              <p className="mt-1.5 text-sm text-slate-200">
                Real 5-star feedback from BCA, B.Tech, Polytechnic, Commerce, Medical, Law, and
                OER learners using UniCourseVault every day.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E7C866] px-4 py-2.5 text-xs font-bold text-[#061121] transition hover:brightness-105"
              >
                {showForm ? <X className="h-4 w-4" /> : <MessageSquarePlus className="h-4 w-4" />}
                {showForm ? "Close Form" : "Write a 5-Star Review"}
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? "Resume review animation" : "Pause review animation"}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-[#D4AF37]/50 hover:bg-white/10"
              >
                {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {isPaused ? "Resume Scroll" : "Pause Scroll"}
              </button>
            </div>
          </div>

          {showForm && (
            <form
              onSubmit={handleSubmit}
              className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-white/15 bg-white/5 p-4 backdrop-blur-md sm:grid-cols-2"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-200">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Radhe"
                  className="w-full rounded-xl border border-white/20 bg-[#071426]/80 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-200">
                  Course / University
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={courseOrStream}
                  onChange={(e) => setCourseOrStream(e.target.value)}
                  placeholder="e.g. BCA · IGNOU"
                  className="w-full rounded-xl border border-white/20 bg-[#071426]/80 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold text-slate-200">Your Rating:</span>
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setRating(starVal)}
                      aria-label={`${starVal} star`}
                      className="rounded-md p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          starVal <= rating
                            ? "fill-[#E7C866] text-[#E7C866]"
                            : "text-slate-400"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-medium text-[#F0D57A]">{rating} / 5 Stars</span>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-200">
                  Your Review
                </label>
                <textarea
                  required
                  minLength={8}
                  maxLength={400}
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how UniCourseVault helped your semester or exam preparation..."
                  className="w-full rounded-xl border border-white/20 bg-[#071426]/80 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E7C866] px-4 py-2 text-xs font-bold text-[#061121] transition hover:brightness-105 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? "Publishing..." : "Publish Review"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Continuous Horizontal Side-Scrolling Review Boxes */}
      <div
        className={`uv-marquee-wrap relative mt-6 overflow-hidden py-2 ${
          isPaused ? "uv-marquee-paused" : ""
        }`}
      >
        <div className="uv-marquee-track flex w-max gap-4 px-4">
          {marqueeItems.map((rev, idx) => (
            <article
              key={`${rev.id}-${idx}`}
              className="uv-liquid-pill uv-card-hover flex w-[290px] shrink-0 flex-col justify-between rounded-2xl p-4 sm:w-[320px]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-gradient-to-br from-[#0A1B33] to-[#1D63D8] text-xs font-bold text-[#F0D57A]">
                      {getInitials(rev.reviewerName)}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-white">
                        {rev.reviewerName}
                      </h3>
                      <p className="truncate text-[11px] font-medium text-[#93C5FD]">
                        {rev.courseOrStream}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, sIdx) => (
                      <Star
                        key={sIdx}
                        className="h-3.5 w-3.5 fill-[#E7C866] text-[#E7C866]"
                      />
                    ))}
                  </div>
                </div>

                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-100">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
