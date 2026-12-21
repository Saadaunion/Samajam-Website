import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  TeamPortalClient,
} from "@/components/team/TeamPortalClient";
import { TeamPortalPageFallback } from "@/components/team/TeamPortalShell";
import {
  TEAM_PORTAL_NAV,
  TEAM_PORTAL_SECTIONS,
  type TeamPortalSection,
} from "@/lib/team-portal-data";

export function generateStaticParams() {
  return TEAM_PORTAL_SECTIONS.map((section) => ({ section }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  const nav = TEAM_PORTAL_NAV.find((item) => item.id === section);
  return {
    title: `${nav?.label ?? "Overview"} | Team Leader Portal`,
    description:
      nav?.description ??
      "Leader workspace for team overview, students, attendance, calendar, todos and team settings.",
  };
}

function isTeamPortalSection(value: string): value is TeamPortalSection {
  return TEAM_PORTAL_SECTIONS.includes(value as TeamPortalSection);
}

async function TeamPortalSectionContent({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isTeamPortalSection(section)) notFound();
  return <TeamPortalClient initialSection={section} />;
}

export default function TeamPortalSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  return (
    <Suspense fallback={<TeamPortalPageFallback />}>
      <TeamPortalSectionContent params={params} />
    </Suspense>
  );
}
