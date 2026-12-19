import { UserRole } from "@/types/domain";

export type Permission =
  | "admin:access"
  | "categories:manage"
  | "courses:manage"
  | "universities:manage"
  | "syllabus:manage"
  | "resources:manage"
  | "sources:manage"
  | "submissions:moderate"
  | "reports:moderate"
  | "users:manage"
  | "contributors:manage"
  | "seo:manage"
  | "analytics:view"
  | "audit_logs:view"
  | "settings:manage"
  | "resources:submit"
  | "bookmarks:use";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: [
    "admin:access",
    "categories:manage",
    "courses:manage",
    "universities:manage",
    "syllabus:manage",
    "resources:manage",
    "sources:manage",
    "submissions:moderate",
    "reports:moderate",
    "users:manage",
    "contributors:manage",
    "seo:manage",
    "analytics:view",
    "audit_logs:view",
    "settings:manage",
    "resources:submit",
    "bookmarks:use",
  ],
  admin: [
    "admin:access",
    "categories:manage",
    "courses:manage",
    "universities:manage",
    "syllabus:manage",
    "resources:manage",
    "sources:manage",
    "submissions:moderate",
    "reports:moderate",
    "contributors:manage",
    "seo:manage",
    "analytics:view",
    "audit_logs:view",
    "resources:submit",
    "bookmarks:use",
  ],
  moderator: [
    "admin:access",
    "resources:manage",
    "submissions:moderate",
    "reports:moderate",
    "contributors:manage",
    "analytics:view",
    "resources:submit",
    "bookmarks:use",
  ],
  university_manager: [
    "admin:access",
    "universities:manage",
    "syllabus:manage",
    "courses:manage",
    "resources:submit",
    "bookmarks:use",
  ],
  contributor: ["resources:submit", "bookmarks:use"],
  student: ["resources:submit", "bookmarks:use"],
};

export function hasPermission(role: UserRole | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function canAccessAdmin(role: UserRole | undefined | null): boolean {
  return hasPermission(role, "admin:access");
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "admin":
      return "Admin";
    case "moderator":
      return "Moderator";
    case "university_manager":
      return "University Manager";
    case "contributor":
      return "Contributor";
    case "student":
      return "Student";
  }
}
