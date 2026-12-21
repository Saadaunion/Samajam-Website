import { Suspense } from "react";
import type { Metadata } from "next";
import { TeamProgrammeDetailClient } from "@/components/team/TeamProgrammeDetailClient";
import { TeamPortalPageFallback } from "@/components/team/TeamPortalShell";
import {
  INITIAL_PROGRAMME_DETAILS,
  TEAM_PROGRAMME_TABS,
  type TeamProgrammeTab,
} from "@/lib/programmes-posters-data";

export function generateStaticParams() {
  return INITIAL_PROGRAMME_DETAILS.flatMap((programme) =>
    TEAM_PROGRAMME_TABS.map((tab) => ({
      programmeId: programme.id,
      tab,
    }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ programmeId: string; tab: string }>;
}): Promise<Metadata> {
  const { programmeId, tab } = await params;
  const programme = INITIAL_PROGRAMME_DETAILS.find(
    (p) => p.id === programmeId
  );
  const tabLabels: Record<string, string> = {
    overview: "Overview",
    attendance: "Attendance",
    leads: "Leads",
    todos: "Todos",
    settings: "Settings",
  };
  return {
    title: `${tabLabels[tab] ?? "Overview"} · ${programme?.title ?? "Programme"} | Team Leader Portal`,
    description:
      programme?.topic ??
      "Programme workspace for team leaders: overview, attendance, leads, todos and settings.",
  };
}

function parseValidTab(raw: string): TeamProgrammeTab {
  return TEAM_PROGRAMME_TABS.includes(raw as TeamProgrammeTab)
    ? (raw as TeamProgrammeTab)
    : "overview";
}

async function TeamProgrammeDetailTabContent({
  params,
}: {
  params: Promise<{ programmeId: string; tab: string }>;
}) {
  const { programmeId, tab } = await params;
  const validTab = parseValidTab(tab);
  return (
    <TeamProgrammeDetailClient
      key={`${programmeId}-${validTab}`}
      programmeId={programmeId}
      initialTab={validTab}
    />
  );
}

export default function TeamProgrammeDetailTabPage({
  params,
}: {
  params: Promise<{ programmeId: string; tab: string }>;
}) {
  return (
    <Suspense fallback={<TeamPortalPageFallback />}>
      <TeamProgrammeDetailTabContent params={params} />
    </Suspense>
  );
}
