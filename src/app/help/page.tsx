import Link from "next/link";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata = buildCanonicalMetadata({
  title: "Help Center",
  description: "Frequently asked questions on searching, contributing resources, reporting copyright issues, and managing your UniCourseVault account.",
  path: "/help",
});

const FAQS = [
  {
    q: "How are study resources organized on UniCourseVault?",
    a: "Every resource follows the academic hierarchy: Category → Course → Specialization → University → Academic Year → Semester/Year → Subject → Unit → Topic → Resource, because Indian universities maintain distinct syllabi and term structures.",
  },
  {
    q: "Why does my submitted resource enter a moderation queue?",
    a: "To protect students from inaccurate syllabi, spam, and unauthorized copyrighted uploads, all community submissions are reviewed by moderators before public listing.",
  },
  {
    q: "What file formats and sizes are accepted?",
    a: "UniCourseVault accepts verified PDF, TXT, Markdown, DOCX, PPTX, PNG, and JPG/JPEG files up to 25 MB, or direct links to authorized open educational portals.",
  },
  {
    q: "How do I report a broken link or copyright concern?",
    a: "Use the Report Resource page linked on every resource card and in the footer. Copyright and spam reports are prioritized by moderators.",
  },
];

export default function HelpCenterPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Help Center", path: "/help" }]} />
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Help Center</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Answers to common questions about discovering, contributing, and moderating learning resources.
      </p>

      <div className="mt-7 space-y-4">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0E192B]"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{item.q}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.a}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl bg-slate-100 p-5 text-sm dark:bg-slate-900">
        Still need assistance?{" "}
        <Link href="/contact" className="font-semibold text-blue-600 hover:underline">
          Contact our support team
        </Link>{" "}
        or{" "}
        <Link href="/report" className="font-semibold text-blue-600 hover:underline">
          report a resource issue
        </Link>
        .
      </div>
    </div>
  );
}
