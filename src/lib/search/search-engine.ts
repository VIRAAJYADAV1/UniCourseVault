import {
  Category,
  Course,
  Resource,
  ResourceType,
  Specialization,
  Subject,
  University,
  VerificationStatus,
} from "@/types/domain";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";

export interface SearchFilters {
  q?: string;
  categoryId?: string;
  courseId?: string;
  specializationId?: string;
  universityId?: string;
  state?: string;
  termSlug?: string;
  academicYear?: string;
  subjectId?: string;
  resourceType?: ResourceType | string;
  language?: string;
  fileFormat?: string;
  verificationStatus?: VerificationStatus | string;
  oerOnly?: boolean;
  sort?: "relevance" | "latest" | "most_downloaded" | "trending" | "highest_rated";
  page?: number;
  pageSize?: number;
}

export interface EnrichedResource extends Resource {
  categoryName: string;
  categorySlug: string;
  courseName: string;
  courseShortName: string;
  courseSlug: string;
  universityName: string;
  universityShortName: string;
  universitySlug: string;
  universityState: string;
  subjectName: string;
  subjectCode: string;
  subjectSlug: string;
  relevanceScore?: number;
}

export interface SearchResponse {
  items: EnrichedResource[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: {
    categories: { id: string; name: string; count: number }[];
    courses: { id: string; name: string; count: number }[];
    universities: { id: string; name: string; count: number }[];
    resourceTypes: { value: string; count: number }[];
  };
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j]!;
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = Math.min(prev, dp[j]!, dp[j - 1]!) + 1;
      }
      prev = temp;
    }
  }
  return dp[n]!;
}

export function fuzzyTokenMatchScore(queryToken: string, candidateText: string): number {
  const normalizedCandidate = candidateText.toLowerCase();
  if (normalizedCandidate.includes(queryToken)) {
    return 10;
  }
  if (queryToken.length < 3) return 0;
  const words = normalizedCandidate.split(/[\s\-_/.,()]+/).filter(Boolean);
  let bestScore = 0;
  const maxDist = queryToken.length <= 5 ? 1 : 2;
  for (const word of words) {
    if (Math.abs(word.length - queryToken.length) > maxDist) continue;
    const dist = levenshteinDistance(queryToken, word);
    if (dist <= maxDist) {
      const score = dist === 1 ? 6 : 3;
      if (score > bestScore) bestScore = score;
    }
  }
  return bestScore;
}

export async function getEnrichedApprovedResources(): Promise<EnrichedResource[]> {
  const [resources, categories, courses, universities, subjects] = await Promise.all([
    listCollection<Resource>(COLLECTIONS.RESOURCES),
    listCollection<Category>(COLLECTIONS.CATEGORIES),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
  ]);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const uniMap = new Map(universities.map((u) => [u.id, u]));
  const subjMap = new Map(subjects.map((s) => [s.id, s]));

  return resources
    .filter((r) => r.status === "approved")
    .map((r) => {
      const cat = catMap.get(r.categoryId);
      const course = courseMap.get(r.courseId);
      const uni = uniMap.get(r.universityId);
      const subj = subjMap.get(r.subjectId);
      return {
        ...r,
        categoryName: cat?.name ?? "General",
        categorySlug: cat?.slug ?? "general",
        courseName: course?.name ?? "Programme",
        courseShortName: course?.shortName ?? "Course",
        courseSlug: course?.slug ?? "course",
        universityName: uni?.officialName ?? "University",
        universityShortName: uni?.shortName ?? "Univ",
        universitySlug: uni?.slug ?? "university",
        universityState: uni?.state ?? "",
        subjectName: subj?.name ?? "Subject",
        subjectCode: subj?.code ?? "",
        subjectSlug: subj?.slug ?? "subject",
      };
    });
}

