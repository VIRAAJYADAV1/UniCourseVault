"use client";

import React, { useEffect, useRef } from "react";

/**
 * Clear, cursor-reactive liquid water pools over the dot-grid.
 * Moves smoothly with pointer movement via requestAnimationFrame (GPU-only).
 */
export function LiquidWaterCanvas() {
  const layerARef = useRef<HTMLDivElement>(null);
  const layerBRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      if (layerARef.current) {
        layerARef.current.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
      }
      if (layerBRef.current) {
        layerBRef.current.style.transform = `translate3d(${(-currentX * 0.65).toFixed(1)}px, ${(-currentY * 0.65).toFixed(1)}px, 0)`;
      }

      if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / (window.innerWidth || 1) - 0.5;
      const ny = e.clientY / (window.innerHeight || 1) - 0.5;
      targetX = nx * 42;
      targetY = ny * 32;
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="uv-cursor-water-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="18" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div
        className="absolute inset-0"
        style={{ filter: "url(#uv-cursor-water-goo)" }}
      >
        <div ref={layerARef} className="absolute inset-0 will-change-transform">
          <div className="uv-clear-water-pool absolute top-[12%] left-[10%] h-64 w-80 rounded-[48%_52%_58%_42%/44%_56%_44%_56%]" />
          <div className="uv-clear-water-pool absolute bottom-[10%] right-[14%] h-72 w-96 rounded-[55%_45%_40%_60%/52%_48%_52%_48%]" />
        </div>
        <div ref={layerBRef} className="absolute inset-0 will-change-transform">
          <div className="uv-clear-water-pool absolute top-[44%] right-[22%] h-56 w-72 rounded-[42%_58%_50%_50%/58%_42%_58%_42%]" />
          <div className="uv-clear-water-pool absolute bottom-[22%] left-[24%] h-48 w-64 rounded-[60%_40%_54%_46%/46%_54%_46%_54%]" />
        </div>
      </div>
    </div>
  );
}
