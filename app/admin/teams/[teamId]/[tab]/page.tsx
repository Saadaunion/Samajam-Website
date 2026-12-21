import { Suspense } from "react";
import type { Metadata } from "next";
import { TeamDetailClient } from "@/components/admin/teams/TeamDetailClient";
import {
  INITIAL_MANAGED_TEAMS,
  TEAM_DETAIL_TABS,
  type TeamDetailTab,
} from "@/lib/teams-mock-data";

export const metadata: Metadata = {
  title: "Team Workspace — Kuttikal Samajam Admin",
  description:
    "Overview, student members, team checklist todos, and coordinator settings.",
};

function parseValidTab(raw: string): TeamDetailTab {
  return TEAM_DETAIL_TABS.includes(raw as TeamDetailTab)
    ? (raw as TeamDetailTab)
    : "overview";
}

export function generateStaticParams() {
  return INITIAL_MANAGED_TEAMS.flatMap((team) =>
    TEAM_DETAIL_TABS.map((tab) => ({
      teamId: team.id,
      tab,
    }))
  );
}

function TeamDetailShellFallback() {
  return (
    <div className="min-h-screen w-full bg-[#F2F3F6] py-2 lg:h-screen lg:overflow-hidden">
      <div className="flex min-h-screen w-full lg:h-full">
        <div className="hidden h-full w-[264px] shrink-0 lg:block" />
        <div className="samajam-admin-bg min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-6 lg:rounded-l-[28px] lg:px-8" />
      </div>
    </div>
  );
}

async function TeamDetailTabContent({
  params,
}: {
  params: Promise<{ teamId: string; tab: string }>;
}) {
  const { teamId, tab } = await params;
  const validTab = parseValidTab(tab);
  return (
    <TeamDetailClient
      key={`${teamId}-${validTab}`}
      teamId={teamId}
      initialTab={validTab}
    />
  );
}

export default function TeamDetailTabPage({
  params,
}: {
  params: Promise<{ teamId: string; tab: string }>;
}) {
  return (
    <Suspense fallback={<TeamDetailShellFallback />}>
      <TeamDetailTabContent params={params} />
    </Suspense>
  );
}
