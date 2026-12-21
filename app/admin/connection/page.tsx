import type { Metadata } from "next";
import { ConnectionExplorerClient } from "@/components/admin/developer/ConnectionExplorerClient";

export const metadata: Metadata = {
  title: "Connection | Developer · Samajam Admin",
  description:
    "Interactive database schema, foreign-key connections, and live table inspector for Samajam.",
};

export default function AdminConnectionPage() {
  return <ConnectionExplorerClient />;
}
