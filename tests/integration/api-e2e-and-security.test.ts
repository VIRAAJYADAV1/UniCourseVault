// @vitest-environment node
import fs from "fs";
import os from "os";
import path from "path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resetAndSeedLocalStore, getUserByEmail, upsertDoc, listCollection } from "@/lib/db/repository";
import { COLLECTIONS } from "@/lib/db/collections";
import { SESSION_COOKIE_NAME } from "@/lib/security/session";
import { AuditLog, ContributorProfile } from "@/types/domain";

// Route Handlers
import { POST as registerHandler } from "@/app/api/auth/register/route";
import { POST as loginHandler } from "@/app/api/auth/login/route";
import { POST as logoutHandler } from "@/app/api/auth/logout/route";
import { GET as searchHandler } from "@/app/api/search/route";
import { POST as activityHandler } from "@/app/api/resources/[id]/activity/route";
import { POST as bookmarkHandler, GET as getBookmarksHandler } from "@/app/api/bookmarks/route";
import { POST as submitHandler } from "@/app/api/submissions/route";
import { POST as uploadHandler } from "@/app/api/uploads/route";
import { GET as adminOverviewHandler } from "@/app/api/admin/overview/route";
import { POST as adminModerationHandler } from "@/app/api/admin/moderation/route";
import { PATCH as adminUsersHandler } from "@/app/api/admin/users/route";

const tmpDb = path.join(os.tmpdir(), `eduvault-e2e-test-${Date.now()}.json`);

const cookieJar: Record<string, string> = {};

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar[name] ? { name, value: cookieJar[name] } : undefined),
  }),
}));

function makeReq(
  url: string,
  options?: {
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
    cookieToken?: string;
  }
): NextRequest {
  if (options?.cookieToken !== undefined) {
    cookieJar[SESSION_COOKIE_NAME] = options.cookieToken;
  }
  const headers = new Headers(options?.headers ?? {});
  if (!headers.has("host")) headers.set("host", "localhost:3000");
  if (!headers.has("origin") && (options?.method ?? "GET") !== "GET") {
    headers.set("origin", "http://localhost:3000");
  }
  const init: {
    method: string;
    headers: Headers;
    body?: BodyInit;
  } = {
    method: options?.method ?? "GET",
    headers,
  };
  if (options?.body !== undefined) {
    if (options.body instanceof FormData) {
      init.body = options.body as unknown as BodyInit;
    } else {
      headers.set("content-type", "application/json");
      init.body = JSON.stringify(options.body);
    }
  }
  return new NextRequest(new URL(url, "http://localhost:3000"), init);
}

