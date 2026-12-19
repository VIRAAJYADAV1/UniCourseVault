import { Mail, MessageSquare } from "lucide-react";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata = buildCanonicalMetadata({
  title: "Contact UniCourseVault",
  description: "Reach out to the UniCourseVault team for institutional partnerships, syllabus corrections, or support.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Contact Us", path: "/contact" }]} />
      <div className="uv-liquid-pill rounded-3xl p-6">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Contact Us</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Have feedback, university syllabus updates, or partnership inquiries? Reach us directly or send a message below.
        </p>

        <div className="mt-4 flex flex-wrap gap-3 text-xs">
          <a
            href="mailto:connect@nexuslnu.online"
            className="uv-liquid-pill inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-[#0A1B33] transition hover:-translate-y-0.5 dark:text-[#F0D57A]"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#1D63D8] dark:text-[#E7C866]" />
            <span>Let&apos;s Talk: connect@nexuslnu.online</span>
          </a>
          <a
            href="mailto:unicoursevault@zohomail.in"
            className="uv-liquid-pill inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-[#0A1B33] transition hover:-translate-y-0.5 dark:text-[#F0D57A]"
          >
            <Mail className="h-3.5 w-3.5 text-[#1D63D8] dark:text-[#E7C866]" />
            <span>Support Email: unicoursevault@zohomail.in</span>
          </a>
        </div>
      </div>

      <div className="uv-liquid-pill mt-6 rounded-3xl p-6">
        <ContactForm />
      </div>
    </div>
  );
}
