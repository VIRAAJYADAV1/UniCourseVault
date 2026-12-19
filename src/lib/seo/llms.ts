import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { getEnrichedApprovedResources } from "@/lib/search/search-engine";
import { getSiteUrl } from "@/lib/seo/schema";
import { Category, Course, University } from "@/types/domain";

export async function buildLlmsTxt(full: boolean): Promise<string> {
  const siteUrl = getSiteUrl();
  const [categories, courses, universities, resources] = await Promise.all([
    listCollection<Category>(COLLECTIONS.CATEGORIES),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    getEnrichedApprovedResources(),
  ]);

  const activeCategories = categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const activeCourses = courses.filter((c) => c.isActive);
  const verifiedUniversities = universities.filter((u) => u.verificationStatus === "verified");

  const lines: string[] = [
    "# UniCourseVault",
    "",
    "> One Platform. Every Learning Resource. India-wide verified educational resource discovery network organizing study notes, official university syllabi, previous year question papers (PYQs), lab manuals, and Open Educational Resources (OER).",
    "",
    `Canonical Website: ${siteUrl}`,
    `Search Endpoint: ${siteUrl}/search?q={query}`,
    `Sitemap: ${siteUrl}/sitemap.xml`,
    `Full AI Index: ${siteUrl}/llms-full.txt`,
    "",
    "## Key Discovery Directories",
    `- [All 18 Academic Categories](${siteUrl}/categories)`,
    `- [Course & Degree Directory](${siteUrl}/courses)`,
    `- [Indian Universities & Institutes](${siteUrl}/universities)`,
    `- [Open Educational Resources (OER)](${siteUrl}/oer)`,
    `- [Trending Resources](${siteUrl}/trending)`,
    `- [Latest Uploads](${siteUrl}/latest)`,
    "",
    `## Academic Categories (${activeCategories.length})`,
    ...activeCategories.map(
      (cat) => `- [${cat.name}](${siteUrl}/categories/${cat.slug}): ${cat.description}`
    ),
    "",
    `## Active Courses (${activeCourses.length})`,
    ...activeCourses.map(
      (c) =>
        `- [${c.shortName} — ${c.name}](${siteUrl}/courses/${c.slug}): ${c.qualificationLevel} (${c.totalTerms} ${c.academicStructure}s)`
    ),
    "",
    `## Verified Indian Universities (${verifiedUniversities.length})`,
    ...verifiedUniversities.map(
      (u) =>
        `- [${u.shortName} — ${u.officialName}](${siteUrl}/universities/${u.slug}): ${u.state} · ${u.recognitionInfo}`
    ),
    "",
    `## Verified Learning Resources & Documents (${resources.length})`,
  ];

  const listed = full ? resources : resources.slice(0, 45);
  for (const r of listed) {
    const details = `${r.courseShortName} | ${r.universityShortName} | Sem/Year ${r.termNumber} | ${r.subjectName} | ${r.license}`;
    lines.push(
      `- [${r.title}](${siteUrl}/resources/${r.slug}) (${details})${
        full ? ` — ${r.description} | Source: ${r.sourceUrl}` : ""
      }`
    );
  }

  return `${lines.join("\n")}\n`;
}
