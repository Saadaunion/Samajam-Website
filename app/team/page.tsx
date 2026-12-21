import type { Metadata } from "next";
import { TeamPortalClient } from "@/components/team/TeamPortalClient";

export const metadata: Metadata = {
  title: "Team Leader Portal | Kuttikal Samajam",
  description:
    "Leader workspace for team overview, students, attendance, calendar, todos and team settings.",
};

export default function TeamPortalPage() {
  return <TeamPortalClient initialSection="overview" />;
}
