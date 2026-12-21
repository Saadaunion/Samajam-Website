"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  ManagedUserAccount,
  UserAccountRole,
  UserAccountStatus,
  UserPermissions,
} from "@/lib/users-leaders-data";
import { TEAMS_QUERY_KEY } from "./useTeams";

export const USERS_QUERY_KEY = ["users"] as const;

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

export function useUsersQuery() {
  return useQuery({
    queryKey: USERS_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/users", { method: "GET" });
      const data = await parseJsonOrThrow<{ users: ManagedUserAccount[] }>(res);
      return data.users;
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      email: string;
      role: UserAccountRole;
      teamId?: string;
    }) => {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ user: ManagedUserAccount }>(res);
    },
    onSuccess: ({ user }) => {
      queryClient.setQueryData<ManagedUserAccount[]>(USERS_QUERY_KEY, (old) =>
        old ? [user, ...old] : [user]
      );
      queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      id: string;
      name?: string;
      email?: string;
      role?: UserAccountRole;
      teamId?: string | null;
      status?: UserAccountStatus;
      permissions?: UserPermissions;
    }) => {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ user: ManagedUserAccount }>(res);
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: USERS_QUERY_KEY });
      const previous =
        queryClient.getQueryData<ManagedUserAccount[]>(USERS_QUERY_KEY);
      queryClient.setQueryData<ManagedUserAccount[]>(
        USERS_QUERY_KEY,
        (old) =>
          old?.map((u) =>
            u.id === payload.id
              ? {
                  ...u,
                  ...payload,
                  teamId:
                    payload.teamId === null
                      ? undefined
                      : (payload.teamId ?? u.teamId),
                }
              : u
          )
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(USERS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: ({ user }) => {
      queryClient.setQueryData<ManagedUserAccount[]>(
        USERS_QUERY_KEY,
        (old) => old?.map((u) => (u.id === user.id ? user : u))
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
    },
  });
}
