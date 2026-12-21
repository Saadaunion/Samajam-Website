import type { Metadata } from "next";
import { StudentsManagementClient } from "@/components/admin/students/StudentsManagementClient";

export const metadata: Metadata = {
  title: "Students Management | Kuttikal Samajam",
  description:
    "Manage Kuttikal Samajam student admission records, classes, teams, bulk CSV imports, and active status.",
};

export default function AdminStudentsPage() {
  return <StudentsManagementClient />;
}
