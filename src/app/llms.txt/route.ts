import { NextResponse } from "next/server";
import { buildLlmsTxt } from "@/lib/seo/llms";

export const dynamic = "force-dynamic";

export async function GET() {
  const body = await buildLlmsTxt(false);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600",
    },
  });
}
