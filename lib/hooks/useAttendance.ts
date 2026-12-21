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
import { STUDENTS_QUERY_KEY } from "@/lib/hooks/useStudents";
import { TEAMS_QUERY_KEY } from "@/lib/hooks/useTeams";

export const ATTENDANCE_QUERY_KEY = ["attendance"] as const;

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

export function useAttendanceQuery() {
  return useQuery({
    queryKey: ATTENDANCE_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/attendance", { method: "GET" });
      const data = await parseJsonOrThrow<{
        sessions: PassedSamajamSession[];
      }>(res);
      return data.sessions;
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useUpdateAttendanceMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      sessionId: string;
      studentId?: string;
      studentIds?: string[];
      status: AttendanceStatus;
      note?: string;
    }) => {
      const res = await fetch("/api/attendance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{
        ok: boolean;
        updatedCount: number;
        markedBy: string;
        markedAt: string;
      }>(res);
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ATTENDANCE_QUERY_KEY });
      const previous =
        queryClient.getQueryData<PassedSamajamSession[]>(ATTENDANCE_QUERY_KEY);
      const targetIds = new Set(
        payload.studentIds ?? (payload.studentId ? [payload.studentId] : [])
      );

      queryClient.setQueryData<PassedSamajamSession[]>(
        ATTENDANCE_QUERY_KEY,
        (old) =>
          old?.map((session) => {
            if (session.id !== payload.sessionId) return session;
            const existingMap = new Map(
              session.records.map((r) => [r.studentId, r])
            );
            for (const sid of targetIds) {
              const prevRec = existingMap.get(sid);
              existingMap.set(sid, {
                studentId: sid,
                status: payload.status,
                note: payload.note ?? prevRec?.note,
                markedBy: "Main Admin",
                markedAt: "Just now",
              });
            }
            return {
              ...session,
              records: Array.from(existingMap.values()),
            };
          })
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(ATTENDANCE_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ATTENDANCE_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: STUDENTS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: TEAMS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["team-workspace"] });
    },
  });
}
