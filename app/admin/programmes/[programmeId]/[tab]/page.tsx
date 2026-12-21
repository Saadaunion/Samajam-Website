import { Suspense } from "react";
import type { Metadata } from "next";
import { ProgrammeDetailClient } from "@/components/admin/programmes/ProgrammeDetailClient";
import {
  INITIAL_PROGRAMME_DETAILS,
  PROGRAMME_DETAIL_TABS,
  type ProgrammeDetailTab,
} from "@/lib/programmes-posters-data";

export const metadata: Metadata = {
  title: "Programme Workspace — Kuttikal Samajam Admin",
  description:
    "Programme overview, teams lineup, attendance sheet, poster draft, todos and settings.",
};

function parseValidTab(raw: string): ProgrammeDetailTab {
  return PROGRAMME_DETAIL_TABS.includes(raw as ProgrammeDetailTab)
    ? (raw as ProgrammeDetailTab)
    : "overview";
}

export function generateStaticParams() {
  return INITIAL_PROGRAMME_DETAILS.flatMap((programme) =>
    PROGRAMME_DETAIL_TABS.map((tab) => ({
      programmeId: programme.id,
      tab,
    }))
  );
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

async function ProgrammeDetailTabContent({
  params,
}: {
  params: Promise<{ programmeId: string; tab: string }>;
}) {
  const { programmeId, tab } = await params;
  const validTab = parseValidTab(tab);
  return (
    <ProgrammeDetailClient
      key={`${programmeId}-${validTab}`}
      programmeId={programmeId}
      initialTab={validTab}
    />
  );
}

export default function AdminProgrammeDetailTabPage({
  params,
}: {
  params: Promise<{ programmeId: string; tab: string }>;
}) {
  return (
    <Suspense fallback={<ProgrammeDetailShellFallback />}>
      <ProgrammeDetailTabContent params={params} />
    </Suspense>
  );
}
