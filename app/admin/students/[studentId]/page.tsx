import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentDetailClient } from "@/components/admin/students/StudentDetailClient";
import { INITIAL_STUDENTS } from "@/lib/students-mock-data";

export const metadata: Metadata = {
  title: "Student Profile — Kuttikal Samajam Admin",
  description:
    "Attendance history, speech topics, stage roles, and Samajam student profile.",
};

export function generateStaticParams() {
  return INITIAL_STUDENTS.map((s) => ({
    studentId: s.id,
  }));
}

function StudentDetailShellFallback() {
  return (
    <div className="min-h-screen w-full bg-[#F2F3F6] py-2 lg:h-screen lg:overflow-hidden">
      <div className="flex min-h-screen w-full lg:h-full">
        <div className="hidden h-full w-[264px] shrink-0 lg:block" />
        <div className="samajam-admin-bg min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-6 lg:rounded-l-[28px] lg:px-8" />
      </div>
    </div>
  );
}

async function StudentDetailContent({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  return <StudentDetailClient key={studentId} studentId={studentId} />;
}

export default function StudentDetailPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  return (
    <Suspense fallback={<StudentDetailShellFallback />}>
      <StudentDetailContent params={params} />
    </Suspense>
  );
}
