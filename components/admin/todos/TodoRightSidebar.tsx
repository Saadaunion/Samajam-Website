"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  TODO_CATEGORY_META,
  TODO_TEAM_META,
  deriveTaskStatus,
  type AdminTodoTask,
  type TodoCategory,
  type TodoPriority,
  type TodoStatus,
} from "@/lib/admin-todos-mock-data";

interface TodoRightSidebarProps {
  allTasks: AdminTodoTask[];
  visibleTasks: AdminTodoTask[];
  search: string;
  onSearchChange: (val: string) => void;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  statusFilter: "all" | TodoStatus;
  onStatusFilterChange: (val: "all" | TodoStatus) => void;
  categoryFilter: "all" | TodoCategory;
  onCategoryFilterChange: (val: "all" | TodoCategory) => void;
  teamFilter: string;
  onTeamFilterChange: (val: string) => void;
  priorityFilter: "all" | TodoPriority;
  onPriorityFilterChange: (val: "all" | TodoPriority) => void;
  onResetFilters: () => void;
  /** Hides the team-scope pills when the workspace is already team-scoped. */
  showTeamFilter?: boolean;
  teamMetaMap?: Record<
    string,
    { name: string; shortName: string; dotClass: string; colorHex?: string }
  >;
}

const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS_MIN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const TODAY_FIXED = "2026-12-08";

