import Link from "next/link";
import { CheckCircle2, Download, Eye, FileText, Star } from "lucide-react";
import { EnrichedResource } from "@/lib/search/search-engine";
import { formatFileSize, formatResourceType } from "@/lib/utils";

export function ResourceCard({ resource }: { resource: EnrichedResource }) {
  return (
    <article className="uv-liquid-pill uv-card-hover group flex flex-col justify-between rounded-2xl p-5 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#1D63D8]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D63D8] dark:bg-[#1D63D8]/20 dark:text-blue-300">
            <FileText className="h-3 w-3" />
            {formatResourceType(resource.resourceType)}
          </span>
          <div className="flex items-center gap-1.5">
            {resource.isOpenEducationalResource && (
              <span className="rounded-full bg-[#D4AF37]/15 px-2 py-0.5 text-[11px] font-semibold text-[#9A7B16] dark:bg-[#D4AF37]/20 dark:text-[#F0D57A]">
                OER
              </span>
            )}
            {resource.verificationStatus === "verified" && (
              <span
                title="Verified resource metadata"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified
              </span>
            )}
          </div>
        </div>

        <Link href={`/resources/${resource.slug}`} className="mt-3 block">
          <h3 className="text-base font-semibold leading-snug text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
            {resource.title}
          </h3>
        </Link>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {resource.description}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-slate-700 dark:text-slate-200">
          <Link
            href={`/courses/${resource.courseSlug}`}
            className="rounded-md border border-white/40 bg-white/30 px-2 py-0.5 font-medium backdrop-blur-sm hover:bg-white/55 dark:border-white/10 dark:bg-white/10 dark:hover:bg-white/20"
          >
            {resource.courseShortName}
          </Link>
          <Link
            href={`/universities/${resource.universitySlug}`}
            className="rounded-md border border-white/40 bg-white/30 px-2 py-0.5 font-medium backdrop-blur-sm hover:bg-white/55 dark:border-white/10 dark:bg-white/10 dark:hover:bg-white/20"
          >
            {resource.universityShortName}
          </Link>
          <span className="rounded-md border border-white/40 bg-white/30 px-2 py-0.5 backdrop-blur-sm dark:border-white/10 dark:bg-white/10">
            {resource.subjectCode ? `${resource.subjectCode} · ` : ""}
            {resource.subjectName}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/40 pt-3 text-[11px] text-slate-600 dark:border-white/10 dark:text-slate-300">
        <span className="truncate max-w-[55%]" title={resource.license}>
          {resource.fileFormat} · {formatFileSize(resource.fileSizeBytes)}
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1" title="Views">
            <Eye className="h-3.5 w-3.5" />
            {resource.viewCount}
          </span>
          <span className="inline-flex items-center gap-1" title="Downloads">
            <Download className="h-3.5 w-3.5" />
            {resource.downloadCount}
          </span>
          {resource.ratingCount > 0 && (
            <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
              <Star className="h-3.5 w-3.5 fill-current" />
              {resource.ratingAverage}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
