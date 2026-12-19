"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Droplets,
  LayoutGrid,
  Mail,
  Moon,
  Share2,
  Sparkles,
  Sun,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";

function GitHubGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

const FOOTER_NAV = [
  { href: "/categories", label: "Categories" },
  { href: "/courses", label: "Courses" },
  { href: "/universities", label: "Universities" },
  { href: "/oer", label: "Open OER" },
  { href: "/submit", label: "Contribute" },
];

export function LiquidGlassFooterClient() {
  const { theme, toggleTheme, showToast } = useApp();
  const router = useRouter();

  const footerRef = useRef<HTMLElement>(null);
  const poolsLayerRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);

  const [istTime, setIstTime] = useState<string>("IST");
  const [quickQuery, setQuickQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [showFloating, setShowFloating] = useState(false);
  const [footerMode, setFooterMode] = useState<"liquid" | "directory">("liquid");
  const [lensRect, setLensRect] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  // Live India (IST) Clock
  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(new Date());
        setIstTime(formatted.toUpperCase());
      } catch {
        setIstTime("IST");
      }
    };
    const id = requestAnimationFrame(updateClock);
    const interval = setInterval(updateClock, 30_000);
    return () => {
      cancelAnimationFrame(id);
      clearInterval(interval);
    };
  }, []);

  // Scroll-Linked Liquid Parallax & Floating Button Visibility (GPU-only, zero React re-render per scroll tick)
  useEffect(() => {
    let rafId = 0;

    const updateScrollMotion = () => {
      rafId = 0;
      setShowFloating(window.scrollY > 240);

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      const footer = footerRef.current;
      if (!footer) return;
      const rect = footer.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.top < vh && rect.bottom > 0) {
        const progress = Math.min(Math.max((vh - rect.top) / (vh + rect.height), 0), 1);
        const offsetPools = (progress - 0.5) * -36;
        const offsetWordmark = (progress - 0.5) * 18;
        if (poolsLayerRef.current) {
          poolsLayerRef.current.style.transform = `translate3d(0, ${offsetPools.toFixed(1)}px, 0)`;
        }
        if (wordmarkRef.current) {
          wordmarkRef.current.style.transform = `translate3d(0, ${offsetWordmark.toFixed(1)}px, 0)`;
        }
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateScrollMotion);
      }
    };

    updateScrollMotion();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const moveLensTo = (target: HTMLElement) => {
    const parent = navContainerRef.current;
    if (!parent) return;
    const pRect = parent.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    setLensRect({
      left: tRect.left - pRect.left,
      width: tRect.width,
      opacity: 1,
    });
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  const sharePlatform = async () => {
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast("Platform link copied", url, "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Share UniCourseVault", url, "info");
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <footer
        ref={footerRef}
        className="uv-dot-grid-footer relative overflow-hidden border-t border-[#0A1B33]/15 text-[#0A1B33] dark:border-[#D4AF37]/25 dark:text-slate-100"
      >
        {/* SVG Gooey Filter for Merging Liquid Pools */}
        <svg className="sr-only" aria-hidden="true">
          <defs>
            <filter id="uv-liquid-goo">
              <feGaussianBlur in="SourceGraphic" stdDeviation="16" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
        </svg>

        {/* Subtle Clear Water Reflection Layer (bubbles removed) */}

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          {/* Top Frosted Status Pills Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/contact"
              className="uv-liquid-pill group inline-flex items-center gap-3 rounded-full px-4 py-2 text-xs font-medium hover:-translate-y-0.5"
            >
              <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#1D63D8] to-[#D4AF37]" />
              <span className="text-slate-500 dark:text-slate-400">Let&apos;s talk</span>
              <span className="font-semibold text-[#0A1B33] dark:text-white">
                connect@nexuslnu.online
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#1D63D8] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-[#E7C866]" />
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <span className="uv-liquid-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium">
                <span className="text-slate-500 dark:text-slate-400">India</span>
                <span className="font-semibold text-[#0A1B33] dark:text-[#E7C866]">{istTime}</span>
              </span>
              <Link
                href="/categories"
                className="uv-liquid-pill hidden sm:inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#1D63D8] hover:-translate-y-0.5 dark:text-[#93C5FD]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
                18 Streams · Open OER
              </Link>
            </div>
          </div>

          {/* Editorial Split Row: Left Headline + Quick Search Pill | Right Sliding-Lens Glass Nav */}
          <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-3xl font-bold tracking-tight text-[#0A1B33] dark:text-white sm:text-4xl">
                Study resources that{" "}
                <span className="bg-gradient-to-r from-[#1D63D8] to-[#D4AF37] bg-clip-text text-transparent dark:from-[#60A5FA] dark:to-[#E7C866]">
                  flow with you.
                </span>
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Verified syllabi, university notes, previous year papers, and open educational
                resources across India.
              </p>

              {/* Quick Search Pill */}
              <form
                onSubmit={handleQuickSearch}
                className="uv-liquid-pill flex max-w-md items-center gap-2 rounded-full p-1.5 pl-4"
              >
                <input
                  type="search"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Quick search BCA, AKTU, VTU, PYQs..."
                  aria-label="Quick search in footer"
                  className="w-full bg-transparent text-xs font-medium text-[#0A1B33] placeholder:text-slate-500 focus:outline-none dark:text-white dark:placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  aria-label="Search UniCourseVault"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0A1B33] text-[#F0D57A] shadow transition hover:scale-105 hover:bg-[#1D63D8] hover:text-white dark:bg-[#D4AF37] dark:text-[#061121]"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 flex flex-col lg:items-end gap-3.5">
              {/* Sliding-Lens Glass Navigation Pill */}
              <div
                ref={navContainerRef}
                onMouseLeave={() => setLensRect((prev) => ({ ...prev, opacity: 0 }))}
                className="uv-liquid-pill relative inline-flex flex-wrap items-center gap-1 rounded-full p-1.5"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 bottom-1.5 rounded-full bg-white/80 shadow-sm transition-all duration-300 ease-out dark:bg-[#1D63D8]/45"
                  style={{
                    left: `${lensRect.left}px`,
                    width: `${lensRect.width}px`,
                    opacity: lensRect.opacity,
                  }}
                />
                {FOOTER_NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={(e) => moveLensTo(e.currentTarget)}
                    onFocus={(e) => moveLensTo(e.currentTarget)}
                    className="relative z-10 rounded-full px-3.5 py-2 text-xs font-semibold text-[#0A1B33] transition-colors hover:text-[#1D63D8] dark:text-slate-100 dark:hover:text-[#F0D57A]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              {/* Secondary Stream Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Link
                  href="/trending"
                  className="uv-liquid-pill rounded-full px-3.5 py-1.5 font-medium text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
                >
                  Trending
                </Link>
                <Link
                  href="/latest"
                  className="uv-liquid-pill rounded-full px-3.5 py-1.5 font-medium text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
                >
                  Latest Uploads
                </Link>
                <Link
                  href="/most-downloaded"
                  className="uv-liquid-pill rounded-full px-3.5 py-1.5 font-medium text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
                >
                  Most Downloaded
                </Link>
                <Link
                  href="/contributors"
                  className="uv-liquid-pill rounded-full px-3.5 py-1.5 font-medium text-slate-700 hover:-translate-y-0.5 dark:text-slate-200"
                >
                  Contributors
                </Link>
              </div>
            </div>
          </div>

          {/* Monumental Scroll-Parallax Liquid Glass Wordmark */}
          <div
            ref={wordmarkRef}
            className="my-6 flex items-center justify-center overflow-hidden py-2 text-center"
            aria-hidden="true"
          >
            <p className="uv-glass-wordmark text-[2.6rem] font-extrabold tracking-tight leading-none sm:text-[5rem] md:text-[6.8rem] lg:text-[8.2rem]">
              UniCourseVault
            </p>
          </div>

          {/* Expandable Full Directory Mode (when toggled via bottom pill) */}
          {footerMode === "directory" && (
            <div className="uv-liquid-pill mb-6 grid grid-cols-1 gap-6 rounded-3xl p-6 sm:grid-cols-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1D63D8] dark:text-[#E7C866]">
                  Discover
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs">
                  <li><Link href="/categories" className="uv-morph-link inline-block hover:text-[#1D63D8]">All Categories</Link></li>
                  <li><Link href="/courses" className="uv-morph-link inline-block hover:text-[#1D63D8]">Course Directory</Link></li>
                  <li><Link href="/universities" className="uv-morph-link inline-block hover:text-[#1D63D8]">University Registry</Link></li>
                  <li><Link href="/oer" className="uv-morph-link inline-block hover:text-[#1D63D8]">Open Educational Resources</Link></li>
                  <li><Link href="/search" className="uv-morph-link inline-block hover:text-[#1D63D8]">Advanced Search</Link></li>
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1D63D8] dark:text-[#E7C866]">
                  Community &amp; Streams
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs">
                  <li><Link href="/trending" className="uv-morph-link inline-block hover:text-[#1D63D8]">Trending Resources</Link></li>
                  <li><Link href="/latest" className="uv-morph-link inline-block hover:text-[#1D63D8]">Latest Uploads</Link></li>
                  <li><Link href="/most-downloaded" className="uv-morph-link inline-block hover:text-[#1D63D8]">Most Downloaded</Link></li>
                  <li><Link href="/contributors" className="uv-morph-link inline-block hover:text-[#1D63D8]">Contributors Directory</Link></li>
                  <li><Link href="/submit" className="uv-morph-link inline-block hover:text-[#1D63D8]">Contribute Resources</Link></li>
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1D63D8] dark:text-[#E7C866]">
                  Platform &amp; Policies
                </h3>
                <ul className="mt-2.5 grid grid-cols-2 gap-1.5 text-xs">
                  <li><Link href="/about" className="uv-morph-link inline-block hover:text-[#1D63D8]">About Us</Link></li>
                  <li><Link href="/help" className="uv-morph-link inline-block hover:text-[#1D63D8]">Help Center</Link></li>
                  <li><Link href="/contact" className="uv-morph-link inline-block hover:text-[#1D63D8]">Contact Us</Link></li>
                  <li><Link href="/report" className="uv-morph-link inline-block hover:text-[#1D63D8]">Report Resource</Link></li>
                  <li><Link href="/copyright-policy" className="uv-morph-link inline-block hover:text-[#1D63D8]">Copyright Policy</Link></li>
                  <li><Link href="/community-guidelines" className="uv-morph-link inline-block hover:text-[#1D63D8]">Guidelines</Link></li>
                  <li><Link href="/privacy-policy" className="uv-morph-link inline-block hover:text-[#1D63D8]">Privacy Policy</Link></li>
                  <li><Link href="/terms" className="uv-morph-link inline-block hover:text-[#1D63D8]">Terms</Link></li>
                </ul>
              </div>
            </div>
          )}

          {/* Bottom Frosted Dock Bar: Brand/Copyright + Gooey Social Bubbles + Fluid Theme Toggle */}
          <div className="uv-liquid-pill flex flex-col items-center justify-between gap-4 rounded-3xl px-5 py-3.5 sm:flex-row sm:rounded-full">
            <div className="flex items-center gap-3">
              <Link href="/" aria-label="UniCourseVault Home" className="shrink-0">
                <BrandLogo size="sm" showSubtext={false} />
              </Link>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                &copy; {new Date().getFullYear()} UniCourseVault, made in India
              </span>
            </div>

            {/* Melting / Morphing Social Bubbles */}
            <div className="flex items-center gap-2" aria-label="Social and community links">
              <a
                href="https://github.com/topics/open-educational-resources"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open Educational Repositories on GitHub"
                title="GitHub OER Topics"
                className="uv-morph-social inline-flex h-9 w-9 items-center justify-center"
              >
                <GitHubGlyph />
              </a>
              <a
                href="https://www.linkedin.com/in/ayush-mall-42b009428"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="UniCourseVault on LinkedIn"
                title="UniCourseVault on LinkedIn"
                className="uv-morph-social inline-flex h-9 w-9 items-center justify-center text-xs font-bold"
              >
                in
              </a>
              <a
                href="https://x.com/VIRAAJYADA04"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="UniCourseVault on X"
                title="UniCourseVault on X"
                className="uv-morph-social inline-flex h-9 w-9 items-center justify-center text-xs font-bold"
              >
                𝕏
              </a>
              <a
                href="mailto:unicoursevault@zohomail.in"
                aria-label="Email UniCourseVault at unicoursevault@zohomail.in"
                title="Email: unicoursevault@zohomail.in"
                className="uv-morph-social inline-flex h-9 w-9 items-center justify-center"
              >
                <Mail className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => void sharePlatform()}
                aria-label="Copy UniCourseVault URL"
                title="Copy URL"
                className="uv-morph-social inline-flex h-9 w-9 items-center justify-center"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
              </button>
            </div>

            {/* Fluid Dark / Light Theme Capsule */}
            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}
              className="group inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#0A1B33]/15 bg-white/75 p-1 shadow-inner transition-all duration-300 hover:scale-105 dark:border-[#D4AF37]/35 dark:bg-[#050D1B]/85"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-500 ${
                  theme === "dark"
                    ? "rotate-0 scale-105 bg-[#1D63D8] text-white shadow"
                    : "-rotate-45 scale-90 text-slate-500"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
              </span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full transition-all duration-500 ${
                  theme === "light"
                    ? "rotate-0 scale-105 bg-[#0A1B33] text-[#F0D57A] shadow"
                    : "rotate-45 scale-90 text-slate-400"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>

          {/* Bottom Mode Switcher & Legal Micro-Links */}
          <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400">
              <Link href="/privacy-policy" className="hover:underline">Privacy</Link>
              <span>·</span>
              <Link href="/terms" className="hover:underline">Terms</Link>
              <span>·</span>
              <Link href="/copyright-policy" className="hover:underline">Copyright</Link>
              <span>·</span>
              <Link href="/report" className="hover:underline">Report Resource</Link>
              <span>·</span>
              <Link href="/sitemap.xml" className="hover:underline">Sitemap</Link>
            </div>

            <div className="uv-liquid-pill inline-flex items-center rounded-full p-1 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFooterMode("directory")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                  footerMode === "directory"
                    ? "bg-[#0A1B33] text-[#F0D57A] dark:bg-[#1D63D8] dark:text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <LayoutGrid className="h-3 w-3" />
                Directory
              </button>
              <button
                type="button"
                onClick={() => setFooterMode("liquid")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                  footerMode === "liquid"
                    ? "bg-[#0A1B33] text-[#F0D57A] dark:bg-[#1D63D8] dark:text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Droplets className="h-3 w-3" />
                Liquid Glass
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Morphing Glass Buttons on Scroll */}
      <div
        className={`fixed bottom-5 right-5 z-40 flex items-center gap-2 transition-all duration-300 ${
          showFloating
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "translate-y-4 opacity-0 pointer-events-none"
        }`}
      >
        <Link
          href="/submit"
          className="uv-morph-btn hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#E7C866]" />
          Contribute
        </Link>
        <button
          type="button"
          onClick={(e) => toggleTheme(e)}
          aria-label="Floating theme toggle"
          title={theme === "dark" ? "Light Mode" : "Dark Mode"}
          className="uv-morph-btn group inline-flex h-11 w-11 cursor-pointer items-center justify-center text-[#F0D57A]"
        >
          <span className="transition-transform duration-500 group-hover:rotate-45">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </span>
        </button>
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          title="Back to top"
          className="uv-morph-btn inline-flex h-11 w-11 items-center justify-center text-[#F0D57A]"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
    </>
  );
}
