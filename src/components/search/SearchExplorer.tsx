"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import { ResourceCard } from "@/components/ui/ResourceCard";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/ui/StatePanels";
import { SearchResponse } from "@/lib/search/search-engine";
import { formatResourceType } from "@/lib/utils";
import { Category, Course, Specialization, Subject, University } from "@/types/domain";

interface TaxonomyPayload {
  categories: Category[];
  courses: Course[];
  specializations: Specialization[];
  universities: University[];
  subjects: Subject[];
}

const RESOURCE_TYPES = [
  "study_notes",
  "handwritten_notes",
  "pdf_notes",
  "previous_year_questions",
  "solved_papers",
  "important_questions",
  "question_banks",
  "assignments",
  "assignment_solutions",
  "practical_files",
  "lab_manuals",
  "reference_books",
  "open_textbooks",
  "video_lectures",
  "audio_lessons",
  "projects",
  "research_papers",
  "syllabus_documents",
  "course_materials",
];

export function SearchExplorer({
  initialTaxonomy,
  popularSearches,
}: {
  initialTaxonomy: TaxonomyPayload;
  popularSearches: { query: string; count: number }[];
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const [q, setQ] = useState(sp.get("q") ?? "");
  const [categoryId, setCategoryId] = useState(sp.get("categoryId") ?? "");
  const [courseId, setCourseId] = useState(sp.get("courseId") ?? "");
  const [specializationId, setSpecializationId] = useState(sp.get("specializationId") ?? "");
  const [universityId, setUniversityId] = useState(sp.get("universityId") ?? "");
  const [stateFilter, setStateFilter] = useState(sp.get("state") ?? "");
  const [termSlug, setTermSlug] = useState(sp.get("termSlug") ?? "");
  const [academicYear, setAcademicYear] = useState(sp.get("academicYear") ?? "");
  const [subjectId, setSubjectId] = useState(sp.get("subjectId") ?? "");
  const [resourceType, setResourceType] = useState(sp.get("resourceType") ?? "");
  const [language, setLanguage] = useState(sp.get("language") ?? "");
  const [fileFormat, setFileFormat] = useState(sp.get("fileFormat") ?? "");
  const [verificationStatus, setVerificationStatus] = useState(
    sp.get("verificationStatus") ?? ""
  );
  const [sort, setSort] = useState(sp.get("sort") ?? "relevance");
  const [page, setPage] = useState(Number(sp.get("page") ?? 1));

  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [debouncedText, setDebouncedText] = useState({ q, language, fileFormat, academicYear });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedText({ q, language, fileFormat, academicYear });
    }, 250);
    return () => clearTimeout(timer);
  }, [q, language, fileFormat, academicYear]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem("eduvault_recent_searches") || "[]") as string[];
        setRecentSearches(saved);
      } catch {
        setRecentSearches([]);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const fetchResults = useCallback(async (signal?: AbortSignal) => {
    setError(null);
    setIsUpdating(true);
    const params = new URLSearchParams();
    if (debouncedText.q.trim()) params.set("q", debouncedText.q.trim());
    if (categoryId) params.set("categoryId", categoryId);
    if (courseId) params.set("courseId", courseId);
    if (specializationId) params.set("specializationId", specializationId);
    if (universityId) params.set("universityId", universityId);
    if (stateFilter) params.set("state", stateFilter);
    if (termSlug) params.set("termSlug", termSlug);
    if (debouncedText.academicYear) params.set("academicYear", debouncedText.academicYear);
    if (subjectId) params.set("subjectId", subjectId);
    if (resourceType) params.set("resourceType", resourceType);
    if (debouncedText.language) params.set("language", debouncedText.language);
    if (debouncedText.fileFormat) params.set("fileFormat", debouncedText.fileFormat);
    if (verificationStatus) params.set("verificationStatus", verificationStatus);
    if (sort) params.set("sort", sort);
    params.set("page", String(page));

    try {
      const res = await fetch(`/api/search?${params.toString()}`, { signal });
      if (!res.ok) throw new Error("Search service returned an error.");
      const data = (await res.json()) as SearchResponse;
      setResults(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Failed to load search results.");
    } finally {
      setLoading(false);
      setIsUpdating(false);
    }
  }, [
    debouncedText,
    categoryId,
    courseId,
    specializationId,
    universityId,
    stateFilter,
    termSlug,
    subjectId,
    resourceType,
    verificationStatus,
    sort,
    page,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    const id = requestAnimationFrame(() => {
      void fetchResults(controller.signal);
    });
    return () => {
      cancelAnimationFrame(id);
      controller.abort();
    };
  }, [fetchResults]);

  const applyUrlSync = (overridePage = 1) => {
    setPage(overridePage);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (categoryId) params.set("categoryId", categoryId);
    if (courseId) params.set("courseId", courseId);
    if (universityId) params.set("universityId", universityId);
    if (resourceType) params.set("resourceType", resourceType);
    if (sort && sort !== "relevance") params.set("sort", sort);
    if (overridePage > 1) params.set("page", String(overridePage));
    router.replace(`/search?${params.toString()}`, { scroll: false });
  };

  const resetAllFilters = () => {
    setQ("");
    setCategoryId("");
    setCourseId("");
    setSpecializationId("");
    setUniversityId("");
    setStateFilter("");
    setTermSlug("");
    setAcademicYear("");
    setSubjectId("");
    setResourceType("");
    setLanguage("");
    setFileFormat("");
    setVerificationStatus("");
    setSort("relevance");
    setPage(1);
    router.replace("/search", { scroll: false });
  };

  const states = Array.from(new Set(initialTaxonomy.universities.map((u) => u.state))).sort();
  const activeChips: { label: string; clear: () => void }[] = [];
  if (categoryId) {
    const cat = initialTaxonomy.categories.find((c) => c.id === categoryId);
    activeChips.push({ label: `Category: ${cat?.name ?? categoryId}`, clear: () => setCategoryId("") });
  }
  if (courseId) {
    const c = initialTaxonomy.courses.find((x) => x.id === courseId);
    activeChips.push({ label: `Course: ${c?.shortName ?? courseId}`, clear: () => setCourseId("") });
  }
  if (universityId) {
    const u = initialTaxonomy.universities.find((x) => x.id === universityId);
    activeChips.push({ label: `University: ${u?.shortName ?? universityId}`, clear: () => setUniversityId("") });
  }
  if (stateFilter) {
    activeChips.push({ label: `State: ${stateFilter}`, clear: () => setStateFilter("") });
  }
  if (termSlug) {
    activeChips.push({ label: `Term: ${termSlug}`, clear: () => setTermSlug("") });
  }
  if (resourceType) {
    activeChips.push({
      label: `Type: ${formatResourceType(resourceType)}`,
      clear: () => setResourceType(""),
    });
  }
  if (verificationStatus) {
    activeChips.push({
      label: `Status: ${verificationStatus}`,
      clear: () => setVerificationStatus(""),
    });
  }

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyUrlSync(1);
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search courses, subjects, notes, PYQs, universities (typo-tolerant)..."
            className="uv-liquid-pill w-full rounded-2xl py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
          />
        </div>
        <select
          aria-label="Sort search results"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="uv-liquid-pill rounded-2xl px-3.5 py-3 text-sm font-medium text-slate-800 dark:text-slate-100"
        >
          <option value="relevance">Sort: Most Relevant</option>
          <option value="latest">Sort: Latest</option>
          <option value="most_downloaded">Sort: Most Downloaded</option>
          <option value="trending">Sort: Trending</option>
          <option value="highest_rated">Sort: Highest Rated</option>
        </select>
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="uv-liquid-pill inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
        </button>
      </form>

      {/* Recent & Popular Searches */}
      {(recentSearches.length > 0 || popularSearches.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {recentSearches.length > 0 && (
            <>
              <span className="font-semibold text-slate-700 dark:text-slate-300">Recent:</span>
              {recentSearches.map((term) => (
                <button
                  key={`rec-${term}`}
                  type="button"
                  onClick={() => {
                    setQ(term);
                    setPage(1);
                  }}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                >
                  {term}
                </button>
              ))}
            </>
          )}
          {popularSearches.length > 0 && (
            <>
              <span className="ml-2 font-semibold text-slate-700 dark:text-slate-300">Popular:</span>
              {popularSearches.map((ps) => (
                <button
                  key={`pop-${ps.query}`}
                  type="button"
                  onClick={() => {
                    setQ(ps.query);
                    setPage(1);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  {ps.query}
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.clear}
              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-200"
            >
              {chip.label}
              <X className="h-3.5 w-3.5" />
            </button>
          ))}
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-slate-500 underline hover:text-slate-800"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Sidebar Filters */}
        <aside
          className={`${
            mobileFiltersOpen ? "block" : "hidden"
          } uv-liquid-pill lg:block space-y-4 rounded-3xl p-5 h-fit`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <Filter className="h-4 w-4 text-blue-600" />
              Filter Resources
            </span>
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs text-blue-600 hover:underline"
            >
              Reset
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">Category</label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">All Categories</option>
                {initialTaxonomy.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">Course</label>
              <select
                value={courseId}
                onChange={(e) => {
                  setCourseId(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">All Courses</option>
                {initialTaxonomy.courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.shortName} — {c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">Specialization</label>
              <select
                value={specializationId}
                onChange={(e) => {
                  setSpecializationId(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">All Specializations</option>
                {initialTaxonomy.specializations.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">University</label>
              <select
                value={universityId}
                onChange={(e) => {
                  setUniversityId(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">All Universities</option>
                {initialTaxonomy.universities.map((u) => (
                  <option key={u.id} value={u.id}>{u.shortName} — {u.officialName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">State</label>
              <select
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">All States</option>
                {states.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">Semester / Year</label>
              <select
                value={termSlug}
                onChange={(e) => {
                  setTermSlug(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">All Terms</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={`sem-${n}`} value={`semester-${n}`}>Semester {n}</option>
                ))}
                <option value="year-1">Year 1</option>
                <option value="year-2">Year 2</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">All Subjects</option>
                {initialTaxonomy.subjects.map((subj) => (
                  <option key={subj.id} value={subj.id}>{subj.code} — {subj.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">Resource Type</label>
              <select
                value={resourceType}
                onChange={(e) => {
                  setResourceType(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">All Types</option>
                {RESOURCE_TYPES.map((rt) => (
                  <option key={rt} value={rt}>{formatResourceType(rt)}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300">Language</label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    setPage(1);
                  }}
                  placeholder="English, Hindi"
                  className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300">File Type</label>
                <input
                  type="text"
                  value={fileFormat}
                  onChange={(e) => {
                    setFileFormat(e.target.value);
                    setPage(1);
                  }}
                  placeholder="PDF, Video"
                  className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">Academic Year</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => {
                  setAcademicYear(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g., 2026-27"
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">Verification</label>
              <select
                value={verificationStatus}
                onChange={(e) => {
                  setVerificationStatus(e.target.value);
                  setPage(1);
                }}
                className="uv-liquid-pill mt-1 w-full rounded-xl p-2 text-slate-800 dark:text-slate-100"
              >
                <option value="">Any Verification</option>
                <option value="verified">Verified Only</option>
                <option value="pending_verification">Pending Verification</option>
              </select>
            </div>
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-3 space-y-4">
          {loading ? (
            <LoadingSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void fetchResults()} />
          ) : !results || results.items.length === 0 ? (
            <EmptyState
              title="No matching educational resources found"
              description="Try clearing some filters or searching with broader keywords. You can also submit a new open resource."
              actionHref="/submit"
              actionLabel="Submit a Resource"
            />
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing <strong>{results.items.length}</strong> of{" "}
                  <strong>{results.total}</strong> verified resources
                  {isUpdating ? " · Updating..." : ""}
                </span>
                <span>
                  Page {results.page} of {results.totalPages}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {results.items.map((item) => (
                  <ResourceCard key={item.id} resource={item} />
                ))}
              </div>

              {results.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    Page {page} / {results.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= results.totalPages}
                    onClick={() => setPage((p) => Math.min(results.totalPages, p + 1))}
                    className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
