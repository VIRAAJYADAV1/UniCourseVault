import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { getBySlug, getReviewsForResource } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata, learningResourceJsonLd } from "@/lib/seo/schema";
import { formatDate, formatFileSize, formatResourceType } from "@/lib/utils";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { PdfPreviewer } from "@/components/resources/PdfPreviewer";
import { ResourceInteractiveActions } from "@/components/resources/ResourceInteractiveActions";
import { Resource } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ resourceSlug: string }>;
}) {
  const { resourceSlug } = await params;
  const resource = await getBySlug<Resource>(COLLECTIONS.RESOURCES, resourceSlug);
  if (!resource || resource.status !== "approved") {
    return buildCanonicalMetadata({
      title: "Resource Not Found",
      description: "The requested educational resource is unavailable.",
      path: `/resources/${resourceSlug}`,
      noIndex: true,
    });
  }
  return buildCanonicalMetadata({
    title: resource.title,
    description: resource.description,
    path: `/resources/${resource.slug}`,
    type: "article",
  });
}

export default async function ResourceDetailsPage({
  params,
}: {
  params: Promise<{ resourceSlug: string }>;
}) {
  const { resourceSlug } = await params;
  const allEnriched = await getEnrichedApprovedResources();
  const resource = allEnriched.find((r) => r.slug === resourceSlug);
  if (!resource) notFound();

  const reviews = await getReviewsForResource(resource.id);
  const related = allEnriched
    .filter(
      (r) =>
        r.id !== resource.id &&
        (r.subjectId === resource.subjectId || r.courseId === resource.courseId)
    )
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            learningResourceJsonLd({
              title: resource.title,
              description: resource.description,
              path: `/resources/${resource.slug}`,
              authorName: resource.originalAuthor,
              license: resource.license,
              datePublished: resource.createdAt,
              dateModified: resource.updatedAt,
              language: resource.language,
            })
          ),
        }}
      />

      <Breadcrumbs
        items={[
          { name: resource.categoryName, path: `/categories/${resource.categorySlug}` },
          { name: resource.courseShortName, path: `/courses/${resource.courseSlug}` },
          {
            name: resource.subjectName,
            path: `/courses/${resource.courseSlug}/${resource.universitySlug}/${resource.termSlug}/${resource.subjectSlug}`,
          },
          { name: resource.title, path: `/resources/${resource.slug}` },
        ]}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="uv-liquid-pill rounded-3xl p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                <FileText className="h-3.5 w-3.5" />
                {formatResourceType(resource.resourceType)}
              </span>
              {resource.isOpenEducationalResource && (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Open Educational Resource
                </span>
              )}
              {resource.verificationStatus === "verified" && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Verified
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              {resource.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {resource.description}
            </p>
          </div>

          <PdfPreviewer url={resource.sourceUrl} title={resource.title} />

          <ResourceInteractiveActions
            resourceId={resource.id}
            resourceSlug={resource.slug}
            sourceUrl={resource.sourceUrl}
            initialViews={resource.viewCount}
            initialDownloads={resource.downloadCount}
            initialRatingAverage={resource.ratingAverage}
            initialRatingCount={resource.ratingCount}
            initialReviews={reviews}
          />
        </div>

        {/* Metadata & Attribution Sidebar */}
        <aside className="space-y-5">
          <div className="uv-liquid-pill rounded-3xl p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Academic Metadata &amp; Attribution
            </h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">Programme</dt>
                <dd className="font-semibold text-right">
                  <Link href={`/courses/${resource.courseSlug}`} className="text-blue-600 hover:underline">
                    {resource.courseShortName}
                  </Link>
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">University</dt>
                <dd className="font-semibold text-right">
                  <Link href={`/universities/${resource.universitySlug}`} className="text-blue-600 hover:underline">
                    {resource.universityShortName}
                  </Link>
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">Subject</dt>
                <dd className="font-semibold text-right">
                  {resource.subjectCode ? `${resource.subjectCode} · ` : ""}
                  {resource.subjectName}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">Term / Year</dt>
                <dd className="font-semibold text-right capitalize">
                  {resource.termSlug.replace("-", " ")} ({resource.academicYear})
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">Language</dt>
                <dd className="font-semibold text-right">{resource.language}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">Format &amp; Size</dt>
                <dd className="font-semibold text-right">
                  {resource.fileFormat} · {formatFileSize(resource.fileSizeBytes)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">Original Author</dt>
                <dd className="font-semibold text-right">{resource.originalAuthor}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">Contributor</dt>
                <dd className="font-semibold text-right">{resource.contributorName}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                <dt className="text-slate-500">License</dt>
                <dd className="font-semibold text-right text-emerald-700 dark:text-emerald-400">
                  {resource.license}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Updated</dt>
                <dd className="font-semibold text-right">{formatDate(resource.updatedAt)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            <div className="flex items-center gap-2 font-bold">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Attribution &amp; Copyright Compliance
            </div>
            <p className="mt-1.5 leading-relaxed">
              UniCourseVault preserves original author credits and source URLs. If you hold copyright and
              want this listing reviewed or removed, use the{" "}
              <Link href={`/report?resourceId=${resource.id}`} className="underline font-semibold">
                Report Resource
              </Link>{" "}
              form.
            </p>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Related Learning Resources
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {related.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
