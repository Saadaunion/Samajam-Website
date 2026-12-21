"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { CalendarEvent } from "@/lib/calendar-engine";

export const CALENDAR_QUERY_KEY = ["calendar"] as const;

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

export function useCalendarQuery(enabled = true) {
  return useQuery({
    queryKey: CALENDAR_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/calendar", { method: "GET" });
      const data = await parseJsonOrThrow<{ events: CalendarEvent[] }>(res);
      return data.events;
    },
    enabled,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useSaveCalendarMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (events: CalendarEvent[]) => {
      const res = await fetch("/api/calendar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events }),
      });
      return parseJsonOrThrow<{ events: CalendarEvent[] }>(res);
    },
    onMutate: async (nextEvents) => {
      await queryClient.cancelQueries({ queryKey: CALENDAR_QUERY_KEY });
      const previous = queryClient.getQueryData<CalendarEvent[]>(CALENDAR_QUERY_KEY);
      queryClient.setQueryData<CalendarEvent[]>(CALENDAR_QUERY_KEY, nextEvents);
      return { previous };
    },
    onError: (_err, _nextEvents, context) => {
      if (context?.previous) {
        queryClient.setQueryData(CALENDAR_QUERY_KEY, context.previous);
      }
    },
    onSuccess: ({ events }) => {
      queryClient.setQueryData<CalendarEvent[]>(CALENDAR_QUERY_KEY, events);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: CALENDAR_QUERY_KEY });
    },
  });
}
