import type { Metadata } from "next";
import { AnalyticsReportsClient } from "@/components/admin/analytics/AnalyticsReportsClient";

export const metadata: Metadata = {
  title: "Analytics & Reports | Kuttikal Samajam",
  description:
    "Explore Term 2 attendance trajectories, team performance rankings, role participation breakdowns, and exportable Samajam reports.",
};

export default function AdminAnalyticsPage() {
  return <AnalyticsReportsClient />;
}
