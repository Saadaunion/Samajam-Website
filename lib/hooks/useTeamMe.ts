"use client";

import { useQuery } from "@tanstack/react-query";
import type { StudentRecord } from "@/lib/students-mock-data";
import type { TeamWithSettings } from "@/lib/supabase/teams";
import type { TeamLeaderProfile } from "@/lib/teams-mock-data";

export interface TeamMeResponse {
  role: "admin" | "leader";
  leader: TeamLeaderProfile | null;
  team: TeamWithSettings | null;
  teams: TeamWithSettings[];
  leaders: TeamLeaderProfile[];
  students: StudentRecord[];
}

export const TEAM_ME_QUERY_KEY = ["team-me"] as const;

export function useTeamMeQuery() {
  return useQuery({
    queryKey: TEAM_ME_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/team/me", { method: "GET" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : `Request failed (${res.status})`
        );
      }
      return data as TeamMeResponse;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: true,
  });
}