function toYMD(year: number, month: number, day: number): string {
  const dt = new Date(Date.UTC(year, month, day));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function TodoRightSidebar({
  allTasks,
  visibleTasks,
  search,
  onSearchChange,
  selectedDate,
  onSelectDate,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  teamFilter,
  onTeamFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  onResetFilters,
  showTeamFilter = true,
  teamMetaMap,
}: TodoRightSidebarProps) {
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11); // December 2026

  const dueDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const t of allTasks) {
      set.add(t.dueDate);
    }
    return set;
  }, [allTasks]);

  const calendarCells = useMemo(() => {
    const first = new Date(Date.UTC(viewYear, viewMonth, 1));
    const offset = first.getUTCDay();
    const start = new Date(Date.UTC(viewYear, viewMonth, 1 - offset));
    const out: {
      iso: string;
      day: number;
      inMonth: boolean;
      isTuesday: boolean;
      hasTask: boolean;
    }[] = [];

    for (let i = 0; i < 42; i++) {
      const dt = new Date(start.getTime());
      dt.setUTCDate(start.getUTCDate() + i);
      const cy = dt.getUTCFullYear();
      const cm = dt.getUTCMonth();
      const cd = dt.getUTCDate();
      const iso = toYMD(cy, cm, cd);
      out.push({
        iso,
        day: cd,
        inMonth: cy === viewYear && cm === viewMonth,
        isTuesday: dt.getUTCDay() === 2,
        hasTask: dueDateSet.has(iso),
      });
    }
    return out;
  }, [viewYear, viewMonth, dueDateSet]);

  const stepMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  };

  const statusCounts = useMemo(() => {
    let upcoming = 0;
    let inProgress = 0;
    let completed = 0;
    for (const t of allTasks) {
      const st = deriveTaskStatus(t.subtasks);
      if (st === "upcoming") upcoming += 1;
      else if (st === "in-progress") inProgress += 1;
      else completed += 1;
    }
    return { all: allTasks.length, upcoming, inProgress, completed };
  }, [allTasks]);

  const subtaskSummary = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const t of visibleTasks) {
      for (const s of t.subtasks) {
        total += 1;
        if (s.done) done += 1;
      }
    }
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { done, total, pct };
  }, [visibleTasks]);

  const hasActiveFilter =
    Boolean(search.trim()) ||
    Boolean(selectedDate) ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    teamFilter !== "all" ||
    priorityFilter !== "all";

  return (
    <aside
      aria-label="Task calendar and filters"
      className="flex flex-col border-t border-slate-200/80 bg-slate-50/45 p-5 xl:border-t-0 xl:border-l xl:border-slate-200/80"
    >
      {/* 1. Simple Mini Calendar */}
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {MONTHS_FULL[viewMonth]} {viewYear}
            </p>
            <p className="text-[11px] text-slate-400">
              Click a date to filter tasks
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous calendar month"
              className="flex h-7 w-7 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next calendar month"
              className="flex h-7 w-7 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs">
          <div className="mb-1 grid grid-cols-7 text-center">
            {WEEKDAYS_MIN.map((d, idx) => (
              <span
                key={d}
                className={`py-1 text-[10px] font-semibold ${
                  idx === 2 ? "text-[#234B84]" : "text-slate-400"
                }`}
              >
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1">
            {calendarCells.map((cell) => {
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === TODAY_FIXED;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() =>
                    onSelectDate(isSelected ? "" : cell.iso)
                  }
                  aria-pressed={isSelected}
                  aria-label={`Filter due date ${cell.iso}`}
                  className={`relative mx-auto flex h-7 w-7 items-center justify-center rounded-lg text-[11px] transition ${
                    isSelected
                      ? "bg-[#12161E] font-semibold text-white shadow-2xs"
                      : isToday
                      ? "bg-sky-50 font-semibold text-[#234B84] ring-1 ring-sky-300"
                      : cell.inMonth && cell.isTuesday
                      ? "bg-sky-50/55 font-semibold text-[#234B84] hover:bg-sky-100"
                      : cell.inMonth
                      ? "font-medium text-slate-700 hover:bg-slate-100"
                      : "text-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span>{cell.day}</span>
                  {cell.hasTask && (
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-0.5 h-1 w-1 rounded-full ${
                        isSelected ? "bg-sky-400" : "bg-[#2563EB]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {selectedDate && (
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px]">
              <span className="font-medium text-slate-600 tabular-nums">
                Due: <strong className="text-slate-900">{selectedDate}</strong>
              </span>
              <button
                type="button"
                onClick={() => onSelectDate("")}
                className="font-semibold text-[#234B84] hover:underline"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Search & Filters */}
      <div className="mt-5 divide-y divide-slate-200/75 border-t border-slate-200/80">
        {/* Search */}
        <div className="py-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Filters
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#234B84] hover:underline"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tasks or subtasks..."
              aria-label="Search admin tasks"
              className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
        </div>

        {/* Status Filter */}
        <div className="py-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Status
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: "all", label: "All", count: statusCounts.all },
                {
                  id: "in-progress",
                  label: "In progress",
                  count: statusCounts.inProgress,
                },
                { id: "upcoming", label: "Upcoming", count: statusCounts.upcoming },
                { id: "completed", label: "Completed", count: statusCounts.completed },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onStatusFilterChange(opt.id)}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition ${
                    active
                      ? "bg-[#12161E] font-semibold text-white shadow-2xs"
                      : "border border-slate-200/80 bg-white font-medium text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      active ? "text-sky-300" : "text-slate-400"
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Filter */}
        <div className="py-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Category
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onCategoryFilterChange("all")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                categoryFilter === "all"
                  ? "bg-[#12161E] text-white"
                  : "border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              All
            </button>
            {(Object.keys(TODO_CATEGORY_META) as TodoCategory[]).map((cat) => {
              const meta = TODO_CATEGORY_META[cat];
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    onCategoryFilterChange(active ? "all" : cat)
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? "bg-[#12161E] text-white"
                      : "border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                    aria-hidden="true"
                  />
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Team Scope Filter */}
        {showTeamFilter && (
          <div className="py-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Team Scope
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onTeamFilterChange("all")}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  teamFilter === "all"
                    ? "bg-[#12161E] text-white"
                    : "border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                All Teams
              </button>
              {Object.entries(teamMetaMap ?? TODO_TEAM_META).map(([tid, meta]) => {
                const active = teamFilter === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => onTeamFilterChange(active ? "all" : tid)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? "bg-[#12161E] text-white"
                        : "border border-slate-200/90 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                      style={
                        "colorHex" in meta && typeof meta.colorHex === "string"
                          ? { backgroundColor: meta.colorHex }
                          : undefined
                      }
                      aria-hidden="true"
                    />
                    {meta.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Priority Filter */}
        <div className="py-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Priority
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {(["all", "high", "medium", "low"] as const).map((p) => {
              const active = priorityFilter === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPriorityFilterChange(p)}
                  className={`rounded-xl py-1 text-[11px] font-medium capitalize transition ${
                    active
                      ? "bg-[#12161E] font-semibold text-white"
                      : "border border-slate-200/80 bg-white text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Subtask Completion Meter */}
      <div className="mt-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800">
            Subtasks Done
          </span>
          <span className="font-semibold tabular-nums text-[#234B84]">
            {subtaskSummary.done}/{subtaskSummary.total} ({subtaskSummary.pct}%)
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#234B84] to-[#4BA5E2] transition-all duration-300"
            style={{ width: `${Math.max(4, subtaskSummary.pct)}%` }}
          />
        </div>
      </div>
    </aside>
  );
}
