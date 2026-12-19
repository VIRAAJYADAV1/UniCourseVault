import Link from "next/link";
import { Search } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-[#0E192B]">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600">404</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
          Educational Resource Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          The page, course, or syllabus you requested does not exist or has been archived.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white"
          >
            <Search className="h-3.5 w-3.5" />
            Search UniCourseVault
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
