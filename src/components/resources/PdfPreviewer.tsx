"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, FileText, ZoomIn, ZoomOut } from "lucide-react";

export function PdfPreviewer({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const isLocalOrDirectPdf =
    url.toLowerCase().endsWith(".pdf") || url.startsWith("/api/uploads/");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [loading, setLoading] = useState(isLocalOrDirectPdf);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLocalOrDirectPdf) {
      return;
    }

    let cancelled = false;

    async function renderPdf() {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
        const loadingTask = pdfjs.getDocument(url);
        const pdf = await loadingTask.promise;
        if (cancelled) return;
        setNumPages(pdf.numPages);
        setError(null);

        const safePage = Math.min(Math.max(pageNumber, 1), pdf.numPages);
        const page = await pdf.getPage(safePage);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport, canvas }).promise;
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? "Inline PDF preview could not load this file (external CORS or format). Use the source button above."
              : "Failed to preview PDF."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void renderPdf();
    return () => {
      cancelled = true;
    };
  }, [url, pageNumber, scale, isLocalOrDirectPdf]);

  if (!isLocalOrDirectPdf) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-900/60">
        <FileText className="mx-auto h-10 w-10 text-blue-600" />
        <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          External Educational Portal Resource
        </h3>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          This verified resource is hosted on its official provider portal to preserve attribution and licensing.
        </p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Open Official Resource <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0E192B]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          PDF Preview · {title}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            disabled={pageNumber <= 1}
            aria-label="Previous PDF page"
            className="rounded-lg border border-slate-200 p-1 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs text-slate-600 dark:text-slate-300">
            Page {pageNumber} of {numPages || 1}
          </span>
          <button
            type="button"
            onClick={() => setPageNumber((p) => Math.min(numPages || 1, p + 1))}
            disabled={pageNumber >= numPages}
            aria-label="Next PDF page"
            className="rounded-lg border border-slate-200 p-1 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="rounded-lg border border-slate-200 p-1 text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="rounded-lg border border-slate-200 p-1 text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex min-h-[360px] items-center justify-center overflow-x-auto bg-slate-100 p-4 dark:bg-slate-950">
        {loading && <p className="text-sm text-slate-500">Loading PDF preview...</p>}
        {error && (
          <div className="text-center">
            <p className="text-xs text-slate-600 dark:text-slate-400">{error}</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
            >
              Open PDF directly <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
        <canvas
          ref={canvasRef}
          className={`max-w-full rounded shadow-sm ${loading || error ? "hidden" : "block"}`}
        />
      </div>
    </div>
  );
}
