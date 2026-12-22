"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { MainAdminRecord } from "@/app/api/settings/admins/route";

export const MAIN_ADMINS_QUERY_KEY = ["main-admins"] as const;

export interface MainAdminsResponse {
  envEmails: string[];
  admins: MainAdminRecord[];
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: unknown };
  if (!res.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export function useMainAdminsQuery() {
  return useQuery({
    queryKey: MAIN_ADMINS_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/settings/admins", { method: "GET" });
      return parseJsonOrThrow<MainAdminsResponse>(res);
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

export function useAddMainAdminMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { email: string; name?: string }) => {
      const res = await fetch("/api/settings/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ admin: MainAdminRecord }>(res);
    },
    onSuccess: ({ admin }) => {
      queryClient.setQueryData<MainAdminsResponse>(
        MAIN_ADMINS_QUERY_KEY,
        (old) =>
          old ? { ...old, admins: [...old.admins, admin] } : undefined
      );
      queryClient.invalidateQueries({ queryKey: MAIN_ADMINS_QUERY_KEY });
    },
  });
}

export function useRemoveMainAdminMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(
        `/api/settings/admins?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      return parseJsonOrThrow<{ ok: boolean }>(res);
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: MAIN_ADMINS_QUERY_KEY });
      const previous = queryClient.getQueryData<MainAdminsResponse>(
        MAIN_ADMINS_QUERY_KEY
      );
      queryClient.setQueryData<MainAdminsResponse>(
        MAIN_ADMINS_QUERY_KEY,
        (old) =>
          old
            ? { ...old, admins: old.admins.filter((a) => a.id !== id) }
            : undefined
      );
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(MAIN_ADMINS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: MAIN_ADMINS_QUERY_KEY });
    },
  });
}
