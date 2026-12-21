import type { Metadata } from "next";
import { AdminOverviewClient } from "@/components/admin/overview/AdminOverviewClient";

export const metadata: Metadata = {
  title: "Admin Overview | Kuttikal Samajam",
  description:
    "Main Admin Overview dashboard for Kuttikal Samajam — Tuesday cycle progress, team attendance comparison, upcoming programmes, and recent activity.",
};

export default function AdminPage() {
  return <AdminOverviewClient />;
}
