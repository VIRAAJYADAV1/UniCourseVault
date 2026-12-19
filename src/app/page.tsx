import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  FileCheck2,
  GraduationCap,
  Layers,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import {
  getPlatformReviews,
  getPlatformStats,
  getPopularSearches,
  listCollection,
} from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { CategoryResourcesSection } from "@/components/home/CategoryResourcesSection";
import { ReviewsMarqueeSection } from "@/components/home/ReviewsMarqueeSection";
import { ScrollReveal } from "@/components/ui/ScrollMotion";
import { Category, Course, University } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "UniCourseVault — One Platform. Every Learning Resource.",
  description:
    "Discover verified study notes, official university syllabi, previous year questions, and open educational resources across India's universities and programmes.",
  path: "/",
});

export default async function HomePage() {
  const [stats, categories, courses, universities, resources, popularSearches, platformReviews] =
    await Promise.all([
      getPlatformStats(),
      listCollection<Category>(COLLECTIONS.CATEGORIES),
      listCollection<Course>(COLLECTIONS.COURSES),
      listCollection<University>(COLLECTIONS.UNIVERSITIES),
      getEnrichedApprovedResources(),
      getPopularSearches(5),
      getPlatformReviews(),
    ]);

  const activeCategories = categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const activeCourses = courses.filter((c) => c.isActive).slice(0, 12);
  const verifiedUniversities = universities.slice(0, 6);
  const categoryResourceCounts = new Map<string, number>();
  for (const r of resources) {
    categoryResourceCounts.set(r.categoryId, (categoryResourceCounts.get(r.categoryId) ?? 0) + 1);
  }

  return (
    <div>
      {/* Clean Static Clear-Water Hero Section */}
      <section className="uv-dot-grid-footer relative overflow-hidden border-b border-[#0A1B33]/15 text-[#0A1B33] dark:border-[#D4AF37]/25 dark:text-slate-100">

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          {/* Top Frosted Status Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/contact"
              className="uv-liquid-pill group inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium hover:-translate-y-0.5"
            >
              <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#1D63D8] to-[#D4AF37]" />
              <span className="text-slate-300">Let&apos;s talk</span>
              <span className="font-semibold text-[#0A1B33] dark:text-white">
                connect@nexuslnu.online
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#1D63D8] transition-transform group-hover:translate-x-0.5 dark:text-[#E7C866]" />
            </Link>

            <span className="uv-liquid-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#1D63D8] dark:text-[#F0D57A]">
              <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
              India&apos;s Open Academic Discovery Network
            </span>
          </div>

          {/* Main Hero Split */}
          <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="text-3xl font-bold tracking-tight text-[#0A1B33] dark:text-white sm:text-5xl">
                One Platform.{" "}
                <span className="bg-gradient-to-r from-[#1D63D8] to-[#D4AF37] bg-clip-text text-transparent dark:from-[#60A5FA] dark:to-[#E7C866]">
                  Every Learning Resource.
                </span>
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-100 sm:text-lg">
                Explore structured study notes, official syllabi, previous year papers, and open
                educational materials organized by Category, Course, University, Semester, Subject,
                and Unit.
              </p>

              {/* Frosted Liquid Glass Search Bar */}
              <form
                action="/search"
                method="GET"
                className="uv-liquid-pill mt-7 flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:rounded-full"
                role="search"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    name="q"
                    placeholder="Search BCA, B.Tech, AKTU, VTU, Data Structures, Financial Accounting..."
                    className="w-full bg-transparent py-2.5 pl-11 pr-4 text-sm font-medium text-white placeholder:text-slate-300 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="group relative inline-flex cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-xl border border-[#D4AF37]/70 bg-gradient-to-r from-[#1D63D8]/88 via-[#1447A6]/92 to-[#0A1B33]/92 px-6 py-2.5 text-sm font-semibold tracking-wide text-white shadow-[0_8px_20px_-6px_rgba(29,99,216,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-xl transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#F0D57A] hover:shadow-[0_12px_28px_-6px_rgba(212,175,55,0.42),0_6px_18px_-4px_rgba(29,99,216,0.5),inset_0_1px_0_rgba(255,255,255,0.5)] active:translate-y-0 sm:rounded-full dark:border-[#E7C866]/65 dark:from-[#1D63D8]/60 dark:via-[#0E316E]/70 dark:to-[#0A1B33]/80 dark:text-white dark:hover:border-[#F0D57A]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                  />
                  <span className="relative z-10">Search Resources</span>
                  <ArrowRight className="relative z-10 h-4 w-4 text-[#F0D57A] transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </form>
            </div>

            {/* Right Quick Browse Frosted Pills */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="uv-liquid-pill rounded-3xl p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D63D8] dark:text-[#E7C866]">
                  Quick Browse
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <Link
                    href="/courses/bca/aktu/semester-1"
                    className="uv-liquid-pill rounded-full px-3 py-1.5 font-semibold hover:-translate-y-0.5"
                  >
                    BCA AKTU Sem 1
                  </Link>
                  <Link
                    href="/courses/btech/vtu/semester-3"
                    className="uv-liquid-pill rounded-full px-3 py-1.5 font-semibold hover:-translate-y-0.5"
                  >
                    B.Tech VTU Sem 3
                  </Link>
                  <Link
                    href="/courses/bcom/university-of-delhi/semester-1"
                    className="uv-liquid-pill rounded-full px-3 py-1.5 font-semibold hover:-translate-y-0.5"
                  >
                    B.Com DU
                  </Link>
                  <Link
                    href="/courses/iti"
                    className="uv-liquid-pill rounded-full px-3 py-1.5 font-semibold hover:-translate-y-0.5"
                  >
                    ITI / NCVT
                  </Link>
                  {popularSearches.map((ps) => (
                    <Link
                      key={ps.query}
                      href={`/search?q=${encodeURIComponent(ps.query)}`}
                      className="uv-liquid-pill rounded-full px-3 py-1.5 font-medium hover:-translate-y-0.5"
                    >
                      {ps.query}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Monumental Executive Brand Wordmark at Top */}
          <div className="my-7 flex flex-col items-center justify-center overflow-hidden py-1 text-center" aria-hidden="true">
            <p className="text-[2.3rem] font-extrabold tracking-[-0.035em] leading-none drop-shadow-sm sm:text-[4.4rem] md:text-[5.8rem] lg:text-[6.8rem]">
              <span className="bg-gradient-to-b from-[#0A1B33] to-[#1D63D8] bg-clip-text text-transparent dark:from-white dark:to-[#93C5FD]">
                UniCourse
              </span>
              <span className="bg-gradient-to-b from-[#B8860B] via-[#D4AF37] to-[#F0D57A] bg-clip-text text-transparent">
                Vault
              </span>
            </p>
            <div className="mt-2 h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-80" />
          </div>

          {/* Real Database Metrics in Frosted Glass Pills */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="uv-liquid-pill rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#0A1B33] dark:text-white">{stats.totalCategories}</p>
              <p className="text-xs font-medium text-slate-200">Academic Categories</p>
            </div>
            <div className="uv-liquid-pill rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#0A1B33] dark:text-white">{stats.totalCourses}</p>
              <p className="text-xs font-medium text-slate-200">Active Programmes</p>
            </div>
            <div className="uv-liquid-pill rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#0A1B33] dark:text-white">{stats.totalUniversities}</p>
              <p className="text-xs font-medium text-slate-200">Verified Institutions</p>
            </div>
            <div className="uv-liquid-pill rounded-2xl p-4">
              <p className="text-2xl font-bold text-[#1D63D8] dark:text-[#F0D57A]">
                {stats.totalApprovedResources}
              </p>
              <p className="text-xs font-medium text-slate-200">Verified Resources</p>
            </div>
          </div>
        </div>
      </section>

      {/* Initial Focus Programmes */}
      <ScrollReveal className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Popular Programmes Across India
            </h2>
            <p className="mt-1 text-sm text-slate-200">
              Navigate directly by degree, diploma, or vocational track with university-specific syllabi.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#1D63D8] hover:underline dark:text-blue-400"
          >
            All Courses <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {activeCourses.map((course) => (
            <Link
              key={course.id}
              href={`/courses/${course.slug}`}
              className="uv-liquid-pill uv-card-hover group rounded-2xl p-4 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-[#0A1B33] px-2 py-1 text-xs font-bold text-[#F0D57A] dark:bg-[#1D63D8]/25 dark:text-[#93C5FD]">
                  {course.shortName}
                </span>
                <GraduationCap className="h-4 w-4 text-slate-400 group-hover:text-[#1D63D8] dark:group-hover:text-[#E7C866]" />
              </div>
              <p className="mt-2.5 line-clamp-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                {course.name}
              </p>
              <p className="mt-1 text-[11px] font-medium capitalize text-slate-300">
                {course.qualificationLevel} · {course.totalTerms} {course.academicStructure}s
              </p>
            </Link>
          ))}
        </div>
      </ScrollReveal>

      {/* Category-Wise Verified Resources */}
      <CategoryResourcesSection categories={activeCategories} resources={resources} />

      {/* 18 Master Categories */}
      <ScrollReveal delayMs={60} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Explore All 18 Academic Categories
            </h2>
            <p className="mt-1 text-sm text-slate-200">
              Dynamic, admin-extensible taxonomy spanning technology, sciences, commerce, law, health, and skills.
            </p>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#1D63D8] hover:underline dark:text-blue-400"
          >
            View Directory <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {activeCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="uv-liquid-pill uv-card-hover flex items-start gap-3.5 rounded-2xl p-4 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0A1B33]/5 text-[#0A1B33] dark:bg-[#1D63D8]/20 dark:text-[#60A5FA]">
                <Layers className="h-4 w-4" />
              </span>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {cat.name}
                  </h3>
                  <span className="shrink-0 rounded-full bg-[#D4AF37]/15 px-2 py-0.5 text-[11px] font-semibold text-[#9A7B16] dark:bg-[#D4AF37]/20 dark:text-[#F0D57A]">
                    {categoryResourceCounts.get(cat.id) ?? 0}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-200">
                  {cat.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </ScrollReveal>

      {/* University Registry & Community CTA */}
      <section className="border-t border-white/40 bg-transparent py-12 dark:border-[#1B2D4A]/60">
        <ScrollReveal delayMs={80} className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Verified Indian Universities &amp; Institutions
              </h2>
              <Link
                href="/universities"
                className="text-xs font-semibold text-[#1D63D8] hover:underline dark:text-blue-400"
              >
                All Universities →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {verifiedUniversities.map((uni) => (
                <Link
                  key={uni.id}
                  href={`/universities/${uni.slug}`}
                  className="uv-liquid-pill uv-card-hover rounded-2xl p-4 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A1B33] dark:text-[#60A5FA]">
                      <Building2 className="h-3.5 w-3.5 text-[#1D63D8]" />
                      {uni.shortName}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {uni.state}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {uni.officialName}
                  </p>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-300">
                    {uni.recognitionInfo}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-br from-[#0A1B33] to-[#102A52] p-6 text-white shadow-lg">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-2.5 py-1 text-[11px] font-semibold text-[#F0D57A]">
                <FileCheck2 className="h-3.5 w-3.5 text-[#D4AF37]" />
                Moderated Quality
              </span>
              <h3 className="mt-4 text-xl font-bold">Share Open Notes &amp; PYQs</h3>
              <p className="mt-2 text-sm text-slate-200">
                Help peers across India by submitting your own handwritten notes, solved papers,
                lab manuals, or open-licensed reference links. Every submission goes through human
                copyright &amp; quality review.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E7C866] px-4 py-2.5 text-xs font-bold text-[#061121] transition hover:brightness-105"
              >
                <Upload className="h-4 w-4" />
                Submit Resource
              </Link>
              <Link
                href="/contributors"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-[#D4AF37]/50 hover:bg-white/10"
              >
                <Compass className="h-4 w-4" />
                Contributors
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>

      <ReviewsMarqueeSection initialReviews={platformReviews} />
    </div>
  );
}
