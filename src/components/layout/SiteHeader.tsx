"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { canAccessAdmin } from "@/lib/security/rbac";

interface Suggestion {
  label: string;
  type: string;
  href: string;
}

export function SiteHeader() {
  const { user, logout } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const navPillRef = useRef<HTMLElement>(null);
  const [navLens, setNavLens] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const moveNavLens = (el: HTMLElement) => {
    const parent = navPillRef.current;
    if (!parent) return;
    const pRect = parent.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    setNavLens({
      left: eRect.left - pRect.left,
      width: eRect.width,
      opacity: 1,
    });
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { suggestions: Suggestion[] };
          setSuggestions(data.suggestions ?? []);
        }
      } catch {
        // ignore aborted or failed suggestion requests
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      try {
        const prev = JSON.parse(localStorage.getItem("eduvault_recent_searches") || "[]") as string[];
        const next = [trimmed, ...prev.filter((x) => x !== trimmed)].slice(0, 6);
        localStorage.setItem("eduvault_recent_searches", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setShowDropdown(false);
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  };

  const navLinks = [
    { href: "/categories", label: "Categories" },
    { href: "/courses", label: "Courses" },
    { href: "/universities", label: "Universities" },
    { href: "/oer", label: "Open OER" },
    { href: "/trending", label: "Trending" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/55 backdrop-blur-xl shadow-[0_1px_16px_-4px_rgba(10,27,51,0.08)] dark:border-[#D4AF37]/20 dark:bg-[#061121]/55">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" aria-label="UniCourseVault Home">
            <BrandLogo size="md" showSubtext />
          </Link>

          <nav
            ref={navPillRef}
            aria-label="Primary navigation"
            onMouseLeave={() => setNavLens((prev) => ({ ...prev, opacity: 0 }))}
            className="uv-liquid-pill relative hidden lg:inline-flex items-center gap-0.5 rounded-full p-1"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 rounded-full bg-white/80 shadow-sm transition-all duration-300 ease-out dark:bg-[#1D63D8]/40"
              style={{
                left: `${navLens.left}px`,
                width: `${navLens.width}px`,
                opacity: navLens.opacity,
              }}
            />
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onMouseEnter={(e) => moveNavLens(e.currentTarget)}
                  onFocus={(e) => moveNavLens(e.currentTarget)}
                  className={`relative z-10 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                    isActive
                      ? "bg-[#0A1B33] text-[#F0D57A] shadow-sm dark:bg-[#1D63D8] dark:text-white"
                      : "text-slate-700 hover:text-[#1D63D8] dark:text-slate-200 dark:hover:text-[#F0D57A]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Global Instant Search */}
        <div ref={searchBoxRef} className="relative hidden md:block flex-1 max-w-md">
          <form onSubmit={handleSearchSubmit} role="search">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onFocus={() => setShowDropdown(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  if (val.trim().length < 2) setSuggestions([]);
                  setShowDropdown(true);
                }}
                placeholder="Search BCA, AKTU, Data Structures, PYQs..."
                aria-label="Search educational resources"
                className="uv-liquid-pill w-full rounded-full py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#1D63D8]/60 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-400"
              />
            </div>
          </form>

          {showDropdown && suggestions.length > 0 && (
            <div className="uv-liquid-pill absolute left-0 right-0 mt-1.5 overflow-hidden rounded-2xl shadow-xl">
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {suggestions.map((s) => (
                  <li key={`${s.type}-${s.href}-${s.label}`}>
                    <Link
                      href={s.href}
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center justify-between px-3.5 py-2.5 text-sm hover:bg-white/40 dark:hover:bg-white/10"
                    >
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {s.label}
                      </span>
                      <span className="ml-2 shrink-0 rounded-md bg-white/40 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-700 dark:bg-white/10 dark:text-slate-200">
                        {s.type}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/submit"
            className="uv-liquid-pill hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/60 px-3.5 py-1.5 text-xs font-semibold text-[#0A1B33] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37] hover:bg-[#0A1B33] hover:text-[#F0D57A] dark:text-[#F0D57A] dark:hover:bg-[#1D63D8] dark:hover:text-white"
          >
            <Upload className="h-3.5 w-3.5 text-[#1D63D8] dark:text-[#E7C866]" />
            <span>Contribute</span>
          </Link>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              {canAccessAdmin(user.role) && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {user.displayName.split(" ")[0]}
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Sign out"
                className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-red-600 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/login"
                className="uv-liquid-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:text-[#1D63D8] dark:text-slate-200 dark:hover:text-[#F0D57A]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-[#0A1B33] px-4 py-1.5 text-xs font-semibold text-[#F0D57A] ring-1 ring-[#D4AF37]/40 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1D63D8] hover:text-white"
              >
                Join Free
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="rounded-xl border border-slate-200 p-2 text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-[#0B1628]">
          <form onSubmit={handleSearchSubmit} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes, courses, universities..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </form>
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/submit"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
            >
              Submit a Resource
            </Link>
            <div className="mt-2 border-t border-slate-200 pt-3 flex flex-wrap gap-2 dark:border-slate-800">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold dark:bg-slate-800"
                  >
                    Dashboard
                  </Link>
                  {canAccessAdmin(user.role) && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      Admin Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      void logout();
                      setMobileMenuOpen(false);
                    }}
                    className="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Join Free
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
