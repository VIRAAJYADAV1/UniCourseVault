import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { COLLECTIONS } from "@/lib/db/collections";
import { getById, upsertDoc } from "@/lib/db/repository";
import { getAdminAuth, shouldUseFirestoreDriver } from "@/lib/firebase/admin";
import { sendTelegramAdminAlert } from "@/lib/notifications/telegram";
import { Permission, hasPermission } from "@/lib/security/rbac";
import { SESSION_COOKIE_NAME, verifyLocalSessionToken } from "@/lib/security/session";
import { UserProfile } from "@/types/domain";

export async function getCurrentUserFromCookies(): Promise<UserProfile | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  if (shouldUseFirestoreDriver()) {
    const auth = await getAdminAuth();
    if (!auth) return null;
    try {
      const decoded = await auth.verifySessionCookie(token, true);
      const profile = await getById<UserProfile>(COLLECTIONS.USER_PROFILES, decoded.uid);
      if (profile) {
        if (profile.isDisabled) return null;
        return profile;
      }
      const created: UserProfile = {
        id: decoded.uid,
        email: (decoded.email ?? "").toLowerCase(),
        emailVerified: Boolean(decoded.email_verified),
        displayName: decoded.name ?? decoded.email?.split("@")[0] ?? "Student",
        role: (decoded.role as UserProfile["role"]) ?? "student",
        preferredCourseIds: [],
        notificationSettings: {
          emailModerationUpdates: true,
          emailNewResources: false,
          inAppAlerts: true,
        },
        isDisabled: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await upsertDoc(COLLECTIONS.USER_PROFILES, created);
      return created;
    } catch {
      return null;
    }
  }

  const payload = verifyLocalSessionToken(token);
  if (!payload) return null;
  const user = await getById<UserProfile>(COLLECTIONS.USER_PROFILES, payload.uid);
  if (user) {
    if (user.isDisabled) return null;
    return user;
  }

  // Rehydrate verified signed session claims across stateless serverless cold starts
  const now = new Date().toISOString();
  const hydrated: UserProfile = {
    id: payload.uid,
    email: payload.email,
    emailVerified: true,
    displayName:
      payload.uid === "usr-super-admin-owner"
        ? "Platform Owner"
        : payload.email.split("@")[0] || "Learner",
    role: payload.role,
    preferredCourseIds: [],
    notificationSettings: {
      emailModerationUpdates: true,
      emailNewResources: payload.role === "super_admin",
      inAppAlerts: true,
    },
    isDisabled: false,
    createdAt: now,
    updatedAt: now,
  };
  await upsertDoc(COLLECTIONS.USER_PROFILES, hydrated).catch(() => undefined);
  return hydrated;
}

export async function getCurrentUserFromRequest(request: NextRequest): Promise<UserProfile | null> {
  // Support Bearer token for API/Firebase clients or HTTP-only session cookie
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ") && shouldUseFirestoreDriver()) {
    const idToken = authHeader.slice(7).trim();
    const auth = await getAdminAuth();
    if (auth && idToken) {
      try {
        const decoded = await auth.verifyIdToken(idToken, true);
        const profile = await getById<UserProfile>(COLLECTIONS.USER_PROFILES, decoded.uid);
        if (profile && !profile.isDisabled) return profile;
      } catch {
        return null;
      }
    }
  }
  return getCurrentUserFromCookies();
}

export async function requireApiUser(request: NextRequest): Promise<
  | { ok: true; user: UserProfile }
  | { ok: false; status: number; error: string }
> {
  const user = await getCurrentUserFromRequest(request);
  if (!user) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  if (user.isDisabled) {
    return { ok: false, status: 403, error: "Account is disabled." };
  }
  return { ok: true, user };
}

export async function requireApiPermission(
  request: NextRequest,
  permission: Permission
): Promise<
  | { ok: true; user: UserProfile }
  | { ok: false; status: number; error: string }
> {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth;
  if (!hasPermission(auth.user.role, permission)) {
    void sendTelegramAdminAlert(
      `SECURITY ALERT: Unauthorized Admin Access Blocked\nUser: ${auth.user.email} (${auth.user.role})\nRequired: ${permission}\nPath: ${request.nextUrl.pathname}`
    );
    return { ok: false, status: 403, error: "Forbidden: insufficient role permissions." };
  }
  return auth;
}
