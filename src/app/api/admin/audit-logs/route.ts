import { NextRequest, NextResponse } from "next/server";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { listCollection } from "@/lib/db/repository";
import { AuditLog } from "@/types/domain";

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "audit_logs:view");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const logs = await listCollection<AuditLog>(COLLECTIONS.AUDIT_LOGS);
  return NextResponse.json({
    logs: logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 200),
  });
}
