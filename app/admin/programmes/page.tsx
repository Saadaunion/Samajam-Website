import type { Metadata } from "next";
import { ProgrammesManagementClient } from "@/components/admin/programmes/ProgrammesManagementClient";

export const metadata: Metadata = {
  title: "Programmes & Roles | Kuttikal Samajam",
  description:
    "Manage Tuesday Samajam programme topics, role assignments (inaugurator, chair, anchor, speakers), and poster readiness.",
};

export default function AdminProgrammesPage() {
  return <ProgrammesManagementClient />;
}
