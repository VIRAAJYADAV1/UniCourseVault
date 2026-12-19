import type { Metadata } from "next";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export function buildCanonicalMetadata(params: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  type?: "website" | "article";
}): Metadata {
  const siteUrl = getSiteUrl();
  const canonical = `${siteUrl}${params.path.startsWith("/") ? params.path : `/${params.path}`}`;

  return {
    title: params.title,
    description: params.description,
    alternates: {
      canonical,
    },
    robots: params.noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: params.title,
      description: params.description,
      url: canonical,
      siteName: "UniCourseVault",
      locale: "en_IN",
      type: params.type ?? "website",
    },
    twitter: {
      card: "summary_large_image",
      title: params.title,
      description: params.description,
    },
  };
}

export function organizationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": `${siteUrl}/#organization`,
    name: "UniCourseVault",
    alternateName: ["UniCourseVault India", "UniCourse Vault"],
    description: "One Platform. Every Learning Resource. India-wide educational resource discovery network.",
    url: siteUrl,
    email: "unicoursevault@zohomail.in",
    logo: `${siteUrl}/images/unicoursevault-logo-v2.jpg`,
    sameAs: [
      "https://github.com/ayushkumarmall48-svg",
      "https://www.linkedin.com/in/ayush-mall-42b009428",
      "https://x.com/VIRAAJYADA04",
      "https://t.me/Unicoursevult_bot",
    ],
    areaServed: {
      "@type": "Country",
      name: "India",
    },
  };
}

export function websiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: "UniCourseVault",
    alternateName: ["UniCourseVault India", "UniCourse Vault"],
    url: siteUrl,
    inLanguage: "en-IN",
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

export function courseJsonLd(params: {
  name: string;
  description: string;
  path: string;
  providerName?: string;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: params.name,
    description: params.description,
    url: `${siteUrl}${params.path}`,
    provider: {
      "@type": "Organization",
      name: params.providerName ?? "UniCourseVault",
      sameAs: siteUrl,
    },
  };
}

export function learningResourceJsonLd(params: {
  title: string;
  description: string;
  path: string;
  authorName: string;
  license: string;
  datePublished: string;
  dateModified: string;
  language: string;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    headline: params.title,
    name: params.title,
    description: params.description,
    url: `${siteUrl}${params.path}`,
    author: {
      "@type": "Person",
      name: params.authorName,
    },
    license: params.license,
    inLanguage: params.language,
    datePublished: params.datePublished,
    dateModified: params.dateModified,
    isAccessibleForFree: true,
  };
}
