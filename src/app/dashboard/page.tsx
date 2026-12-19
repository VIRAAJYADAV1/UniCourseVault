import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserFromCookies } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { getBookmarksForUser, getById, listCollection } from "@/lib/db/repository";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { StudentDashboardClient } from "@/components/dashboard/StudentDashboardClient";
import {
  ContributorProfile,
  Course,
  Notification,
  Resource,
  Submission,
  University,
  UserActivity,
} from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Student Dashboard",
  description: "Manage bookmarks, submission status, recent views, and preferred courses.",
  path: "/dashboard",
  noIndex: true,
});

export default async function StudentDashboardPage() {
  const user = await getCurrentUserFromCookies();
  if (!user) {
    redirect("/login");
  }

  const [
    bookmarks,
    allResources,
    allSubmissions,
    allActivity,
    allNotifications,
    contributor,
    courses,
    universities,
  ] = await Promise.all([
    getBookmarksForUser(user.id),
    listCollection<Resource>(COLLECTIONS.RESOURCES),
    listCollection<Submission>(COLLECTIONS.SUBMISSIONS),
    listCollection<UserActivity>(COLLECTIONS.USER_ACTIVITY),
    listCollection<Notification>(COLLECTIONS.NOTIFICATIONS),
    getById<ContributorProfile>(COLLECTIONS.CONTRIBUTORS, user.id),
    listCollection<Course>(COLLECTIONS.COURSES),
    listCollection<University>(COLLECTIONS.UNIVERSITIES),
  ]);

  const resMap = new Map(allResources.map((r) => [r.id, r]));
  const bookmarkedResources = bookmarks
    .map((b) => resMap.get(b.resourceId))
    .filter((r): r is Resource => Boolean(r));

  const userActivity = allActivity
    .filter((a) => a.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const recentViews = userActivity
    .filter((a) => a.activityType === "view")
    .slice(0, 8)
    .map((a) => ({ ...a, resource: resMap.get(a.resourceId) }));

  const downloadHistory = userActivity
    .filter((a) => a.activityType === "download")
    .slice(0, 8)
    .map((a) => ({ ...a, resource: resMap.get(a.resourceId) }));

  const userSubmissions = allSubmissions
    .filter((s) => s.submittedByUserId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const userNotifications = allNotifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Student Dashboard", path: "/dashboard" }]} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Welcome, {user.displayName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Role: <strong className="capitalize">{user.role.replace("_", " ")}</strong> · Email:{" "}
            {user.email}{" "}
            {!user.emailVerified && (
              <Link href="/verify-email" className="ml-2 font-semibold text-amber-600 underline">
                Verify Email
              </Link>
            )}
          </p>
        </div>
        <Link
          href="/submit"
          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          + Submit Resource
        </Link>
      </div>

      <StudentDashboardClient
        bookmarkedResources={bookmarkedResources}
        recentViews={recentViews}
        downloadHistory={downloadHistory}
        submissions={userSubmissions}
        contributor={contributor}
        notifications={userNotifications}
        courses={courses.filter((c) => c.isActive)}
        universities={universities}
      />
    </div>
  );
}