export async function searchResources(filters: SearchFilters): Promise<SearchResponse> {
  const all = await getEnrichedApprovedResources();

  const query = (filters.q ?? "").trim().toLowerCase();
  const queryTokens = query.split(/\s+/).filter(Boolean);

  const filtered = all
    .map((item): EnrichedResource | null => {
      if (filters.categoryId && item.categoryId !== filters.categoryId) return null;
      if (filters.courseId && item.courseId !== filters.courseId) return null;
      if (filters.specializationId && item.specializationId !== filters.specializationId) return null;
      if (filters.universityId && item.universityId !== filters.universityId) return null;
      if (
        filters.state &&
        item.universityState.toLowerCase() !== filters.state.toLowerCase()
      ) {
        return null;
      }
      if (filters.termSlug && item.termSlug !== filters.termSlug) return null;
      if (filters.academicYear && item.academicYear !== filters.academicYear) return null;
      if (filters.subjectId && item.subjectId !== filters.subjectId) return null;
      if (filters.resourceType && item.resourceType !== filters.resourceType) return null;
      if (
        filters.language &&
        !item.language.toLowerCase().includes(filters.language.toLowerCase())
      ) {
        return null;
      }
      if (
        filters.fileFormat &&
        !item.fileFormat.toLowerCase().includes(filters.fileFormat.toLowerCase())
      ) {
        return null;
      }
      if (filters.verificationStatus && item.verificationStatus !== filters.verificationStatus) {
        return null;
      }
      if (filters.oerOnly && !item.isOpenEducationalResource) return null;

      let score = 0;
      if (queryTokens.length > 0) {
        const titleField = item.title.toLowerCase();
        const metaField = [
          item.subjectName,
          item.subjectCode,
          item.courseShortName,
          item.courseName,
          item.universityShortName,
          item.universityName,
          item.contributorName,
          item.tags.join(" "),
          item.description,
        ]
          .join(" ")
          .toLowerCase();

        for (const token of queryTokens) {
          const titleScore = fuzzyTokenMatchScore(token, titleField) * 2;
          const metaScore = fuzzyTokenMatchScore(token, metaField);
          const tokenTotal = titleScore + metaScore;
          if (tokenTotal === 0) {
            return null;
          }
          score += tokenTotal;
        }
        if (titleField.includes(query)) score += 25;
        if (item.verificationStatus === "verified") score += 4;
      } else {
        score = item.verificationStatus === "verified" ? 5 : 1;
      }

      return { ...item, relevanceScore: score };
    })
    .filter((x): x is EnrichedResource => x !== null);

  const sortMode = filters.sort ?? (queryTokens.length > 0 ? "relevance" : "latest");
  filtered.sort((a, b) => {
    switch (sortMode) {
      case "most_downloaded":
        return b.downloadCount - a.downloadCount || b.createdAt.localeCompare(a.createdAt);
      case "trending":
        return (
          b.viewCount * 1 + b.downloadCount * 2 - (a.viewCount * 1 + a.downloadCount * 2) ||
          b.createdAt.localeCompare(a.createdAt)
        );
      case "highest_rated":
        return b.ratingAverage - a.ratingAverage || b.ratingCount - a.ratingCount;
      case "latest":
        return b.createdAt.localeCompare(a.createdAt);
      case "relevance":
      default:
        return (
          (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0) ||
          b.downloadCount - a.downloadCount ||
          b.createdAt.localeCompare(a.createdAt)
        );
    }
  });

  // Compute facets from matched items
  const catCounts = new Map<string, { id: string; name: string; count: number }>();
  const courseCounts = new Map<string, { id: string; name: string; count: number }>();
  const uniCounts = new Map<string, { id: string; name: string; count: number }>();
  const typeCounts = new Map<string, number>();

  for (const item of filtered) {
    const c = catCounts.get(item.categoryId) ?? {
      id: item.categoryId,
      name: item.categoryName,
      count: 0,
    };
    c.count += 1;
    catCounts.set(item.categoryId, c);

    const cr = courseCounts.get(item.courseId) ?? {
      id: item.courseId,
      name: item.courseShortName,
      count: 0,
    };
    cr.count += 1;
    courseCounts.set(item.courseId, cr);

    const un = uniCounts.get(item.universityId) ?? {
      id: item.universityId,
      name: item.universityShortName,
      count: 0,
    };
    un.count += 1;
    uniCounts.set(item.universityId, un);

    typeCounts.set(item.resourceType, (typeCounts.get(item.resourceType) ?? 0) + 1);
  }

  const pageSize = Math.min(Math.max(filters.pageSize ?? 12, 1), 48);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);
  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    facets: {
      categories: Array.from(catCounts.values()),
      courses: Array.from(courseCounts.values()),
      universities: Array.from(uniCounts.values()),
      resourceTypes: Array.from(typeCounts.entries()).map(([value, count]) => ({ value, count })),
    },
  };
}

export interface SearchSuggestion {
  label: string;
  type: "course" | "university" | "subject" | "resource";
  href: string;
}

export async function getSearchSuggestions(query: string): Promise<SearchSuggestion[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const [courses, universities, subjects, resources, specializations] = await Promise.all([
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
    listCollection<Resource>(COLLECTIONS.RESOURCES),
    listCollection<Specialization>(COLLECTIONS.SPECIALIZATIONS),
  ]);

  const suggestions: SearchSuggestion[] = [];

  for (const c of courses) {
    if (
      c.shortName.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      fuzzyTokenMatchScore(q, c.shortName) > 0
    ) {
      suggestions.push({
        label: `${c.shortName} — ${c.name}`,
        type: "course",
        href: `/courses/${c.slug}`,
      });
    }
  }

  for (const sp of specializations) {
    if (sp.name.toLowerCase().includes(q)) {
      const parent = courses.find((c) => c.id === sp.courseId);
      if (parent) {
        suggestions.push({
          label: `${parent.shortName} (${sp.name})`,
          type: "course",
          href: `/courses/${parent.slug}/specializations/${sp.slug}`,
        });
      }
    }
  }

  for (const u of universities) {
    if (u.officialName.toLowerCase().includes(q) || u.shortName.toLowerCase().includes(q)) {
      suggestions.push({
        label: `${u.shortName} — ${u.officialName}`,
        type: "university",
        href: `/universities/${u.slug}`,
      });
    }
  }

  for (const s of subjects) {
    if (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) {
      const course = courses.find((c) => c.id === s.courseId);
      const uni = universities.find((u) => u.id === s.universityId);
      if (course && uni) {
        suggestions.push({
          label: `${s.code}: ${s.name} (${uni.shortName})`,
          type: "subject",
          href: `/courses/${course.slug}/${uni.slug}/${s.termSlug}/${s.slug}`,
        });
      }
    }
  }

  for (const r of resources) {
    if (r.status === "approved" && r.title.toLowerCase().includes(q)) {
      suggestions.push({
        label: r.title,
        type: "resource",
        href: `/resources/${r.slug}`,
      });
    }
  }

  return suggestions.slice(0, 10);
}
