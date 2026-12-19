import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserFromRequest } from "@/lib/auth/server-auth";

export async function GET(request: NextRequest) {
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ user: null });
  }
  const { passwordHash: _omitted, ...safeUser } = user;
  void _omitted;
  return NextResponse.json({ user: safeUser });
}
