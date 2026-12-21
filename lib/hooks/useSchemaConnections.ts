"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SchemaConnectionsPayload } from "@/app/api/developer/connection/route";

export const SCHEMA_CONNECTIONS_QUERY_KEY = ["schema-connections"] as const;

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

export function useSchemaConnectionsQuery() {
  return useQuery({
    queryKey: SCHEMA_CONNECTIONS_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/developer/connection", { method: "GET" });
      return parseJsonOrThrow<SchemaConnectionsPayload>(res);
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useTableSampleRowsQuery(
  tableName: string | null,
  limit = 5
) {
  return useQuery({
    queryKey: ["schema-table-sample", tableName ?? "", limit],
    enabled: Boolean(tableName),
    queryFn: async () => {
      const res = await fetch(
        `/api/developer/connection?table=${encodeURIComponent(tableName!)}&limit=${limit}`,
        { method: "GET" }
      );
      return parseJsonOrThrow<{
        table: string;
        rows: Record<string, unknown>[];
      }>(res);
    },
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

export interface DeleteDatabasePayload {
  mode: "row" | "table" | "all_tables";
  table?: string;
  pkColumn?: string;
  pkValue?: string | number;
  confirmPhrase: string;
}

export function useDeleteDatabaseDataMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: DeleteDatabasePayload) => {
      const res = await fetch("/api/developer/connection", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ ok: boolean; mode: string; table?: string }>(
        res
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SCHEMA_CONNECTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["schema-table-sample"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      queryClient.invalidateQueries({ queryKey: ["programmes"] });
      queryClient.invalidateQueries({ queryKey: ["calendar"] });
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      queryClient.invalidateQueries({ queryKey: ["team-workspace"] });
    },
  });
}
