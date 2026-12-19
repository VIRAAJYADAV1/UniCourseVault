"use client";

/**
 * Lightweight, GPU-accelerated continuous ambient liquid bubble layer
 * rendered behind all UniCourseVault pages.
 */
export function LiquidBubblesBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="uv-pool-a uv-water-bubble absolute top-[14%] left-[6%] h-44 w-44 rounded-full opacity-45 sm:h-64 sm:w-64" />
      <div className="uv-pool-b uv-water-bubble absolute top-[38%] right-[8%] h-52 w-52 rounded-full opacity-40 sm:h-72 sm:w-72" />
      <div className="uv-pool-a uv-water-bubble absolute bottom-[18%] left-[28%] h-40 w-40 rounded-full opacity-35 sm:h-56 sm:w-56" />
    </div>
  );
}
