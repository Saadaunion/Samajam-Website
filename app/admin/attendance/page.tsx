import type { Metadata } from "next";
import { AttendanceQuickReviewClient } from "@/components/admin/attendance/AttendanceQuickReviewClient";

export const metadata: Metadata = {
  title: "Attendance Quick Review | Kuttikal Samajam",
  description:
    "Review the latest passed Tuesday Samajam attendance, weekly analytics trends, team attendance breakdown, and CSV reports.",
};

export default function AdminAttendancePage() {
  return <AttendanceQuickReviewClient />;
}
