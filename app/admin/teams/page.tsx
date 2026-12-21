import type { Metadata } from "next";
import { TeamsManagementClient } from "@/components/admin/teams/TeamsManagementClient";

export const metadata: Metadata = {
  title: "Teams & Leaders | Kuttikal Samajam",
  description:
    "Create teams, manage rotation order, assign students, and appoint 3 email-verified Team Leaders per team.",
};

export default function AdminTeamsPage() {
  return <TeamsManagementClient />;
}
