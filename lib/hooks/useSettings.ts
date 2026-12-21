"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { SamajamSettingsState } from "@/lib/settings-mock-data";
import { TEAMS_QUERY_KEY } from "./useTeams";

export const SETTINGS_QUERY_KEY = ["settings"] as const;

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

export function useSettingsQuery() {
  return useQuery({
    queryKey: SETTINGS_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/settings", { method: "GET" });
      const data = await parseJsonOrThrow<{ settings: SamajamSettingsState }>(
        res
      );
      return data.settings;
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useSaveSettingsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: SamajamSettingsState) => {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      return parseJsonOrThrow<{ settings: SamajamSettingsState }>(res);
    },
    onMutate: async (nextSettings) => {
      await queryClient.cancelQueries({ queryKey: SETTINGS_QUERY_KEY });
      const previous =
        queryClient.getQueryData<SamajamSettingsState>(SETTINGS_QUERY_KEY);
      queryClient.setQueryData<SamajamSettingsState>(
        SETTINGS_QUERY_KEY,
        nextSettings
      );
      return { previous };
    },
    onError: (_err, _nextSettings, context) => {
      if (context?.previous) {
        queryClient.setQueryData(SETTINGS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: ({ settings }) => {
      queryClient.setQueryData<SamajamSettingsState>(
        SETTINGS_QUERY_KEY,
        settings
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}
