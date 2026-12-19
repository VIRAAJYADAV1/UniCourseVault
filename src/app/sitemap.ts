import type { MetadataRoute } from "next";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { getSiteUrl } from "@/lib/seo/schema";
import {
  Category,
  Course,
  Resource,
  Specialization,
  Subject,
  SyllabusVersion,
  Unit,
  University,
} from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticPaths = [
    "",
    "/categories",
    "/courses",
    "/universities",
    "/search",
    "/trending",
    "/latest",
    "/most-downloaded",
    "/oer",
    "/contributors",
    "/about",
    "/contact",
    "/help",
    "/privacy-policy",
    "/terms",
    "/copyright-policy",
    "/community-guidelines",
    "/report",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${siteUrl}${p}`,
    lastModified: now,
    changeFrequency: p === "" || p === "/latest" ? "daily" : "weekly",
    priority: p === "" ? 1.0 : 0.7,
  }));

  const [
    categories,
    courses,
    specializations,
    universities,
    syllabusVersions,
    subjects,
    units,
    resources,
  ] = await Promise.all([
    listCollection<Category>(COLLECTIONS.CATEGORIES),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<Specialization>(COLLECTIONS.SPECIALIZATIONS),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
    listCollection<SyllabusVersion>(COLLECTIONS.SYLLABUS_VERSIONS),
    listCollection<Subject>(COLLECTIONS.SUBJECTS),
    listCollection<Unit>(COLLECTIONS.UNITS),
    listCollection<Resource>(COLLECTIONS.RESOURCES),
  ]);

  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const uniMap = new Map(universities.map((u) => [u.id, u]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  for (const cat of categories.filter((c) => c.isActive)) {
    entries.push({
      url: `${siteUrl}/categories/${cat.slug}`,
      lastModified: new Date(cat.updatedAt),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  for (const course of courses.filter((c) => c.isActive)) {
    entries.push({
      url: `${siteUrl}/courses/${course.slug}`,
      lastModified: new Date(course.updatedAt),
      changeFrequency: "weekly",
      priority: 0.85,
    });
  }

  for (const uni of universities.filter((u) => u.verificationStatus === "verified")) {
    entries.push({
      url: `${siteUrl}/universities/${uni.slug}`,
      lastModified: new Date(uni.updatedAt),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Only index semester/subject pages that actually have verified syllabus/subjects (no thin empty pages)
  for (const syl of syllabusVersions) {
    const course = courseMap.get(syl.courseId);
    const uni = uniMap.get(syl.universityId);
    if (course && uni) {
      entries.push({
        url: `${siteUrl}/courses/${course.slug}/${uni.slug}/${syl.termSlug}`,
        lastModified: new Date(syl.updatedAt),
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  }

  for (const subj of subjects) {
    const course = courseMap.get(subj.courseId);
    const uni = uniMap.get(subj.universityId);
    if (course && uni) {
      entries.push({
        url: `${siteUrl}/courses/${course.slug}/${uni.slug}/${subj.termSlug}/${subj.slug}`,
        lastModified: new Date(subj.updatedAt),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  for (const spec of specializations.filter((s) => s.isActive)) {
    const course = courseMap.get(spec.courseId);
    if (course) {
      entries.push({
        url: `${siteUrl}/courses/${course.slug}/specializations/${spec.slug}`,
        lastModified: new Date(spec.updatedAt),
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  }

  for (const unit of units) {
    const subj = subjectMap.get(unit.subjectId);
    if (subj) {
      const course = courseMap.get(subj.courseId);
      const uni = uniMap.get(subj.universityId);
      if (course && uni) {
        entries.push({
          url: `${siteUrl}/courses/${course.slug}/${uni.slug}/${subj.termSlug}/${subj.slug}/${unit.slug}`,
          lastModified: new Date(unit.updatedAt),
          changeFrequency: "weekly",
          priority: 0.75,
        });
      }
    }
  }

  for (const res of resources.filter((r) => r.status === "approved")) {
    entries.push({
      url: `${siteUrl}/resources/${res.slug}`,
      lastModified: new Date(res.updatedAt),
      changeFrequency: "weekly",
      priority: 0.9,
    });
  }

  return entries;
}
