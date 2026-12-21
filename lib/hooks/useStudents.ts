"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { StudentRecord } from "@/lib/students-mock-data";

export const STUDENTS_QUERY_KEY = ["students"] as const;

export interface StudentCreatePayload {
  name: string;
  admissionNo: string;
  className: string;
  teamId: string;
  avatarUrl?: string;
}

export interface StudentUpdatePayload {
  id: string;
  name?: string;
  admissionNo?: string;
  className?: string;
  teamId?: string;
  active?: boolean;
  rolesCount?: number;
  avatarUrl?: string | null;
}

export interface BulkImportResponse {
  students: StudentRecord[];
  insertedCount: number;
  skippedCount: number;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === "string" ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

async function fetchStudents(): Promise<StudentRecord[]> {
  const res = await fetch("/api/students", { method: "GET" });
  const data = await parseJsonOrThrow<{ students: StudentRecord[] }>(res);
  return data.students;
}

export function useStudentsQuery() {
  return useQuery({
    queryKey: STUDENTS_QUERY_KEY,
    queryFn: fetchStudents,
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: StudentCreatePayload) => {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ student: StudentRecord }>(res);
    },
    onSuccess: ({ student }) => {
      queryClient.setQueryData<StudentRecord[]>(STUDENTS_QUERY_KEY, (old) =>
        old ? [student, ...old] : [student]
      );
      queryClient.invalidateQueries({ queryKey: STUDENTS_QUERY_KEY });
    },
  });
}

export function useBulkImportStudentsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (students: StudentCreatePayload[]) => {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students }),
      });
      return parseJsonOrThrow<BulkImportResponse>(res);
    },
    onSuccess: ({ students }) => {
      if (students.length > 0) {
        queryClient.setQueryData<StudentRecord[]>(STUDENTS_QUERY_KEY, (old) =>
          old ? [...students, ...old] : students
        );
      }
      queryClient.invalidateQueries({ queryKey: STUDENTS_QUERY_KEY });
    },
  });
}

export function useUpdateStudentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: StudentUpdatePayload) => {
      const res = await fetch("/api/students", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ student: StudentRecord }>(res);
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: STUDENTS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudentRecord[]>(STUDENTS_QUERY_KEY);
      queryClient.setQueryData<StudentRecord[]>(STUDENTS_QUERY_KEY, (old) =>
        old?.map((s) =>
          s.id === payload.id
            ? {
                ...s,
                ...payload,
                avatarUrl:
                  payload.avatarUrl === null
                    ? undefined
                    : (payload.avatarUrl ?? s.avatarUrl),
              }
            : s
        )
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDENTS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: ({ student }) => {
      queryClient.setQueryData<StudentRecord[]>(STUDENTS_QUERY_KEY, (old) =>
        old?.map((s) => (s.id === student.id ? student : s))
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: STUDENTS_QUERY_KEY });
    },
  });
}

export function useBulkStudentStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { ids: string[]; active: boolean }) => {
      const res = await fetch("/api/students", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ students: StudentRecord[] }>(res);
    },
    onMutate: async ({ ids, active }) => {
      await queryClient.cancelQueries({ queryKey: STUDENTS_QUERY_KEY });
      const previous = queryClient.getQueryData<StudentRecord[]>(STUDENTS_QUERY_KEY);
      const idSet = new Set(ids);
      queryClient.setQueryData<StudentRecord[]>(STUDENTS_QUERY_KEY, (old) =>
        old?.map((s) => (idSet.has(s.id) ? { ...s, active } : s))
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(STUDENTS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: STUDENTS_QUERY_KEY });
    },
  });
}
