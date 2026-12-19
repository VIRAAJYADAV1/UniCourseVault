"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Download, ExternalLink, Flag, Share2, Star } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { ResourceReview } from "@/types/domain";
import { formatDate } from "@/lib/utils";

export function ResourceInteractiveActions({
  resourceId,
  resourceSlug,
  sourceUrl,
  initialViews,
  initialDownloads,
  initialRatingAverage,
  initialRatingCount,
  initialReviews,
}: {
  resourceId: string;
  resourceSlug: string;
  sourceUrl: string;
  initialViews: number;
  initialDownloads: number;
  initialRatingAverage: number;
  initialRatingCount: number;
  initialReviews: ResourceReview[];
}) {
  const { user, showToast } = useApp();
  const [views, setViews] = useState(initialViews);
  const [downloads, setDownloads] = useState(initialDownloads);
  const [bookmarked, setBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reviews, setReviews] = useState<ResourceReview[]>(initialReviews);
  const [ratingAvg, setRatingAvg] = useState(initialRatingAverage);
  const [ratingCount, setRatingCount] = useState(initialRatingCount);
  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    void fetch(`/api/resources/${resourceId}/activity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "view" }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { viewCount?: number } | null) => {
        if (d?.viewCount !== undefined) setViews(d.viewCount);
      })
      .catch(() => {});
  }, [resourceId]);

  useEffect(() => {
    if (!user) return;
    void fetch("/api/bookmarks")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { bookmarks?: { resourceId: string }[] } | null) => {
        if (d?.bookmarks?.some((b) => b.resourceId === resourceId)) {
          setBookmarked(true);
        }
      })
      .catch(() => {});
  }, [user, resourceId]);

  const handleDownloadClick = async () => {
    try {
      const res = await fetch(`/api/resources/${resourceId}/activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "download" }),
      });
      if (res.ok) {
        const d = (await res.json()) as { downloadCount: number };
        setDownloads(d.downloadCount);
      }
    } catch {
      // ignore tracking error
    }
  };

  const toggleBookmark = async () => {
    if (!user) {
      showToast("Sign in required", "Please sign in to bookmark resources.", "info");
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resourceId }),
    });
    if (res.ok) {
      const d = (await res.json()) as { bookmarked: boolean };
      setBookmarked(d.bookmarked);
      showToast(
        d.bookmarked ? "Saved to Bookmarks" : "Removed from Bookmarks",
        undefined,
        "success"
      );
    }
  };

  const copyShareLink = async () => {
    const shareUrl = `${window.location.origin}/resources/${resourceSlug}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    showToast("Link copied", "Shareable resource URL copied to clipboard.", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Sign in required", "Sign in to rate and review resources.", "info");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/resources/${resourceId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: myRating, comment: myComment }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("Could not post review", data.error, "error");
        return;
      }
      setReviews((prev) => [
        data.review,
        ...prev.filter((r) => r.id !== data.review.id),
      ]);
      setRatingAvg(data.ratingAverage);
      setRatingCount(data.ratingCount);
      setMyComment("");
      showToast("Review saved", "Thank you for your feedback.", "success");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => void handleDownloadClick()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <Download className="h-4 w-4" />
          Access / Download Resource
          <ExternalLink className="h-3.5 w-3.5" />
        </a>

        <button
          type="button"
          onClick={() => void toggleBookmark()}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
            bookmarked
              ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "uv-liquid-pill text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
          }`}
        >
          <Bookmark className={`h-4 w-4 ${bookmarked ? "fill-current" : ""}`} />
          {bookmarked ? "Saved" : "Save Bookmark"}
        </button>

        <button
          type="button"
          onClick={() => void copyShareLink()}
          className="uv-liquid-pill inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 dark:text-slate-200"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
          {copied ? "Copied" : "Share"}
        </button>

        <Link
          href={`/report?resourceId=${encodeURIComponent(resourceId)}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
        >
          <Flag className="h-3.5 w-3.5" />
          Report Issue / Copyright
        </Link>
      </div>

      <div className="uv-liquid-pill flex flex-wrap gap-6 rounded-2xl px-4 py-3 text-xs text-slate-700 dark:text-slate-200">
        <span>
          <strong>{views}</strong> Real Views
        </span>
        <span>
          <strong>{downloads}</strong> Downloads / Opens
        </span>
        <span>
          <strong>{ratingCount > 0 ? `${ratingAvg} / 5` : "Unrated"}</strong> ({ratingCount} reviews)
        </span>
      </div>

      {/* Ratings & Reviews */}
      <div className="uv-liquid-pill rounded-3xl p-5">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Student Ratings &amp; Feedback
        </h2>

        <form onSubmit={submitReview} className="mt-4 space-y-3">
          <div className="flex items-center gap-2">
            <label htmlFor="rating-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Your Rating:
            </label>
            <select
              id="rating-select"
              value={myRating}
              onChange={(e) => setMyRating(Number(e.target.value))}
              className="uv-liquid-pill rounded-lg px-2.5 py-1 text-xs"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={myComment}
            onChange={(e) => setMyComment(e.target.value)}
            required
            minLength={3}
            maxLength={800}
            rows={2}
            placeholder={
              user
                ? "Share how helpful or accurate this resource was for your syllabus..."
                : "Sign in to submit a review..."
            }
            className="uv-liquid-pill w-full rounded-xl p-3 text-sm"
          />
          <button
            type="submit"
            disabled={submittingReview}
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submittingReview ? "Submitting..." : "Submit Review"}
          </button>
        </form>

        <div className="mt-6 space-y-3">
          {reviews.length === 0 ? (
            <p className="text-xs text-slate-500">No student reviews yet.</p>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {rev.userName}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {rev.rating}/5 · {formatDate(rev.createdAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
