import Link from "next/link";
import { Building2, CheckCircle2, ExternalLink } from "lucide-react";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { buildCanonicalMetadata } from "@/lib/seo/schema";
import { formatInstitutionType } from "@/lib/utils";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ScrollReveal } from "@/components/ui/ScrollMotion";
import { University } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "Indian Universities & Institutions Registry",
  description:
    "Browse verified Central, State, Open, IIT, NIT, and Technical universities across India with official recognition, accreditation, and syllabus references.",
  path: "/universities",
});

export default async function UniversitiesDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; type?: string }>;
}) {
  const sp = await searchParams;
  const universities = await listCollection<University>(COLLECTIONS.UNIVERSITIES);
  const states = Array.from(new Set(universities.map((u) => u.state))).sort();

  const filtered = universities
    .filter((u) => !sp.state || u.state === sp.state)
    .filter((u) => !sp.type || u.institutionType === sp.type);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ name: "Universities", path: "/universities" }]} />

      <div className="uv-liquid-pill rounded-3xl p-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          University &amp; Institution Registry
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Factual institutional records separating statutory recognition, accreditation, and approvals.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/universities"
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
              !sp.state
                ? "bg-[#0A1B33] text-[#F0D57A] ring-1 ring-[#D4AF37]/50 dark:bg-[#1D63D8] dark:text-white"
                : "uv-liquid-pill text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
            }`}
          >
            All States
          </Link>
          {states.map((st) => (
            <Link
              key={st}
              href={`/universities?state=${encodeURIComponent(st)}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                sp.state === st
                  ? "bg-[#0A1B33] text-[#F0D57A] ring-1 ring-[#D4AF37]/50 dark:bg-[#1D63D8] dark:text-white"
                  : "uv-liquid-pill text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
              }`}
            >
              {st}
            </Link>
          ))}
        </div>
      </div>

      <ScrollReveal className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((uni) => (
          <div
            key={uni.id}
            className="uv-liquid-pill uv-card-hover flex flex-col justify-between rounded-2xl p-5 hover:border-[#1D63D8]/50 dark:hover:border-[#D4AF37]/50"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1B33]/10 px-2.5 py-1 text-xs font-bold text-[#0B1F3A] dark:bg-[#1D63D8]/25 dark:text-blue-200">
                  <Building2 className="h-3.5 w-3.5" />
                  {uni.shortName}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {uni.verificationStatus === "verified" ? "Verified Record" : "Pending Verification"}
                </span>
              </div>

              <Link href={`/universities/${uni.slug}`} className="mt-3 block">
                <h2 className="text-lg font-bold text-slate-900 hover:text-blue-600 dark:text-white">
                  {uni.officialName}
                </h2>
              </Link>
              <p className="mt-1 text-xs text-slate-500">
                {formatInstitutionType(uni.institutionType)} · {uni.district}, {uni.state}
              </p>

              <dl className="mt-4 space-y-1.5 text-xs">
                <div>
                  <dt className="inline font-semibold text-slate-700 dark:text-slate-300">Recognition: </dt>
                  <dd className="inline text-slate-600 dark:text-slate-400">{uni.recognitionInfo}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-slate-700 dark:text-slate-300">Accreditation: </dt>
                  <dd className="inline text-slate-600 dark:text-slate-400">{uni.accreditationInfo}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-slate-700 dark:text-slate-300">Approval: </dt>
                  <dd className="inline text-slate-600 dark:text-slate-400">{uni.approvalInfo}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/40 pt-3 text-xs dark:border-white/10">
              <Link
                href={`/universities/${uni.slug}`}
                className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                Explore Programmes &amp; Syllabi →
              </Link>
              <a
                href={uni.officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Official Site <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        ))}
      </ScrollReveal>
    </div>
  );
}
