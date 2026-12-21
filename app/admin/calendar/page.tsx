import type { Metadata } from "next";
import { CalendarManagementClient } from "@/components/admin/calendar/CalendarManagementClient";

export const metadata: Metadata = {
  title: "Tuesday Calendar & Shift Engine | Kuttikal Samajam",
  description:
    "Manage Tuesday Kuttikal Samajam programmes, 2-General + 1-Team rotation cycles, holiday postponements, special programmes, and shift previews.",
};

export default function AdminCalendarPage() {
  return <CalendarManagementClient />;
}
