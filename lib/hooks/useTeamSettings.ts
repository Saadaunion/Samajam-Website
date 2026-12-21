"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { TeamPortalSettings } from "@/lib/team-portal-data";
import { TEAM_ME_QUERY_KEY } from "@/lib/hooks/useTeamMe";
import { TEAMS_QUERY_KEY } from "@/lib/hooks/useTeams";

export function teamSettingsQueryKey(teamId: string) {
  return ["team-settings", teamId] as const;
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

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useTeamSettingsQuery(teamId?: string) {
  const validTeamId = Boolean(teamId && UUID_RE.test(teamId));
  return useQuery({
    queryKey: teamSettingsQueryKey(teamId ?? ""),
    enabled: validTeamId,
    queryFn: async () => {
      const res = await fetch(
        `/api/team/settings?teamId=${encodeURIComponent(teamId!)}`,
        { method: "GET" }
      );
      const data = await parseJsonOrThrow<{
        teamId: string;
        settings: TeamPortalSettings;
      }>(res);
      return data.settings;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: true,
    placeholderData: (prev) => prev,
  });
}

export function useUpdateTeamSettingsMutation(teamId: string) {
  const queryClient = useQueryClient();
  const key = teamSettingsQueryKey(teamId);

  return useMutation({
    mutationFn: async (settings: TeamPortalSettings) => {
      const res = await fetch("/api/team/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId, ...settings }),
      });
      return parseJsonOrThrow<{
        teamId: string;
        settings: TeamPortalSettings;
      }>(res);
    },
    onMutate: async (nextSettings) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<TeamPortalSettings>(key);
      queryClient.setQueryData<TeamPortalSettings>(key, nextSettings);
      return { previous };
    },
    onError: (_err, _nextSettings, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSuccess: ({ settings }) => {
      queryClient.setQueryData<TeamPortalSettings>(key, settings);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: TEAM_ME_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}
