"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

const TABLE_TO_QUERY_KEYS: Record<string, readonly (readonly string[])[]> = {
  admin_todos: [["todos"], ["team-workspace"]],
  admin_todo_subtasks: [["todos"], ["team-workspace"]],
  team_general_subtask_progress: [["todos"], ["team-workspace"]],
  team_settings: [["team-settings"], ["teams"], ["team-me"], ["team-workspace"]],
  teams: [["teams"], ["team-me"], ["team-workspace"], ["team-settings"], ["users"]],
  team_leaders: [["teams"], ["team-me"], ["users"], ["team-workspace"]],
  students: [["students"], ["team-me"], ["team-workspace"], ["teams"]],
  calendar_events: [["calendar"], ["programmes"]],
  programmes: [["programmes"], ["calendar"], ["team-workspace"]],
  programme_roles: [["programmes"], ["team-workspace"]],
  attendance_sessions: [["attendance"], ["team-workspace"], ["teams"], ["students"]],
  attendance_records: [["attendance"], ["team-workspace"], ["teams"], ["students"]],
  samajam_settings: [["settings"], ["teams"]],
};

export function RealtimeSyncBridge() {
  const queryClient = useQueryClient();
  const pendingKeysRef = useRef<Map<string, readonly string[]>>(new Map());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;
    let disposed = false;

    const scheduleInvalidation = (table: string) => {
      const keys = TABLE_TO_QUERY_KEYS[table];
      if (!keys) return;

      for (const key of keys) {
        pendingKeysRef.current.set(key.join(":"), key);
      }

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        const toInvalidate = Array.from(pendingKeysRef.current.values());
        pendingKeysRef.current.clear();
        for (const queryKey of toInvalidate) {
          queryClient.invalidateQueries({ queryKey });
        }
      }, 120);
    };

    const startChannel = () => {
      if (disposed || activeChannel) return;
      activeChannel = supabase
        .channel("samajam-realtime-sync")
        .on(
          "postgres_changes",
          { event: "*", schema: "public" },
          (payload) => {
            if (payload.table) {
              scheduleInvalidation(payload.table);
            }
          }
        )
        .subscribe();
    };

    const stopChannel = () => {
      if (activeChannel) {
        supabase.removeChannel(activeChannel);
        activeChannel = null;
      }
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!disposed && data.session) {
          startChannel();
        }
      })
      .catch(() => {});

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        startChannel();
      } else {
        stopChannel();
      }
    });

    return () => {
      disposed = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      subscription.unsubscribe();
      stopChannel();
    };
  }, [queryClient]);

  return null;
}
