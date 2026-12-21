import type { Metadata } from "next";
import { UsersLeadersClient } from "@/components/admin/users/UsersLeadersClient";

export const metadata: Metadata = {
  title: "Users & Leaders — Kuttikal Samajam Admin",
  description:
    "Manage Main Admin and Team Leader accounts, team scoping, permissions, and logged devices.",
};

export default function UsersPage() {
  return <UsersLeadersClient />;
}
