"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  AdminTodoTask,
  TodoCategory,
  TodoPriority,
  TodoSubtask,
} from "@/lib/admin-todos-mock-data";

export const TODOS_QUERY_KEY = ["todos"] as const;

export function getTodosQueryKey(teamId?: string) {
  return teamId ? (["todos", teamId] as const) : TODOS_QUERY_KEY;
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

async function fetchTodos(teamId?: string): Promise<AdminTodoTask[]> {
  const url = teamId
    ? `/api/todos?teamId=${encodeURIComponent(teamId)}`
    : "/api/todos";
  const res = await fetch(url, { method: "GET" });
  const data = await parseJsonOrThrow<{ todos: AdminTodoTask[] }>(res);
  return data.todos;
}

export function useTodosQuery(teamId?: string) {
  return useQuery({
    queryKey: getTodosQueryKey(teamId),
    queryFn: () => fetchTodos(teamId),
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateTodoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      title: string;
      description?: string;
      category: TodoCategory;
      teamId: string;
      priority: TodoPriority;
      dueDate: string;
      leadAssigneeId: string;
      subtasks: string[];
    }) => {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{
        todo: AdminTodoTask;
        todos?: AdminTodoTask[];
      }>(res);
    },
    onSuccess: ({ todo, todos }) => {
      const added = todos && todos.length > 0 ? todos : [todo];
      queryClient.setQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY, (old) =>
        old ? [...added, ...old] : added
      );
      queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
    },
  });
}

export function useUpdateTodoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      id: string;
      dueDate?: string;
      teamId?: string;
      priority?: TodoPriority;
      title?: string;
      description?: string;
      category?: TodoCategory;
      leadAssigneeId?: string;
    }) => {
      const res = await fetch("/api/todos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return parseJsonOrThrow<{ todo: AdminTodoTask }>(res);
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: TODOS_QUERY_KEY });
      const previous = queryClient.getQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY);
      queryClient.setQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY, (old) =>
        old?.map((t) => (t.id === payload.id ? { ...t, ...payload } : t))
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(TODOS_QUERY_KEY, context.previous);
      }
    },
    onSuccess: ({ todo }) => {
      queryClient.setQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY, (old) =>
        old?.map((t) => (t.id === todo.id ? todo : t))
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
    },
  });
}

export function useDeleteTodoMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (todoId: string) => {
      const res = await fetch(`/api/todos?id=${encodeURIComponent(todoId)}`, {
        method: "DELETE",
      });
      return parseJsonOrThrow<{ ok: boolean; id: string }>(res);
    },
    onMutate: async (todoId) => {
      await queryClient.cancelQueries({ queryKey: TODOS_QUERY_KEY });
      const previous = queryClient.getQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY);
      queryClient.setQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY, (old) =>
        old?.filter((t) => t.id !== todoId)
      );
      return { previous };
    },
    onError: (_err, _todoId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(TODOS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
    },
  });
}

export function useToggleSubtaskMutation(teamId?: string) {
  const queryClient = useQueryClient();
  const queryKey = getTodosQueryKey(teamId);

  return useMutation({
    mutationFn: async (payload: {
      todoId: string;
      subtaskId: string;
      done: boolean;
    }) => {
      const res = await fetch("/api/todos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_subtask",
          subtaskId: payload.subtaskId,
          done: payload.done,
          teamId,
        }),
      });
      return parseJsonOrThrow<{ ok: boolean }>(res);
    },
    onMutate: async ({ todoId, subtaskId, done }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<AdminTodoTask[]>(queryKey);
      queryClient.setQueryData<AdminTodoTask[]>(queryKey, (old) =>
        old?.map((t) =>
          t.id === todoId
            ? {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id === subtaskId ? { ...s, done } : s
                ),
              }
            : t
        )
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
    },
  });
}

export function useAddSubtaskMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      todoId: string;
      title: string;
      assigneeId?: string;
    }) => {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add_subtask", ...payload }),
      });
      return parseJsonOrThrow<{ subtask: TodoSubtask }>(res);
    },
    onSuccess: ({ subtask }, { todoId }) => {
      queryClient.setQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY, (old) =>
        old?.map((t) =>
          t.id === todoId ? { ...t, subtasks: [...t.subtasks, subtask] } : t
        )
      );
      queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
    },
  });
}

export function useDeleteSubtaskMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { todoId: string; subtaskId: string }) => {
      const res = await fetch(
        `/api/todos?subtaskId=${encodeURIComponent(payload.subtaskId)}`,
        { method: "DELETE" }
      );
      return parseJsonOrThrow<{ ok: boolean }>(res);
    },
    onMutate: async ({ todoId, subtaskId }) => {
      await queryClient.cancelQueries({ queryKey: TODOS_QUERY_KEY });
      const previous = queryClient.getQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY);
      queryClient.setQueryData<AdminTodoTask[]>(TODOS_QUERY_KEY, (old) =>
        old?.map((t) =>
          t.id === todoId
            ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
            : t
        )
      );
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(TODOS_QUERY_KEY, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
    },
  });
}

export function useMarkAllSubtasksDoneMutation(teamId?: string) {
  const queryClient = useQueryClient();
  const queryKey = getTodosQueryKey(teamId);

  return useMutation({
    mutationFn: async (todoId: string) => {
      const res = await fetch("/api/todos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_done", todoId, teamId }),
      });
      return parseJsonOrThrow<{ ok: boolean }>(res);
    },
    onMutate: async (todoId) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<AdminTodoTask[]>(queryKey);
      queryClient.setQueryData<AdminTodoTask[]>(queryKey, (old) =>
        old?.map((t) =>
          t.id === todoId
            ? { ...t, subtasks: t.subtasks.map((s) => ({ ...s, done: true })) }
            : t
        )
      );
      return { previous };
    },
    onError: (_err, _todoId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TODOS_QUERY_KEY });
    },
  });
}
