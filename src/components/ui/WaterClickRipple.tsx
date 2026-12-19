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

    const isMobile = window.innerWidth < 768;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = window.innerWidth < 768 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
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

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        if (r.delayFrames > 0) {
          r.delayFrames -= 1;
          continue;
        }

        const progress = r.radius / r.maxRadius;
        // Fast, immediate outward splash wave
        const speed = Math.max(2.0, (1 - progress) * 8.4);
        r.radius += speed;
        const fade = Math.max(0, 1 - progress);
        const currentAlpha = r.alpha * fade * fade;

        if (progress >= 1 || currentAlpha <= 0.01) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        if (r.tint === "crest") {
          ctx.strokeStyle = `rgba(186, 230, 253, ${(currentAlpha * 0.95).toFixed(3)})`;
        } else if (r.tint === "gold") {
          ctx.strokeStyle = `rgba(231, 200, 102, ${(currentAlpha * 0.6).toFixed(3)})`;
        } else {
          ctx.strokeStyle = `rgba(56, 189, 248, ${currentAlpha.toFixed(3)})`;
        }
        ctx.lineWidth = r.lineWidth * (0.45 + 0.55 * fade);
        ctx.stroke();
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
          radius: 7,
          maxRadius: 112,
          alpha: 0.78,
          lineWidth: 2.3,
          delayFrames: 0,
          tint: "aqua",
        },
        {
          x,
          y,
          radius: 4,
          maxRadius: 88,
          alpha: 0.7,
          lineWidth: 1.6,
          delayFrames: 2,
          tint: "crest",
        },
        {
          x,
          y,
          radius: 2,
          maxRadius: 64,
          alpha: 0.58,
          lineWidth: 1.35,
          delayFrames: 5,
          tint: "gold",
        }
      );

      if (ripples.length > 24) {
        ripples.splice(0, ripples.length - 24);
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
