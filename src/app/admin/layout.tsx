import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { getCurrentUserFromCookies } from "@/lib/auth/server-auth";
import { canAccessAdmin, getRoleLabel } from "@/lib/security/rbac";
import { buildCanonicalMetadata } from "@/lib/seo/schema";

export const metadata = buildCanonicalMetadata({
  title: "Admin Dashboard",
  description: "Protected UniCourseVault administration and moderation console.",
  path: "/admin",
  noIndex: true,
});

const ADMIN_NAV_GROUPS = [
  {
    title: "Overview & Operations",
    links: [
      { href: "/admin", label: "Dashboard Overview" },
      { href: "/admin/moderation", label: "Moderation Queue" },
      { href: "/admin/submissions", label: "Community Submissions" },
      { href: "/admin/resources", label: "Resource Management" },
    ],
  },
  {
    title: "Academic Taxonomy",
    links: [
      { href: "/admin/categories", label: "Category Management" },
      { href: "/admin/courses", label: "Course Management" },
      { href: "/admin/specializations", label: "Specialization Management" },
      { href: "/admin/universities", label: "University Management" },
      { href: "/admin/institutions", label: "Institution Management" },
      { href: "/admin/academic-sessions", label: "Academic Sessions" },
      { href: "/admin/syllabus", label: "Syllabus Management" },
      { href: "/admin/subjects", label: "Subject Management" },
      { href: "/admin/units", label: "Unit Management" },
      { href: "/admin/topics", label: "Topic Management" },
    ],
  },
  {
    title: "Discovery & Trust",
    links: [
      { href: "/admin/sources", label: "Source Registry" },
      { href: "/admin/github-discovery", label: "GitHub Discovery" },
      { href: "/admin/reports/copyright", label: "Copyright Reports" },
      { href: "/admin/reports/spam", label: "Spam Reports" },
      { href: "/admin/users", label: "User Management" },
      { href: "/admin/contributors", label: "Contributor Management" },
    ],
  },
  {
    title: "Platform Governance",
    links: [
      { href: "/admin/seo", label: "SEO Management" },
      { href: "/admin/analytics", label: "Analytics" },
      { href: "/admin/audit-logs", label: "Audit Logs" },
      { href: "/admin/settings", label: "System Settings" },
    ],
  },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUserFromCookies();
  if (!user) {
    redirect("/login");
  }

  if (!canAccessAdmin(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-red-200 bg-white p-8 dark:border-red-900 dark:bg-[#0E192B]">
          <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
            403 — Admin Authorization Required
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your account role ({getRoleLabel(user.role)}) does not have permission to access the
            UniCourseVault administration console.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white"
          >
            Return to Student Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0B1F3A] px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <div>
            <p className="text-sm font-bold">UniCourseVault Admin &amp; Moderation Console</p>
            <p className="text-[11px] text-slate-300">
              Signed in as {user.displayName} ({getRoleLabel(user.role)}) · All actions are audit-logged
            </p>
          </div>
        </div>
        <Link href="/dashboard" className="text-xs font-semibold text-emerald-300 hover:underline">
          Student View →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 h-fit dark:border-slate-800 dark:bg-[#0E192B]">
          <nav aria-label="Admin modules" className="space-y-5">
            {ADMIN_NAV_GROUPS.map((group) => (
              <div key={group.title}>
                <h2 className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {group.title}
                </h2>
                <ul className="mt-1.5 space-y-0.5">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <div className="lg:col-span-3 min-w-0">{children}</div>
      </div>
    </div>
  );
}
