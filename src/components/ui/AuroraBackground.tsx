"use client";

import { useEffect, useRef } from "react";

interface WaveLayer {
  baseYRatio: number;
  amplitude: number;
  wavelength: number;
  speed: number;
  phase: number;
  lightColor: [number, number, number, number];
  darkColor: [number, number, number, number];
  crestAlphaLight: number;
  crestAlphaDark: number;
}

const WAVE_LAYERS: WaveLayer[] = [
  {
    baseYRatio: 0.16,
    amplitude: 22,
    wavelength: 0.0042,
    speed: 0.65,
    phase: 0.2,
    lightColor: [186, 230, 253, 0.18],
    darkColor: [14, 116, 214, 0.14],
    crestAlphaLight: 0.42,
    crestAlphaDark: 0.18,
  },
  {
    baseYRatio: 0.34,
    amplitude: 26,
    wavelength: 0.0036,
    speed: -0.52,
    phase: 1.7,
    lightColor: [125, 211, 252, 0.16],
    darkColor: [29, 99, 216, 0.16],
    crestAlphaLight: 0.46,
    crestAlphaDark: 0.22,
  },
  {
    baseYRatio: 0.54,
    amplitude: 30,
    wavelength: 0.0032,
    speed: 0.72,
    phase: 3.1,
    lightColor: [56, 189, 248, 0.15],
    darkColor: [14, 165, 233, 0.14],
    crestAlphaLight: 0.48,
    crestAlphaDark: 0.24,
  },
  {
    baseYRatio: 0.74,
    amplitude: 28,
    wavelength: 0.0045,
    speed: -0.62,
    phase: 4.5,
    lightColor: [29, 99, 216, 0.12],
    darkColor: [16, 56, 128, 0.22],
    crestAlphaLight: 0.44,
    crestAlphaDark: 0.22,
  },
  {
    baseYRatio: 0.9,
    amplitude: 20,
    wavelength: 0.0052,
    speed: 0.85,
    phase: 5.8,
    lightColor: [212, 175, 55, 0.09],
    darkColor: [212, 175, 55, 0.09],
    crestAlphaLight: 0.36,
    crestAlphaDark: 0.2,
  },
];

/**
 * Full-viewport flowing clear-water surface spanning top to bottom behind transparent glass UI.
 */
export function AuroraBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const scale = 0.65;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * scale));
      canvas.height = Math.max(1, Math.floor(height * scale));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    resize();

    let startTime = performance.now();
    let rafId = 0;

    const drawFrame = (now: number) => {
      const t = reducedMotion ? 0 : (now - startTime) * 0.001;
      const isDark = document.documentElement.classList.contains("dark");

      ctx.clearRect(0, 0, width, height);

      // Base translucent water depth gradient (top-to-bottom continuity)
      const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (isDark) {
        baseGrad.addColorStop(0, "rgba(14, 116, 214, 0.10)");
        baseGrad.addColorStop(0.5, "rgba(14, 165, 233, 0.08)");
        baseGrad.addColorStop(1, "rgba(29, 99, 216, 0.16)");
      } else {
        baseGrad.addColorStop(0, "rgba(186, 230, 253, 0.24)");
        baseGrad.addColorStop(0.5, "rgba(125, 211, 252, 0.16)");
        baseGrad.addColorStop(1, "rgba(56, 189, 248, 0.24)");
      }
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, width, height);

      const stepX = Math.max(18, Math.floor(width / 46));

      // Draw continuous full-width flowing water sheets from top to bottom
      for (const layer of WAVE_LAYERS) {
        const baseY = height * layer.baseYRatio;
        const color = isDark ? layer.darkColor : layer.lightColor;

        ctx.beginPath();
        for (let x = 0; x <= width + stepX; x += stepX) {
          const y =
            baseY +
            Math.sin(x * layer.wavelength + t * layer.speed + layer.phase) * layer.amplitude +
            Math.cos(x * layer.wavelength * 0.55 - t * layer.speed * 0.75) *
              (layer.amplitude * 0.45);
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        // Subtle luminous water crest ribbon
        ctx.strokeStyle = isDark
          ? `rgba(147, 197, 253, ${layer.crestAlphaDark})`
          : `rgba(255, 255, 255, ${layer.crestAlphaLight})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Soft translucent water body extending downward
        ctx.lineTo(width + stepX, height + 20);
        ctx.lineTo(0, height + 20);
        ctx.closePath();

        const fillGrad = ctx.createLinearGradient(0, baseY - layer.amplitude, 0, height);
        fillGrad.addColorStop(
          0,
          `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${color[3]})`
        );
        fillGrad.addColorStop(
          0.55,
          `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${(color[3] * 0.45).toFixed(3)})`
        );
        fillGrad.addColorStop(1, "rgba(29, 99, 216, 0)");
        ctx.fillStyle = fillGrad;
        ctx.fill();
      }

      // Gently rising shimmering water current strands (bottom -> top)
      for (let i = 0; i < 6; i++) {
        const progress = ((t * 0.055 + i / 6) % 1);
        const strandY = height * (1.05 - progress * 1.12);
        const strandAlpha = Math.sin(progress * Math.PI) * (isDark ? 0.14 : 0.28);

        ctx.beginPath();
        for (let x = 0; x <= width + stepX; x += stepX) {
          const y =
            strandY +
            Math.sin(x * 0.005 + t * 0.9 + i * 1.4) * 14 +
            Math.cos(x * 0.0025 - t * 0.6 + i) * 8;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isDark
          ? i % 2 === 0
            ? `rgba(125, 211, 252, ${strandAlpha.toFixed(3)})`
            : `rgba(231, 200, 102, ${(strandAlpha * 0.7).toFixed(3)})`
          : i % 2 === 0
            ? `rgba(255, 255, 255, ${strandAlpha.toFixed(3)})`
            : `rgba(14, 165, 233, ${(strandAlpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    window.addEventListener("resize", resize);
    startTime = performance.now();
    drawFrame(startTime);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
