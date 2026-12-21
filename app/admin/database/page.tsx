import type { Metadata } from "next";
import { DatabaseExplorerClient } from "@/components/admin/developer/DatabaseExplorerClient";

export const metadata: Metadata = {
  title: "Database | Developer · Samajam Admin",
  description:
    "Read-only live Postgres table explorer, schema details, and storage metrics for Samajam.",
};

export default function AdminDatabasePage() {
  return <DatabaseExplorerClient />;
}
