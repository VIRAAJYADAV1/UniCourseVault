import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiPermission } from "@/lib/auth/server-auth";
import { COLLECTIONS } from "@/lib/db/collections";
import { createAuditLog, deleteDoc, getById, listCollection, upsertDoc } from "@/lib/db/repository";
import { getAdminAuth, shouldUseFirestoreDriver } from "@/lib/firebase/admin";
import { verifySameOrigin } from "@/lib/security/csrf";
import { ContributorProfile, UserProfile } from "@/types/domain";

const updateUserSchema = z.object({
  userId: z.string().trim().min(1),
  role: z
    .enum(["super_admin", "admin", "moderator", "university_manager", "contributor", "student"])
    .optional(),
  isDisabled: z.boolean().optional(),
  isVerifiedEducator: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission(request, "contributors:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [users, contributors] = await Promise.all([
    listCollection<UserProfile>(COLLECTIONS.USER_PROFILES),
    listCollection<ContributorProfile>(COLLECTIONS.CONTRIBUTORS),
  ]);

  const sanitizedUsers = users.map(({ passwordHash: _omit, ...u }) => {
    void _omit;
    return u;
  });

  return NextResponse.json({ users: sanitizedUsers, contributors });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user update payload." }, { status: 400 });
  }

  // Changing roles or disabling users requires strict users:manage permission (super_admin)
  const requiredPerm =
    parsed.data.role !== undefined || parsed.data.isDisabled !== undefined
      ? "users:manage"
      : "contributors:manage";

  const auth = await requireApiPermission(request, requiredPerm);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const now = new Date().toISOString();
  const targetUser = await getById<UserProfile>(COLLECTIONS.USER_PROFILES, parsed.data.userId);
  if (targetUser && (parsed.data.role !== undefined || parsed.data.isDisabled !== undefined)) {
    const updatedUser: UserProfile = {
      ...targetUser,
      role: parsed.data.role ?? targetUser.role,
      isDisabled: parsed.data.isDisabled ?? targetUser.isDisabled,
      updatedAt: now,
    };
    await upsertDoc(COLLECTIONS.USER_PROFILES, updatedUser);

    if (shouldUseFirestoreDriver()) {
      const fbAuth = await getAdminAuth();
      if (fbAuth) {
        await fbAuth.setCustomUserClaims(updatedUser.id, { role: updatedUser.role });
        await fbAuth.updateUser(updatedUser.id, { disabled: updatedUser.isDisabled });
      }
    }

    await createAuditLog({
      actorUserId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "UPDATE_USER_ROLE_OR_STATUS",
      targetCollection: COLLECTIONS.USER_PROFILES,
      targetId: updatedUser.id,
      summary: `Updated ${updatedUser.email} (role=${updatedUser.role}, disabled=${updatedUser.isDisabled})`,
    });
  }

  if (parsed.data.isVerifiedEducator !== undefined) {
    const contrib = await getById<ContributorProfile>(
      COLLECTIONS.CONTRIBUTORS,
      parsed.data.userId
    );
    if (contrib) {
      await upsertDoc(COLLECTIONS.CONTRIBUTORS, {
        ...contrib,
        isVerifiedEducator: parsed.data.isVerifiedEducator,
        updatedAt: now,
      });
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await requireApiPermission(request, "users:manage");
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  if (!userId) {
    return NextResponse.json({ error: "User ID is required." }, { status: 400 });
  }
  if (userId === auth.user.id || userId === "usr-super-admin-owner") {
    return NextResponse.json(
      { error: "Cannot delete the active Super Admin account." },
      { status: 400 }
    );
  }

  const targetUser = await getById<UserProfile>(COLLECTIONS.USER_PROFILES, userId);
  if (!targetUser) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  await deleteDoc(COLLECTIONS.USER_PROFILES, userId);
  if (shouldUseFirestoreDriver()) {
    const fbAuth = await getAdminAuth();
    if (fbAuth) {
      await fbAuth.deleteUser(userId).catch(() => undefined);
    }
  }

  await createAuditLog({
    actorUserId: auth.user.id,
    actorEmail: auth.user.email,
    actorRole: auth.user.role,
    action: "DELETE_USER",
    targetCollection: COLLECTIONS.USER_PROFILES,
    targetId: userId,
    summary: `Deleted user profile ${targetUser.email}`,
  });

  return NextResponse.json({ ok: true });
}
