import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentDetailClient } from "@/components/admin/students/StudentDetailClient";
import { TeamPortalPageFallback } from "@/components/team/TeamPortalShell";
import { INITIAL_STUDENTS } from "@/lib/students-mock-data";

export const metadata: Metadata = {
  title: "Student Profile | Team Leader Portal",
  description:
    "Attendance history, speech topics, stage roles, and Samajam student profile for team leaders.",
};

export function generateStaticParams() {
  return INITIAL_STUDENTS.map((student) => ({
    studentId: student.id,
  }));
}

async function TeamStudentProfileContent({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  return (
    <StudentDetailClient
      key={studentId}
      studentId={studentId}
      variant="team"
    />
  );
}

export default function TeamStudentProfilePage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  return (
    <Suspense fallback={<TeamPortalPageFallback />}>
      <TeamStudentProfileContent params={params} />
    </Suspense>
  );
}
