import { Suspense } from "react";
import type { Metadata } from "next";
import { ProgrammeDetailClient } from "@/components/admin/programmes/ProgrammeDetailClient";
import { INITIAL_PROGRAMME_DETAILS } from "@/lib/programmes-posters-data";

export const metadata: Metadata = {
  title: "Programme Detail — Kuttikal Samajam Admin",
  description:
    "Programme overview, teams lineup, attendance sheet, poster draft, todos and settings.",
};

export function generateStaticParams() {
  return INITIAL_PROGRAMME_DETAILS.map((programme) => ({
    programmeId: programme.id,
  }));
}

function ProgrammeDetailShellFallback() {
  return (
    <div className="min-h-screen w-full bg-[#F2F3F6] py-2 lg:h-screen lg:overflow-hidden">
      <div className="flex min-h-screen w-full lg:h-full">
        <div className="hidden h-full w-[264px] shrink-0 lg:block" />
        <div className="samajam-admin-bg min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-6 lg:rounded-l-[28px] lg:px-8" />
      </div>
    </div>
  );
}

async function ProgrammeDetailContent({
  params,
}: {
  params: Promise<{ programmeId: string }>;
}) {
  const { programmeId } = await params;
  return <ProgrammeDetailClient key={programmeId} programmeId={programmeId} />;
}

export default function AdminProgrammeDetailPage({
  params,
}: {
  params: Promise<{ programmeId: string }>;
}) {
  return (
    <Suspense fallback={<ProgrammeDetailShellFallback />}>
      <ProgrammeDetailContent params={params} />
    </Suspense>
  );
}
