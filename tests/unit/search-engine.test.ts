import fs from "fs";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  fuzzyTokenMatchScore,
  getSearchSuggestions,
  levenshteinDistance,
  searchResources,
} from "@/lib/search/search-engine";
import { resetAndSeedLocalStore } from "@/lib/db/repository";

const tmpFile = path.join(os.tmpdir(), `eduvault-search-test-${Date.now()}.json`);

describe("Search Engine & Typo Tolerance", () => {
  beforeAll(async () => {
    process.env.EDUVAULT_DATA_FILE = tmpFile;
    await resetAndSeedLocalStore();
  });

  afterAll(() => {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    delete process.env.EDUVAULT_DATA_FILE;
  });

  it("computes Levenshtein distance and fuzzy token match scores", () => {
    expect(levenshteinDistance("computer", "compter")).toBe(1);
    expect(fuzzyTokenMatchScore("compter", "Computer Fundamentals")).toBeGreaterThan(0);
    expect(fuzzyTokenMatchScore("xyzunknown", "Computer Fundamentals")).toBe(0);
  });

  it("finds resources even with minor typos", async () => {
    const res = await searchResources({ q: "compter fundmentals" });
    expect(res.total).toBeGreaterThanOrEqual(1);
    expect(res.items[0]?.slug).toBe("computer-fundamentals-notes");
  });

  it("filters accurately by course, university, and OER flag", async () => {
    const bcaOnly = await searchResources({ courseId: "course-bca", universityId: "uni-aktu" });
    expect(bcaOnly.items.length).toBeGreaterThanOrEqual(1);
    expect(bcaOnly.items.every((i) => i.courseId === "course-bca")).toBe(true);

    const oerRes = await searchResources({ oerOnly: true });
    expect(oerRes.items.every((i) => i.isOpenEducationalResource)).toBe(true);
  });

  it("returns autocomplete suggestions across courses, universities, and subjects", async () => {
    const suggestions = await getSearchSuggestions("AKTU");
    expect(suggestions.some((s) => s.type === "university")).toBe(true);
  });
});
