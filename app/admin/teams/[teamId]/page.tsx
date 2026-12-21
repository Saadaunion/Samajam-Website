import { Suspense } from "react";
import type { Metadata } from "next";
import { TeamDetailClient } from "@/components/admin/teams/TeamDetailClient";
import { INITIAL_MANAGED_TEAMS } from "@/lib/teams-mock-data";

export const metadata: Metadata = {
  title: "Team Detail — Kuttikal Samajam Admin",
  description:
    "Overview, student members, team checklist todos, and coordinator settings.",
};

export function generateStaticParams() {
  return INITIAL_MANAGED_TEAMS.map((team) => ({
    teamId: team.id,
  }));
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

async function TeamDetailContent({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  const { teamId } = await params;
  return <TeamDetailClient key={teamId} teamId={teamId} />;
}

export default function TeamDetailPage({
  params,
}: {
  params: Promise<{ teamId: string }>;
}) {
  return (
    <Suspense fallback={<TeamDetailShellFallback />}>
      <TeamDetailContent params={params} />
    </Suspense>
  );
}
