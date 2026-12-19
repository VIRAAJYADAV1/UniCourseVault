"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { UserProfile } from "@/types/domain";

export type SafeUser = Omit<UserProfile, "passwordHash">;

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info";
}

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
  user: SafeUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  showToast: (title: string, description?: string, variant?: ToastMessage["variant"]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  gaMeasurementId,
}: {
  children: React.ReactNode;
  gaMeasurementId?: string;
}) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<SafeUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const saved = localStorage.getItem("eduvault_theme");
      const prefersDark =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      const initial = saved === "dark" || (!saved && prefersDark) ? "dark" : "light";
      setTheme(initial);
      document.documentElement.classList.toggle("dark", initial === "dark");
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const toggleTheme = useCallback(
    (event?: React.MouseEvent<HTMLElement>) => {
      const next = theme === "light" ? "dark" : "light";

      const applyTheme = () => {
        localStorage.setItem("eduvault_theme", next);
        document.documentElement.classList.toggle("dark", next === "dark");
        setTheme(next);
      };

      if (typeof window === "undefined" || typeof document === "undefined") {
        applyTheme();
        return;
      }

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => {
          ready: Promise<void>;
          finished: Promise<void>;
        };
      };

      if (reducedMotion || typeof docWithTransition.startViewTransition !== "function") {
        document.documentElement.classList.add("uv-theme-animating");
        applyTheme();
        window.setTimeout(() => {
          document.documentElement.classList.remove("uv-theme-animating");
        }, 620);
        return;
      }

      let x = window.innerWidth / 2;
      let y = window.innerHeight / 2;
      if (event) {
        if (event.clientX > 0 || event.clientY > 0) {
          x = event.clientX;
          y = event.clientY;
        } else if (event.currentTarget) {
          const rect = event.currentTarget.getBoundingClientRect();
          x = rect.left + rect.width / 2;
          y = rect.top + rect.height / 2;
        }
      }

      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = docWithTransition.startViewTransition(() => {
        flushSync(() => {
          applyTheme();
        });
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 650,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {
          // ignore cancelled view transition
        });
    },
    [theme]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: SafeUser | null };
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user: SafeUser | null }) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback(
    (title: string, description?: string, variant: ToastMessage["variant"] = "info") => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    showToast("Signed out", "You have been securely signed out of UniCourseVault.", "info");
  }, [showToast]);

  void gaMeasurementId;

  return (
    <AppContext.Provider
      value={{ theme, toggleTheme, user, authLoading, refreshUser, logout, showToast }}
    >
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto rounded-xl border px-4 py-3 shadow-lg backdrop-blur-sm transition-all ${
              toast.variant === "error"
                ? "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/95 dark:text-red-100"
                : toast.variant === "success"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/95 dark:text-emerald-100"
                  : "border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            }`}
          >
            <p className="text-sm font-semibold">{toast.title}</p>
            {toast.description && <p className="mt-0.5 text-xs opacity-90">{toast.description}</p>}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
