import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUserFromRequest } from "@/lib/auth/server-auth";
import { incrementResourceCounter, recordUserActivity } from "@/lib/db/repository";
import { verifySameOrigin } from "@/lib/security/csrf";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";

const activitySchema = z.object({
  type: z.enum(["view", "download"]),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const ip = getClientIdentifier(request.headers);
  const rl = checkRateLimit(`act:${ip}`, 60, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = activitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid activity type." }, { status: 400 });
  }

  const field = parsed.data.type === "download" ? "downloadCount" : "viewCount";
  const updated = await incrementResourceCounter(id, field);
  if (!updated) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  const user = await getCurrentUserFromRequest(request);
  if (user) {
    await recordUserActivity({
      userId: user.id,
      resourceId: id,
      activityType: parsed.data.type,
    });
  }

  return NextResponse.json({
    viewCount: updated.viewCount,
    downloadCount: updated.downloadCount,
  });
}
