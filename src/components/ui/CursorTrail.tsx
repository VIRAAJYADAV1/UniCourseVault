"use client";

import { useEffect, useRef } from "react";

export function CursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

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

    let targetX = -400;
    let targetY = -400;
    let glowX = -400;
    let glowY = -400;
    let trailX = -400;
    let trailY = -400;
    let opacity = 0;
    let targetOpacity = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (targetOpacity === 0) {
        glowX = targetX;
        glowY = targetY;
        trailX = targetX;
        trailY = targetY;
      }
      targetOpacity = 1;
    };

    const onPointerLeave = () => {
      targetOpacity = 0;
    };

    let rafId = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Gentle, unhurried interpolation so the glow feels fluid, not fast
      glowX += (targetX - glowX) * 0.08;
      glowY += (targetY - glowY) * 0.08;
      trailX += (targetX - trailX) * 0.045;
      trailY += (targetY - trailY) * 0.045;
      opacity += (targetOpacity - opacity) * 0.08;

      if (opacity > 0.01) {
        // Outer soft Royal Blue aura that deepens the aurora where the cursor rests
        const blueGlow = ctx.createRadialGradient(
          trailX,
          trailY,
          0,
          trailX,
          trailY,
          220
        );
        blueGlow.addColorStop(0, `rgba(29, 99, 216, ${(0.22 * opacity).toFixed(3)})`);
        blueGlow.addColorStop(0.5, `rgba(14, 116, 214, ${(0.1 * opacity).toFixed(3)})`);
        blueGlow.addColorStop(1, "rgba(29, 99, 216, 0)");
        ctx.fillStyle = blueGlow;
        ctx.beginPath();
        ctx.arc(trailX, trailY, 220, 0, Math.PI * 2);
        ctx.fill();

        // Inner warm Metallic Gold highlight following the cursor
        const goldGlow = ctx.createRadialGradient(
          glowX,
          glowY,
          0,
          glowX,
          glowY,
          120
        );
        goldGlow.addColorStop(0, `rgba(212, 175, 55, ${(0.2 * opacity).toFixed(3)})`);
        goldGlow.addColorStop(0.55, `rgba(212, 175, 55, ${(0.07 * opacity).toFixed(3)})`);
        goldGlow.addColorStop(1, "rgba(212, 175, 55, 0)");
        ctx.fillStyle = goldGlow;
        ctx.beginPath();
        ctx.arc(glowX, glowY, 120, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-1"
    />
  );
}
