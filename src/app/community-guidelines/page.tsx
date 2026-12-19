import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata = buildCanonicalMetadata({
  title: "Community Guidelines",
  description: "Academic integrity, respectful collaboration, and contribution standards on UniCourseVault.",
  path: "/community-guidelines",
});

export default function CommunityGuidelinesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Community Guidelines", path: "/community-guidelines" }]} />
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Community Guidelines</h1>
      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0E192B] dark:text-slate-300">
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Accurate Tagging:</strong> Always match submissions to the exact University, Course, Semester, and Subject.</li>
          <li><strong>Legible Quality:</strong> Ensure PDFs and handwritten notes are clearly legible and complete.</li>
          <li><strong>Respect Copyright:</strong> Only upload your own notes, open-licensed works, or links to official public portals.</li>
          <li><strong>Zero Spam or Malicious Links:</strong> Promotional links, URL shorteners, and misleading titles result in account suspension.</li>
          <li><strong>Constructive Reviews:</strong> Rate resources honestly to help fellow students find reliable study material.</li>
        </ul>
      </div>
    </div>
  );
}
