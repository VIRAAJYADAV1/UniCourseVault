import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { InstitutionType, ResourceType } from "@/types/domain";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatResourceType(type: ResourceType | string): string {
  return type
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatInstitutionType(type: InstitutionType | string): string {
  const map: Record<string, string> = {
    central_university: "Central University",
    state_university: "State University",
    private_university: "Private University",
    deemed_university: "Deemed-to-be University",
    open_university: "Open University",
    autonomous_institution: "Autonomous Institution",
    iit: "IIT (Institute of National Importance)",
    nit: "NIT (Institute of National Importance)",
    iim: "IIM (Institute of National Importance)",
    aiims: "AIIMS (Institute of National Importance)",
    ini: "Institute of National Importance",
    affiliated_college: "Affiliated College",
    technical_institution: "Technical Institution",
  };
  return map[type] ?? formatResourceType(type);
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "External / Web";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
