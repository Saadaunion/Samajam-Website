"use client";

import React, { useMemo, useState } from "react";
import {
  TODO_TEAM_META,
  deriveTaskStatus,
  type AdminTodoTask,
} from "@/lib/admin-todos-mock-data";

interface TodoCurvedTimelineProps {
  tasks: AdminTodoTask[];
  onOpenTask: (task: AdminTodoTask) => void;
  teamMetaMap?: Record<
    string,
    { name: string; shortName: string; dotClass: string; colorHex?: string }
  >;
}

type TimelineRange = "day" | "week" | "month";

interface TimelineSection {
  id: string;
  label: string;
  items: AdminTodoTask[];
}

export function TodoCurvedTimeline({
  tasks,
  onOpenTask,
  teamMetaMap,
}: TodoCurvedTimelineProps) {
  const [range, setRange] = useState<TimelineRange>("week");
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);

  const sections = useMemo<TimelineSection[]>(() => {
    if (range === "day") {
      const todayItems = tasks.filter((t) => t.dueDate === "2026-12-08");
      const tomorrowItems = tasks.filter((t) => t.dueDate === "2026-12-09");
      return [
        { id: "today", label: "Today · Tue Dec 08", items: todayItems },
        { id: "tomorrow", label: "Tomorrow · Wed Dec 09", items: tomorrowItems },
      ].filter((s) => s.items.length > 0);
    }

    if (range === "week") {
      const todayItems = tasks.filter((t) => t.dueDate === "2026-12-08");
      const midWeekItems = tasks.filter(
        (t) => t.dueDate > "2026-12-08" && t.dueDate < "2026-12-15"
      );
      const nextTueItems = tasks.filter((t) => t.dueDate >= "2026-12-15");
      return [
        { id: "today", label: "Today · Dec 08", items: todayItems },
        { id: "midweek", label: "This Week", items: midWeekItems },
        { id: "next-tue", label: "Upcoming Tuesdays", items: nextTueItems },
      ].filter((s) => s.items.length > 0);
    }

    // month view
    const activeDec = tasks.filter((t) => deriveTaskStatus(t.subtasks) !== "completed");
    const completedItems = tasks.filter(
      (t) => deriveTaskStatus(t.subtasks) === "completed"
    );
    const earlyDec = activeDec.filter((t) => t.dueDate <= "2026-12-12");
    const lateDec = activeDec.filter((t) => t.dueDate > "2026-12-12");
    return [
      { id: "early", label: "Dec 08 – Dec 12", items: earlyDec },
      { id: "late", label: "Dec 15 – Dec 31", items: lateDec },
      { id: "done", label: "Completed", items: completedItems },
    ].filter((s) => s.items.length > 0);
  }, [tasks, range]);

  return (
    <div className="rounded-[22px] border border-slate-200/80 bg-white p-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-slate-900">
            Timeline
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Curved Samajam action schedule · Click any task to open details
          </p>
        </div>

        <div
          role="group"
          aria-label="Timeline horizon"
          className="inline-flex items-center rounded-xl bg-slate-100 p-0.5"
        >
          {(["day", "week", "month"] as const).map((opt) => {
            const active = range === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onClick={() => setRange(opt)}
                className={`rounded-[10px] px-3 py-1 text-xs font-medium capitalize transition ${
                  active
                    ? "bg-white font-semibold text-slate-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Curved Branching Timeline Rows */}
      {sections.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-500">
          No tasks scheduled inside this {range} window.
        </p>
      ) : (
        <div className="mt-1">
          {sections.map((sec, secIdx) => {
            const isLastSection = secIdx === sections.length - 1;
            return (
              <div key={sec.id}>
                {/* Date Group Header Row */}
                <div className="flex h-9 items-center">
                  <div className="relative h-9 w-8 shrink-0">
                    <svg
                      viewBox="0 0 32 36"
                      className="h-full w-full"
                      aria-hidden="true"
                    >
                      {secIdx > 0 && (
                        <path
                          d="M 8 0 L 8 18"
                          fill="none"
                          stroke="#CBD5E1"
                          strokeWidth="1.25"
                        />
                      )}
                      {sec.items.length > 0 && (
                        <path
                          d="M 8 18 C 8 28, 22 26, 22 36"
                          fill="none"
                          stroke="#CBD5E1"
                          strokeWidth="1.25"
                        />
                      )}
                    </svg>
                    <span
                      aria-hidden="true"
                      className="absolute left-[8px] top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-400"
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-900">
                    {sec.label}
                  </span>
                </div>

                {/* Indented Child Task Items */}
                <div>
                  {sec.items.map((task, itemIdx) => {
                    const isHovered = hoveredTaskId === task.id;
                    const isLastItem = itemIdx === sec.items.length - 1;
                    const teamMeta = (teamMetaMap ?? TODO_TEAM_META)[task.teamId];
                    const doneCount = task.subtasks.filter((s) => s.done).length;

                    return (
                      <div key={task.id} className="flex h-11 items-center">
                        <div className="relative h-11 w-8 shrink-0">
                          <svg
                            viewBox="0 0 32 44"
                            className="h-full w-full"
                            aria-hidden="true"
                          >
                            {/* Incoming vertical line */}
                            <path
                              d="M 22 0 L 22 22"
                              fill="none"
                              stroke={isHovered ? "#2563EB" : "#CBD5E1"}
                              strokeWidth={isHovered ? "1.5" : "1.25"}
                            />
                            {/* Outgoing line: straight to next sibling OR S-curve back to main spine */}
                            {!isLastItem ? (
                              <path
                                d="M 22 22 L 22 44"
                                fill="none"
                                stroke="#CBD5E1"
                                strokeWidth="1.25"
                              />
                            ) : !isLastSection ? (
                              <path
                                d="M 22 22 C 22 33, 8 33, 8 44"
                                fill="none"
                                stroke="#CBD5E1"
                                strokeWidth="1.25"
                              />
                            ) : null}
                          </svg>
                          <span
                            aria-hidden="true"
                            className={`absolute left-[22px] top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition ${
                              isHovered
                                ? "bg-[#2563EB] shadow-[0_0_8px_rgba(37,99,235,0.7)]"
                                : "bg-slate-400/80"
                            }`}
                          />
                        </div>

                        <button
                          type="button"
                          onMouseEnter={() => setHoveredTaskId(task.id)}
                          onMouseLeave={() => setHoveredTaskId(null)}
                          onFocus={() => setHoveredTaskId(task.id)}
                          onBlur={() => setHoveredTaskId(null)}
                          onClick={() => onOpenTask(task)}
                          className={`flex flex-1 items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition ${
                            isHovered
                              ? "bg-slate-100/95 text-slate-950"
                              : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {teamMeta && (
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${teamMeta.dotClass}`}
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={`truncate text-[13px] ${
                                isHovered ? "font-semibold" : "font-medium"
                              }`}
                            >
                              {task.title}
                            </span>
                          </span>

                          <span className="flex shrink-0 items-center gap-2.5 text-xs tabular-nums">
                            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80">
                              {doneCount}/{task.subtasks.length}
                            </span>
                            <span className="hidden text-[11px] text-slate-400 sm:inline">
                              {task.timelineTimeLabel}
                            </span>
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
