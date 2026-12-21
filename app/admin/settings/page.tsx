import type { Metadata } from "next";
import { SettingsManagementClient } from "@/components/admin/settings/SettingsManagementClient";

export const metadata: Metadata = {
  title: "Settings | Kuttikal Samajam",
  description:
    "Configure Kuttikal Samajam academic year, 2-General + 1-Team calendar cycle rules, team rotation order, holidays, and role/topic presets.",
};

export default function AdminSettingsPage() {
  return <SettingsManagementClient />;
}
