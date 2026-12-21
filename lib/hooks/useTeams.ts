"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { TeamWithSettings } from "@/lib/supabase/teams";
import type { TeamBadgeColor, TeamLeaderProfile } from "@/lib/teams-mock-data";

export const TEAMS_QUERY_KEY = ["teams"] as const;

export interface TeamsQueryData {
  teams: TeamWithSettings[];
  leaders: TeamLeaderProfile[];
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

async function fetchTeams(): Promise<TeamsQueryData> {
  const res = await fetch("/api/teams", { method: "GET" });
  return parseJsonOrThrow<TeamsQueryData>(res);
}

export function useTeamsQuery() {
  return useQuery({
    queryKey: TEAMS_QUERY_KEY,
    queryFn: fetchTeams,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateTeamMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      shortName?: string;
      color: TeamBadgeColor;
      motto: string;
    }) => {
      const res = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ team: TeamWithSettings }>(res);
    },
    onSuccess: ({ team }) => {
      queryClient.setQueryData<TeamsQueryData>(TEAMS_QUERY_KEY, (old) =>
        old ? { ...old, teams: [...old.teams, team] } : { teams: [team], leaders: [] }
      );
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}

export function useUpdateTeamMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      id: string;
      name?: string;
      shortName?: string;
      color?: TeamBadgeColor;
      motto?: string;
      rotationOrder?: number;
      targetAttendancePct?: number;
      defaultVenue?: string;
      watchlistAlerts?: boolean;
      autoPosterTheme?: boolean;
    }) => {
      const res = await fetch("/api/teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ team: TeamWithSettings }>(res);
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: TEAMS_QUERY_KEY });
      const previous = queryClient.getQueryData<TeamsQueryData>(TEAMS_QUERY_KEY);
      queryClient.setQueryData<TeamsQueryData>(TEAMS_QUERY_KEY, (old) =>
        old
          ? {
              ...old,
              teams: old.teams.map((t) =>
                t.id === payload.id ? { ...t, ...payload } : t
              ),
            }
          : old
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(TEAMS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: ({ team }) => {
      queryClient.setQueryData<TeamsQueryData>(TEAMS_QUERY_KEY, (old) =>
        old
          ? {
              ...old,
              teams: old.teams.map((t) => (t.id === team.id ? team : t)),
            }
          : old
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}

export function useDeleteTeamMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (teamId: string) => {
      const res = await fetch(`/api/teams?id=${encodeURIComponent(teamId)}`, {
        method: "DELETE",
      });
      return parseJsonOrThrow<{ ok: boolean; id: string }>(res);
    },
    onSuccess: ({ id }) => {
      queryClient.setQueryData<TeamsQueryData>(TEAMS_QUERY_KEY, (old) => {
        if (!old) return old;
        const remaining = old.teams
          .filter((t) => t.id !== id)
          .sort((a, b) => a.rotationOrder - b.rotationOrder)
          .map((t, idx) => ({ ...t, rotationOrder: idx + 1 }));
        return {
          teams: remaining,
          leaders: old.leaders.map((l) =>
            l.teamId === id ? { ...l, teamId: "" } : l
          ),
        };
      });
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
  });
}

export function useReorderTeamsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderedIds: string[]) => {
      const res = await fetch("/api/teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reorder", orderedIds }),
      });
      return parseJsonOrThrow<{ ok: boolean }>(res);
    },
    onMutate: async (orderedIds) => {
      await queryClient.cancelQueries({ queryKey: TEAMS_QUERY_KEY });
      const previous = queryClient.getQueryData<TeamsQueryData>(TEAMS_QUERY_KEY);
      const orderMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));
      queryClient.setQueryData<TeamsQueryData>(TEAMS_QUERY_KEY, (old) =>
        old
          ? {
              ...old,
              teams: old.teams.map((t) => ({
                ...t,
                rotationOrder: orderMap.get(t.id) ?? t.rotationOrder,
              })),
            }
          : old
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(TEAMS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}

export function useAssignTeamLeadersMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { teamId: string; leaderIds: string[] }) => {
      const res = await fetch("/api/teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "assign_leaders", ...payload }),
      });
      return parseJsonOrThrow<{
        ok: boolean;
        teamId: string;
        leaderIds: string[];
      }>(res);
    },
    onMutate: async ({ teamId, leaderIds }) => {
      await queryClient.cancelQueries({ queryKey: TEAMS_QUERY_KEY });
      const previous = queryClient.getQueryData<TeamsQueryData>(TEAMS_QUERY_KEY);
      const chosenSet = new Set(leaderIds.slice(0, 3));
      queryClient.setQueryData<TeamsQueryData>(TEAMS_QUERY_KEY, (old) =>
        old
          ? {
              teams: old.teams.map((t) =>
                t.id === teamId
                  ? { ...t, leaderIds: Array.from(chosenSet) }
                  : {
                      ...t,
                      leaderIds: t.leaderIds.filter((id) => !chosenSet.has(id)),
                    }
              ),
              leaders: old.leaders.map((l) =>
                chosenSet.has(l.id)
                  ? { ...l, teamId }
                  : l.teamId === teamId
                    ? { ...l, teamId: "" }
                    : l
              ),
            }
          : old
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(TEAMS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}

export function useCreateLeaderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      email: string;
      teamId?: string;
    }) => {
      const res = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_leader", ...payload }),
      });
      return parseJsonOrThrow<{ leader: TeamLeaderProfile }>(res);
    },
    onSuccess: ({ leader }) => {
      queryClient.setQueryData<TeamsQueryData>(TEAMS_QUERY_KEY, (old) => {
        if (!old) return { teams: [], leaders: [leader] };
        return {
          teams: old.teams.map((t) =>
            t.id === leader.teamId && !t.leaderIds.includes(leader.id)
              ? { ...t, leaderIds: [...t.leaderIds, leader.id].slice(0, 3) }
              : t
          ),
          leaders: [leader, ...old.leaders],
        };
      });
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}

export function useUpdateLeaderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      leaderId: string;
      email?: string;
      name?: string;
    }) => {
      const res = await fetch("/api/teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_leader", ...payload }),
      });
      return parseJsonOrThrow<{ leader: TeamLeaderProfile }>(res);
    },
    onSuccess: ({ leader }) => {
      queryClient.setQueryData<TeamsQueryData>(TEAMS_QUERY_KEY, (old) =>
        old
          ? {
              ...old,
              leaders: old.leaders.map((l) =>
                l.id === leader.id ? leader : l
              ),
            }
          : old
      );
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}
