"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  ProgrammeDetailRecord,
  ProgrammeRoleAssignment,
} from "@/lib/programmes-posters-data";

export const PROGRAMMES_QUERY_KEY = ["programmes"] as const;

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

export function useProgrammesQuery() {
  return useQuery({
    queryKey: PROGRAMMES_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/programmes", { method: "GET" });
      const data = await parseJsonOrThrow<{
        programmes: ProgrammeDetailRecord[];
      }>(res);
      return data.programmes;
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateProgrammeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      title: string;
      topic?: string;
      date: string;
      venue?: string;
      type: "general" | "team" | "special";
      teamId?: string;
    }) => {
      const res = await fetch("/api/programmes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ programme: ProgrammeDetailRecord }>(res);
    },
    onSuccess: ({ programme }) => {
      queryClient.setQueryData<ProgrammeDetailRecord[]>(
        PROGRAMMES_QUERY_KEY,
        (old) => (old ? [programme, ...old] : [programme])
      );
      queryClient.invalidateQueries({ queryKey: PROGRAMMES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["team-workspace"] });
    },
  });
}

export function useUpdateProgrammeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      id: string;
      title?: string;
      topic?: string;
      date?: string;
      venue?: string;
      meetingTime?: string;
      type?: "general" | "team" | "special";
      teamId?: string;
      posterReady?: boolean;
      status?: "planned" | "done";
    }) => {
      const res = await fetch("/api/programmes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ programme: ProgrammeDetailRecord }>(res);
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: PROGRAMMES_QUERY_KEY });
      const previous = queryClient.getQueryData<ProgrammeDetailRecord[]>(
        PROGRAMMES_QUERY_KEY
      );
      queryClient.setQueryData<ProgrammeDetailRecord[]>(
        PROGRAMMES_QUERY_KEY,
        (old) =>
          old?.map((p) => (p.id === payload.id ? { ...p, ...payload } : p))
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROGRAMMES_QUERY_KEY, context.previous);
      }
    },
    onSuccess: ({ programme }) => {
      queryClient.setQueryData<ProgrammeDetailRecord[]>(
        PROGRAMMES_QUERY_KEY,
        (old) => old?.map((p) => (p.id === programme.id ? programme : p))
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROGRAMMES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["team-workspace"] });
    },
  });
}

export function useAssignProgrammeRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      programmeId: string;
      role: string;
      studentId: string;
      studentName: string;
      className: string;
      teamId: string;
      speechTitle?: string;
    }) => {
      const res = await fetch("/api/programmes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "assign_role", ...payload }),
      });
      return parseJsonOrThrow<{ role: ProgrammeRoleAssignment }>(res);
    },
    onSuccess: ({ role }, { programmeId }) => {
      queryClient.setQueryData<ProgrammeDetailRecord[]>(
        PROGRAMMES_QUERY_KEY,
        (old) =>
          old?.map((p) =>
            p.id === programmeId ? { ...p, roles: [...p.roles, role] } : p
          )
      );
      queryClient.invalidateQueries({ queryKey: PROGRAMMES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["team-workspace"] });
    },
  });
}

export function useRemoveProgrammeRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { programmeId: string; roleId: string }) => {
      const res = await fetch(
        `/api/programmes?roleId=${encodeURIComponent(payload.roleId)}`,
        { method: "DELETE" }
      );
      return parseJsonOrThrow<{ ok: boolean }>(res);
    },
    onMutate: async ({ programmeId, roleId }) => {
      await queryClient.cancelQueries({ queryKey: PROGRAMMES_QUERY_KEY });
      const previous = queryClient.getQueryData<ProgrammeDetailRecord[]>(
        PROGRAMMES_QUERY_KEY
      );
      queryClient.setQueryData<ProgrammeDetailRecord[]>(
        PROGRAMMES_QUERY_KEY,
        (old) =>
          old?.map((p) =>
            p.id === programmeId
              ? { ...p, roles: p.roles.filter((r) => r.id !== roleId) }
              : p
          )
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROGRAMMES_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROGRAMMES_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["team-workspace"] });
    },
  });
}
