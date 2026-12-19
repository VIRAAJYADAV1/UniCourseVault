"use client";

/**
 * Trending Linear/Vercel-style flowing Aurora Silk background beams.
 * Positioned at z-0 above body background and behind z-10 page content.
 */
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="uv-aurora-beam-1 absolute -top-1/4 -left-1/4 h-[75vh] w-[95vw] rotate-[-10deg] opacity-85 dark:opacity-75" />
      <div className="uv-aurora-beam-2 absolute top-1/4 -right-1/4 h-[70vh] w-[90vw] rotate-[12deg] opacity-75 dark:opacity-70" />
    </div>
  );
}