describe("UniCourseVault Integration, Security & E2E Flow", () => {
  let studentCookie = "";
  let adminCookie = "";
  let createdSubmissionId = "";

  beforeAll(async () => {
    process.env.EDUVAULT_DATA_FILE = tmpDb;
    await resetAndSeedLocalStore();
  });

  afterAll(() => {
    if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
    delete process.env.EDUVAULT_DATA_FILE;
  });

  it("blocks unauthenticated submissions and bookmarks (401)", async () => {
    delete cookieJar[SESSION_COOKIE_NAME];
    const subRes = await submitHandler(
      makeReq("/api/submissions", { method: "POST", body: {} })
    );
    expect(subRes.status).toBe(401);

    const bmRes = await getBookmarksHandler(makeReq("/api/bookmarks"));
    expect(bmRes.status).toBe(401);
  });

  it("rejects cross-origin CSRF mutation requests (403)", async () => {
    const res = await registerHandler(
      makeReq("/api/auth/register", {
        method: "POST",
        headers: { origin: "https://evil-attacker.example", host: "localhost:3000" },
        body: {
          displayName: "Attacker",
          email: "evil@example.com",
          password: "Password123",
        },
      })
    );
    expect(res.status).toBe(403);
  });

  it("registers a student and prevents client-supplied role escalation", async () => {
    const res = await registerHandler(
      makeReq("/api/auth/register", {
        method: "POST",
        body: {
          displayName: "Priya Verma",
          email: "priya@student.in",
          password: "Password123",
          role: "super_admin", // Attempted privilege escalation
        },
      })
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.user.role).toBe("student");
    const setCookie = res.cookies.get(SESSION_COOKIE_NAME)?.value ?? "";
    expect(setCookie.length).toBeGreaterThan(20);
    studentCookie = setCookie;
  });

  it("blocks student role from admin endpoints (403)", async () => {
    const overviewRes = await adminOverviewHandler(
      makeReq("/api/admin/overview", { cookieToken: studentCookie })
    );
    expect(overviewRes.status).toBe(403);

    const roleUpdateRes = await adminUsersHandler(
      makeReq("/api/admin/users", {
        method: "PATCH",
        cookieToken: studentCookie,
        body: { userId: "any", role: "super_admin" },
      })
    );
    expect(roleUpdateRes.status).toBe(403);
  });

  it("rejects disguised executable upload and accepts valid PDF upload", async () => {
    const badForm = new FormData();
    badForm.append(
      "file",
      new File([new Uint8Array([0x4d, 0x5a, 0x90, 0x00])], "payload.pdf", {
        type: "application/pdf",
      })
    );
    const badRes = await uploadHandler(
      makeReq("/api/uploads", {
        method: "POST",
        cookieToken: studentCookie,
        body: badForm,
      })
    );
    expect(badRes.status).toBe(400);

    const goodForm = new FormData();
    goodForm.append(
      "file",
      new File([Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF")], "unit2-notes.pdf", {
        type: "application/pdf",
      })
    );
    const goodRes = await uploadHandler(
      makeReq("/api/uploads", {
        method: "POST",
        cookieToken: studentCookie,
        body: goodForm,
      })
    );
    expect(goodRes.status).toBe(201);
    const goodData = await goodRes.json();
    expect(goodData.storagePath).toContain("submissions/");
  });

  it("completes student search, activity tracking, bookmarking, and pending submission", async () => {
    // Search
    const searchRes = await searchHandler(makeReq("/api/search?q=Computer+Fundamentals"));
    expect(searchRes.status).toBe(200);
    const searchData = await searchRes.json();
    expect(searchData.total).toBeGreaterThanOrEqual(1);
    const resourceId = searchData.items[0].id as string;

    // View tracking
    const actRes = await activityHandler(
      makeReq(`/api/resources/${resourceId}/activity`, {
        method: "POST",
        cookieToken: studentCookie,
        body: { type: "view" },
      }),
      { params: Promise.resolve({ id: resourceId }) }
    );
    expect(actRes.status).toBe(200);
    const actData = await actRes.json();
    expect(actData.viewCount).toBe(1);

    // Bookmark
    const bmRes = await bookmarkHandler(
      makeReq("/api/bookmarks", {
        method: "POST",
        cookieToken: studentCookie,
        body: { resourceId },
      })
    );
    expect(bmRes.status).toBe(201);
    expect((await bmRes.json()).bookmarked).toBe(true);

    // Submit resource with XSS attempt in title
    const subRes = await submitHandler(
      makeReq("/api/submissions", {
        method: "POST",
        cookieToken: studentCookie,
        body: {
          submissionKind: "resource",
          categoryId: "cat-computer-it",
          courseId: "course-bca",
          universityId: "uni-aktu",
          termNumber: 1,
          termSlug: "semester-1",
          subjectId: "subj-comp-fund",
          resourceType: "handwritten_notes",
          title: "<script>alert(1)</script>BCA Unit 2 Boolean Algebra Notes",
          description: "Clear handwritten notes covering De Morgan laws and universal gates.",
          sourceUrl: "https://example.edu/boolean-algebra-oer.pdf",
          ownershipOrPermissionConfirmed: true,
        },
      })
    );
    expect(subRes.status).toBe(201);
    const subData = await subRes.json();
    expect(subData.submission.status).toBe("pending");
    expect(subData.submission.title).not.toContain("<script>");
    createdSubmissionId = subData.submission.id;

    // Verify NOT published publicly before moderation approval
    const preSearch = await searchHandler(makeReq("/api/search?q=Boolean+Algebra+Notes"));
    const preData = await preSearch.json();
    expect(preData.total).toBe(0);
  });

  it("allows super_admin moderation approval, publishes resource, awards badge, and logs audit", async () => {
    // Register & promote an admin account via repository (mirrors scripts/bootstrap-admin.ts)
    await registerHandler(
      makeReq("/api/auth/register", {
        method: "POST",
        body: {
          displayName: "Chief Moderator",
          email: "admin@eduvault.in",
          password: "AdminPassword123",
        },
      })
    );
    const adminUser = await getUserByEmail("admin@eduvault.in");
    expect(adminUser).not.toBeNull();
    await upsertDoc(COLLECTIONS.USER_PROFILES, {
      ...adminUser!,
      role: "super_admin",
    });

    const loginRes = await loginHandler(
      makeReq("/api/auth/login", {
        method: "POST",
        body: { email: "admin@eduvault.in", password: "AdminPassword123" },
      })
    );
    expect(loginRes.status).toBe(200);
    adminCookie = loginRes.cookies.get(SESSION_COOKIE_NAME)?.value ?? "";

    // Approve pending submission
    const modRes = await adminModerationHandler(
      makeReq("/api/admin/moderation", {
        method: "POST",
        cookieToken: adminCookie,
        body: {
          submissionId: createdSubmissionId,
          action: "approve",
          moderatorNotes: "Verified OER license and syllabus alignment.",
          isOpenEducationalResource: true,
        },
      })
    );
    expect(modRes.status).toBe(200);
    const modData = await modRes.json();
    expect(modData.publishedResourceId).toBeTruthy();

    // Now searchable publicly
    const postSearch = await searchHandler(makeReq("/api/search?q=Boolean+Algebra+Notes"));
    const postData = await postSearch.json();
    expect(postData.total).toBe(1);

    // Contributor badge awarded strictly upon approval
    const student = await getUserByEmail("priya@student.in");
    const contribs = await listCollection<ContributorProfile>(COLLECTIONS.CONTRIBUTORS);
    const priyaContrib = contribs.find((c) => c.userId === student?.id);
    expect(priyaContrib?.approvedSubmissionsCount).toBe(1);
    expect(priyaContrib?.badges).toContain("Verified Contributor");

    // Audit log recorded
    const logs = await listCollection<AuditLog>(COLLECTIONS.AUDIT_LOGS);
    expect(logs.some((l) => l.action === "MODERATION_APPROVE")).toBe(true);

    // Logout clears cookie
    const outRes = await logoutHandler(
      makeReq("/api/auth/logout", { method: "POST", cookieToken: adminCookie })
    );
    expect(outRes.status).toBe(200);
    expect(outRes.cookies.get(SESSION_COOKIE_NAME)?.value).toBe("");
  });
});
