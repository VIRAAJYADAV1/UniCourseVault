"use client";

import { useEffect, useRef } from "react";

interface RippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  lineWidth: number;
  delayFrames: number;
  tint: "aqua" | "crest" | "gold";
}

export function WaterClickRipple() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ripples: RippleRing[] = [];
    let rafId = 0;
    let running = false;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains("dark");

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        if (r.delayFrames > 0) {
          r.delayFrames -= 1;
          continue;
        }

        const progress = r.radius / r.maxRadius;
        const speed = Math.max(0.85, (1 - progress) * 4.4);
        r.radius += speed;
        const fade = Math.max(0, 1 - progress);
        const currentAlpha = r.alpha * fade * fade;

        if (progress >= 1 || currentAlpha <= 0.008) {
          ripples.splice(i, 1);
          continue;
        }

        // Outer soft water wave glow
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        if (r.tint === "crest") {
          ctx.strokeStyle = isDark
            ? `rgba(186, 230, 253, ${(currentAlpha * 0.95).toFixed(3)})`
            : `rgba(255, 255, 255, ${(currentAlpha * 0.95).toFixed(3)})`;
        } else if (r.tint === "gold") {
          ctx.strokeStyle = isDark
            ? `rgba(231, 200, 102, ${(currentAlpha * 0.55).toFixed(3)})`
            : `rgba(29, 99, 216, ${(currentAlpha * 0.72).toFixed(3)})`;
        } else {
          ctx.strokeStyle = isDark
            ? `rgba(56, 189, 248, ${currentAlpha.toFixed(3)})`
            : `rgba(2, 132, 199, ${(currentAlpha * 0.88).toFixed(3)})`;
        }
        ctx.lineWidth = r.lineWidth * (0.45 + 0.55 * fade);
        ctx.stroke();

        // Subtle inner water refraction halo on the leading ring
        if (r.tint === "aqua" && r.radius > 8) {
          const halo = ctx.createRadialGradient(
            r.x,
            r.y,
            Math.max(0, r.radius - 14),
            r.x,
            r.y,
            r.radius + 4
          );
          halo.addColorStop(0, "rgba(56, 189, 248, 0)");
          halo.addColorStop(
            0.7,
            isDark
              ? `rgba(56, 189, 248, ${(currentAlpha * 0.16).toFixed(3)})`
              : `rgba(14, 165, 233, ${(currentAlpha * 0.15).toFixed(3)})`
          );
          halo.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius + 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (ripples.length > 0) {
        rafId = window.requestAnimationFrame(render);
      } else {
        running = false;
        ctx.clearRect(0, 0, width, height);
      }
    };

    const spawnRipple = (x: number, y: number) => {
      ripples.push(
        {
          x,
          y,
          radius: 4,
          maxRadius: 118,
          alpha: 0.72,
          lineWidth: 2.4,
          delayFrames: 0,
          tint: "aqua",
        },
        {
          x,
          y,
          radius: 3,
          maxRadius: 96,
          alpha: 0.65,
          lineWidth: 1.6,
          delayFrames: 4,
          tint: "crest",
        },
        {
          x,
          y,
          radius: 2,
          maxRadius: 72,
          alpha: 0.55,
          lineWidth: 1.35,
          delayFrames: 9,
          tint: "gold",
        }
      );

      if (ripples.length > 36) {
        ripples.splice(0, ripples.length - 36);
      }

      if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(render);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      spawnRipple(e.clientX, e.clientY);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
}
