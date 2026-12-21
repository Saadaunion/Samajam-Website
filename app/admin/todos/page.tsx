import type { Metadata } from "next";
import { AdminTodosClient } from "@/components/admin/todos/AdminTodosClient";

export const metadata: Metadata = {
  title: "Tasks & Todos | Kuttikal Samajam",
  description:
    "Manage Samajam team prep checklists, poster delivery tasks, attendance follow-ups, and schedule timeline inside the admin panel.",
};

export default function AdminTodosPage() {
  return <AdminTodosClient />;
}
