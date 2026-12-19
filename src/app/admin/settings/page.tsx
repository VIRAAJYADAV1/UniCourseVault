import { getSystemSettings } from "@/lib/db/repository";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getSystemSettings();
  return <AdminSettingsClient initialSettings={settings} />;
}
