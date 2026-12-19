import { NextRequest } from "next/server";

/**
 * Verifies Origin / Referer on state-changing requests to mitigate CSRF.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin) {
    // Non-browser API clients or same-origin curl in test; if Sec-Fetch-Site is cross-site, reject.
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
      return false;
    }
    return true;
  }

  try {
    const originHost = new URL(origin).host;
    if (host && originHost === host) {
      return true;
    }
    const configuredSite = process.env.NEXT_PUBLIC_SITE_URL;
    if (configuredSite && new URL(configuredSite).host === originHost) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
