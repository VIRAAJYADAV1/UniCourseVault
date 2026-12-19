import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ConsentBanner } from "@/components/layout/ConsentBanner";
import { AuroraBackground } from "@/components/ui/AuroraBackground";
import { WaterClickRipple } from "@/components/ui/WaterClickRipple";
import { PageTransitionWrapper, ScrollProgressBar } from "@/components/ui/ScrollMotion";
import { getSiteUrl, organizationJsonLd, websiteJsonLd } from "@/lib/seo/schema";
import { getSystemSettings } from "@/lib/db/repository";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSystemSettings().catch(() => null);
  const verification =
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
    settings?.googleSiteVerificationCode ||
    undefined;

  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: "UniCourseVault — One Platform. Every Learning Resource.",
      template: "%s | UniCourseVault",
    },
    description:
      "UniCourseVault — India's open educational resource discovery network organizing verified study notes, syllabi, previous year papers, and OER across universities, courses, and semesters.",
    applicationName: "UniCourseVault",
    keywords: [
      "UniCourseVault",
      "Indian university study notes",
      "BCA notes AKTU IGNOU",
      "B.Tech VTU AKTU notes",
      "previous year question papers India",
      "official university syllabus",
      "MCA BCom MBA notes",
      "ITI Bharat Skills",
      "NPTEL SWAYAM eGyanKosh OER",
    ],
    authors: [{ name: "UniCourseVault" }],
    creator: "UniCourseVault",
    publisher: "UniCourseVault",
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    verification: verification ? { google: verification } : undefined,
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "UniCourseVault",
      title: "UniCourseVault — One Platform. Every Learning Resource.",
      description:
        "Discover verified notes, official syllabi, question banks, and open educational resources across Indian universities and technical institutes.",
      images: ["/images/unicoursevault-logo-v2.jpg"],
    },
    twitter: {
      card: "summary_large_image",
      title: "UniCourseVault — One Platform. Every Learning Resource.",
      description:
        "Verified study notes, university syllabi, PYQs, and open educational resources across India.",
      images: ["/images/unicoursevault-logo-v2.jpg"],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSystemSettings().catch(() => null);
  const gaId =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || settings?.gaMeasurementId || "";

  return (
    <html lang="en" className={`${inter.variable} dark`} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([organizationJsonLd(), websiteJsonLd()]),
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#050D1A] text-slate-100 font-sans antialiased selection:bg-[#1D63D8]/30 selection:text-blue-200">
        <AppProvider gaMeasurementId={gaId}>
          <AuroraBackground />
          <WaterClickRipple />
          <ScrollProgressBar />
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0A1B33] focus:px-4 focus:py-2 focus:text-white"
          >
            Skip to main content
          </a>
          <SiteHeader />
          <main id="main-content" className="relative z-10 flex-1">
            <PageTransitionWrapper>{children}</PageTransitionWrapper>
          </main>
          <SiteFooter />
          <ConsentBanner
            enabled={settings?.enableAnalyticsConsentBanner ?? true}
            gaMeasurementId={gaId}
          />
        </AppProvider>
      </body>
    </html>
  );
}
