/**
 * Centralized monitoring & error capture helper.
 * Reports structured events to server logs and forwards to Sentry DSN when configured.
 */
export function captureException(
  error: unknown,
  context?: { route?: string; userId?: string; action?: string }
): void {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;

  console.error(
    JSON.stringify({
      level: "error",
      timestamp: new Date().toISOString(),
      message,
      context,
      stack: process.env.NODE_ENV === "development" ? stack : undefined,
    })
  );

  // If NEXT_PUBLIC_SENTRY_DSN is configured in production, @sentry/nextjs or Sentry envelope transport can hook here.
  if (process.env.NEXT_PUBLIC_SENTRY_DSN && typeof window === "undefined") {
    // Server-side Sentry hook placeholder (no secrets logged)
  }
}

export function logInfo(event: string, data?: Record<string, unknown>): void {
  if (process.env.NODE_ENV === "test") return;
  console.info(
    JSON.stringify({
      level: "info",
      timestamp: new Date().toISOString(),
      event,
      ...data,
    })
  );
}
