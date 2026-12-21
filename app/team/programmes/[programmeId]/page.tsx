import { Suspense } from "react";
import type { Metadata } from "next";
import { TeamProgrammeDetailClient } from "@/components/team/TeamProgrammeDetailClient";
import { TeamPortalPageFallback } from "@/components/team/TeamPortalShell";
import { INITIAL_PROGRAMME_DETAILS } from "@/lib/programmes-posters-data";

export const metadata: Metadata = {
  title: "Programme Detail | Team Leader Portal",
  description:
    "Programme overview, attendance sheet, leads list, todos and programme settings for team leaders.",
};

export function generateStaticParams() {
  return INITIAL_PROGRAMME_DETAILS.map((programme) => ({
    programmeId: programme.id,
  }));
}

async function TeamProgrammeDetailContent({
  params,
}: {
  params: Promise<{ programmeId: string }>;
}) {
  const { programmeId } = await params;
  return (
    <TeamProgrammeDetailClient
      key={programmeId}
      programmeId={programmeId}
    />
  );
}

export default function TeamProgrammeDetailPage({
  params,
}: {
  params: Promise<{ programmeId: string }>;
}) {
  return (
    <Suspense fallback={<TeamPortalPageFallback />}>
      <TeamProgrammeDetailContent params={params} />
    </Suspense>
  );
}
