"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  AttendanceStatus,
  PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import type { ProgrammeDetailRecord } from "@/lib/programmes-posters-data";

export interface TeamWorkspaceData {
  programmes: ProgrammeDetailRecord[];
  sessions: PassedSamajamSession[];
}

export function getTeamWorkspaceQueryKey(teamId: string) {
  return ["team-workspace", teamId] as const;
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

export function useTeamWorkspaceQuery(teamId: string) {
  return useQuery({
    queryKey: getTeamWorkspaceQueryKey(teamId),
    queryFn: async () => {
      const res = await fetch(
        `/api/teams/${encodeURIComponent(teamId)}/workspace`,
        { method: "GET" }
      );
      return parseJsonOrThrow<TeamWorkspaceData>(res);
    },
    enabled: Boolean(teamId),
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateTeamProgrammeMutation(teamId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      title: string;
      topic?: string;
      date: string;
      venue?: string;
      meetingTime?: string;
      type?: "general" | "team" | "special";
    }) => {
      const res = await fetch(
        `/api/teams/${encodeURIComponent(teamId)}/workspace`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "create_programme", ...payload }),
        }
      );
      return parseJsonOrThrow<{ programme: ProgrammeDetailRecord }>(res);
    },
    onSuccess: ({ programme }) => {
      const key = getTeamWorkspaceQueryKey(teamId);
      queryClient.setQueryData<TeamWorkspaceData>(key, (old) =>
        old
          ? { ...old, programmes: [...old.programmes, programme] }
          : { programmes: [programme], sessions: [] }
      );
      queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

export function useCreateAttendanceSessionMutation(teamId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      title: string;
      topic?: string;
      date: string;
      records: { studentId: string; status: AttendanceStatus }[];
    }) => {
      const res = await fetch(
        `/api/teams/${encodeURIComponent(teamId)}/workspace`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "create_session", ...payload }),
        }
      );
      return parseJsonOrThrow<{ session: PassedSamajamSession }>(res);
    },
    onSuccess: ({ session }) => {
      const key = getTeamWorkspaceQueryKey(teamId);
      queryClient.setQueryData<TeamWorkspaceData>(key, (old) =>
        old
          ? { ...old, sessions: [...old.sessions, session] }
          : { programmes: [], sessions: [session] }
      );
      queryClient.invalidateQueries({ queryKey: key });
    },
  });
}
