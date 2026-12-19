import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/schema";

const PRIVATE_PATHS = [
  "/admin",
  "/admin/",
  "/dashboard",
  "/dashboard/",
  "/submit",
  "/api/",
  "/login",
  "/register",
  "/forgot-password",
  "/verify-email",
];

const PUBLIC_AI_AND_SEARCH_ALLOW = ["/", "/llms.txt", "/llms-full.txt", "/sitemap.xml"];

const AI_AND_SEARCH_BOTS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "Google-Extended",
  "PerplexityBot",
  "ClaudeBot",
  "Anthropic-AI",
  "Applebot",
  "*",
];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: AI_AND_SEARCH_BOTS.map((userAgent) => ({
      userAgent,
      allow: PUBLIC_AI_AND_SEARCH_ALLOW,
      disallow: PRIVATE_PATHS,
    })),
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
