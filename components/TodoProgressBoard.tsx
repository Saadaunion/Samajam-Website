"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Code2,
  Copy,
  Filter,
  HelpCircle,
  Layers,
  ListChecks,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  OPEN_QUESTIONS,
  ROADMAP_MILESTONES,
  TODO_ITEMS,
  TODO_SECTIONS,
  type TodoRole,
} from "@/lib/todo-data";

type StatusFilter = "all" | "pending" | "completed";
type RoleFilter = "All" | TodoRole;

const ROLE_OPTIONS: RoleFilter[] = [
  "All",
  "Setup",
  "Main Admin",
  "Team Leader",
  "Student",
  "Backend",
];

function roleBadgeClass(role: TodoRole): string {
  switch (role) {
    case "Setup":
      return "bg-slate-100 text-slate-700 ring-slate-200";
    case "Main Admin":
      return "bg-teal-50 text-teal-700 ring-teal-200";
    case "Team Leader":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "Student":
      return "bg-indigo-50 text-indigo-700 ring-indigo-200";
    case "Backend":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }
}

export function TodoProgressBoard() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("All");
  const [roadmapFilter, setRoadmapFilter] = useState<number | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<
    Record<string, boolean>
  >({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = TODO_ITEMS.length;
    const completed = TODO_ITEMS.filter((item) => item.done).length;
    const remaining = total - completed;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

    const completedSections = TODO_SECTIONS.filter((sec) => {
      const items = TODO_ITEMS.filter((i) => i.sectionId === sec.id);
      return items.length > 0 && items.every((i) => i.done);
    }).length;

    return {
      total,
      completed,
      remaining,
      pct,
      completedSections,
      totalSections: TODO_SECTIONS.length,
    };
  }, []);

  const roadmapStats = useMemo(() => {
    return ROADMAP_MILESTONES.map((m) => {
      const items = TODO_ITEMS.filter((i) => i.roadmapStep === m.step);
      const done = items.filter((i) => i.done).length;
      const total = items.length;
      const pct = total === 0 ? 0 : Math.round((done / total) * 100);
      return { ...m, done, total, pct };
    });
  }, []);

  const filteredSections = useMemo(() => {
    const query = search.trim().toLowerCase();

    return TODO_SECTIONS.map((section) => {
      const allSectionItems = TODO_ITEMS.filter(
        (item) => item.sectionId === section.id
      );
      const doneCount = allSectionItems.filter((item) => item.done).length;

      const visibleItems = allSectionItems.filter((item) => {
        if (statusFilter === "completed" && !item.done) return false;
        if (statusFilter === "pending" && item.done) return false;
        if (roleFilter !== "All" && item.role !== roleFilter) return false;
        if (roadmapFilter !== null && item.roadmapStep !== roadmapFilter)
          return false;
        if (query) {
          const haystack =
            `${item.id} ${item.title} ${item.description} ${item.role}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      });

      return {
        section,
        allCount: allSectionItems.length,
        doneCount,
        visibleItems,
      };
    }).filter((group) => group.visibleItems.length > 0);
  }, [search, statusFilter, roleFilter, roadmapFilter]);

  const totalVisibleItems = useMemo(
    () =>
      filteredSections.reduce((sum, g) => sum + g.visibleItems.length, 0),
    [filteredSections]
  );

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "all" ||
    roleFilter !== "All" ||
    roadmapFilter !== null;

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setRoleFilter("All");
    setRoadmapFilter(null);
  }

  function toggleSection(sectionId: string) {
    setCollapsedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  }

  function setAllCollapsed(collapsed: boolean) {
    const next: Record<string, boolean> = {};
    for (const sec of TODO_SECTIONS) {
      next[sec.id] = collapsed;
    }
    setCollapsedSections(next);
  }

  async function handleCopyId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1600);
    } catch {
      // Clipboard unavailable in restricted context
    }
  }

  const allCurrentlyCollapsed =
    filteredSections.length > 0 &&
    filteredSections.every((g) => collapsedSections[g.section.id]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Top Hero & Overall Progress */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-200">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Kuttikal Samajam • Build Progress Tracker
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Login UI
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    Open Admin Panel
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/team"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#234B84] px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-[#1c3d6b]"
                  >
                    Open Team Admin
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                System Requirements &amp; Todo Checklist
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                Live implementation tracker derived from{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                  Systemrequirment.md
                </code>
                . Each tick reflects{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-teal-700">
                  done: true
                </code>{" "}
                in{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
                  lib/todo-data.ts
                </code>{" "}
                so you can track real code progress as each feature is built.
              </p>
            </div>

            {/* Progress Percentage Card */}
            <div className="w-full lg:w-80 shrink-0 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Overall Completion
                </span>
                <span className="font-mono text-2xl font-bold tabular-nums text-teal-700">
                  {stats.pct}%
                </span>
              </div>
              <div
                className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-valuenow={stats.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall build completion"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all duration-300"
                  style={{ width: `${stats.pct}%` }}
                />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-white px-2 py-1.5 ring-1 ring-slate-200/80">
                  <div className="font-mono text-base font-bold tabular-nums text-emerald-600">
                    {stats.completed}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Ticked
                  </div>
                </div>
                <div className="rounded-lg bg-white px-2 py-1.5 ring-1 ring-slate-200/80">
                  <div className="font-mono text-base font-bold tabular-nums text-amber-600">
                    {stats.remaining}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Remaining
                  </div>
                </div>
                <div className="rounded-lg bg-white px-2 py-1.5 ring-1 ring-slate-200/80">
                  <div className="font-mono text-base font-bold tabular-nums text-slate-800">
                    {stats.total}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Total Tasks
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Code-tick instruction bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200/80 bg-teal-50/60 px-4 py-2.5 text-xs text-teal-900">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
              <span>
                <strong>Code-synced ticks:</strong> After completing a task,
                update its entry to{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-teal-800 ring-1 ring-teal-200">
                  done: true
                </code>{" "}
                in{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-teal-800 ring-1 ring-teal-200">
                  lib/todo-data.ts
                </code>
                .
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium text-teal-700 tabular-nums">
              {stats.completedSections}/{stats.totalSections} modules complete
            </span>
          </div>
        </section>

        {/* 7-Step Roadmap Strip */}
        <section aria-labelledby="roadmap-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="roadmap-heading"
              className="flex items-center gap-2 text-sm font-semibold text-slate-800"
            >
              <Layers className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Roadmap Milestones (Section 9)
            </h2>
            {roadmapFilter !== null && (
              <button
                type="button"
                onClick={() => setRoadmapFilter(null)}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear milestone filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {roadmapStats.map((m) => {
              const isSelected = roadmapFilter === m.step;
              const isDone = m.total > 0 && m.done === m.total;
              return (
                <button
                  key={m.step}
                  type="button"
                  onClick={() =>
                    setRoadmapFilter((prev) =>
                      prev === m.step ? null : m.step
                    )
                  }
                  aria-pressed={isSelected}
                  className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? "border-teal-600 bg-teal-50/80 ring-2 ring-teal-600/20"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                        isDone
                          ? "bg-emerald-100 text-emerald-700"
                          : isSelected
                          ? "bg-teal-700 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {m.step}
                    </span>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-500">
                      {m.done}/{m.total}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-slate-800">
                    {m.title}
                  </p>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isDone ? "bg-emerald-500" : "bg-teal-600"
                      }`}
                      style={{ width: `${m.pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Search & Filter Toolbar */}
        <section
          aria-label="Filter tasks"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ID (e.g. CAL-04), feature, or role..."
                aria-label="Search todo tasks"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            {/* Status segmented filter + collapse toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                role="group"
                aria-label="Filter by completion status"
              >
                {(
                  [
                    { key: "all", label: `All (${stats.total})` },
                    { key: "pending", label: `Pending (${stats.remaining})` },
                    { key: "completed", label: `Ticked (${stats.completed})` },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      aria-pressed={active}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setAllCollapsed(!allCurrentlyCollapsed)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {allCurrentlyCollapsed ? "Expand All" : "Collapse All"}
              </button>
            </div>
          </div>

          {/* Role Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
            <span className="inline-flex items-center gap-1 mr-1 text-xs font-medium text-slate-500">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              Role:
            </span>
            {ROLE_OPTIONS.map((role) => {
              const active = roleFilter === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
                  aria-pressed={active}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-teal-700 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                  }`}
                >
                  {role === "All" ? "All Roles" : role}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reset ({totalVisibleItems} shown)
              </button>
            )}
          </div>
        </section>

        {/* Grouped Todo Checklist */}
        <section aria-labelledby="checklist-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2
              id="checklist-heading"
              className="flex items-center gap-2 text-sm font-semibold text-slate-800"
            >
              <ListChecks className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Feature &amp; Page Checklist
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              Showing {totalVisibleItems} of {stats.total} tasks
            </span>
          </div>

          {filteredSections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                No tasks match your current filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSections.map(
                ({ section, allCount, doneCount, visibleItems }) => {
                  const isCollapsed = !!collapsedSections[section.id];
                  const secPct =
                    allCount === 0
                      ? 0
                      : Math.round((doneCount / allCount) * 100);
                  const secComplete = allCount > 0 && doneCount === allCount;

                  return (
                    <article
                      key={section.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
                    >
                      {/* Section Header */}
                      <button
                        type="button"
                        onClick={() => toggleSection(section.id)}
                        aria-expanded={!isCollapsed}
                        className="flex w-full items-start justify-between gap-4 bg-slate-50/70 px-5 py-4 text-left hover:bg-slate-100/70 transition"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="mt-0.5 text-slate-400">
                            {isCollapsed ? (
                              <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold text-slate-900">
                                {section.title}
                              </h3>
                              <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                                Roadmap #{section.roadmapStep}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600">
                              {section.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                              secComplete
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200/80 text-slate-700"
                            }`}
                          >
                            {doneCount}/{allCount}
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full transition-all ${
                                secComplete ? "bg-emerald-500" : "bg-teal-600"
                              }`}
                              style={{ width: `${secPct}%` }}
                            />
                          </div>
                        </div>
                      </button>

                      {/* Task Rows */}
                      {!isCollapsed && (
                        <ul className="divide-y divide-slate-100">
                          {visibleItems.map((item) => {
                            const isCopied = copiedId === item.id;
                            return (
                              <li
                                key={item.id}
                                className={`flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                                  item.done ? "bg-emerald-50/20" : "bg-white"
                                }`}
                              >
                                <div className="flex items-start gap-3 min-w-0">
                                  <span className="mt-0.5 shrink-0">
                                    {item.done ? (
                                      <CheckCircle2
                                        className="h-5 w-5 text-emerald-600"
                                        aria-label="Completed in code"
                                      />
                                    ) : (
                                      <Circle
                                        className="h-5 w-5 text-slate-300"
                                        aria-label="Pending"
                                      />
                                    )}
                                  </span>

                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleCopyId(item.id)}
                                        title="Copy task ID"
                                        className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                                      >
                                        {item.id}
                                        {isCopied ? (
                                          <Check
                                            className="h-3 w-3 text-emerald-600"
                                            aria-hidden="true"
                                          />
                                        ) : (
                                          <Copy
                                            className="h-2.5 w-2.5 text-slate-400"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </button>
                                      <span
                                        className={`text-sm font-semibold ${
                                          item.done
                                            ? "line-through text-slate-400"
                                            : "text-slate-900"
                                        }`}
                                      >
                                        {item.title}
                                      </span>
                                    </div>
                                    <p
                                      className={`text-xs leading-relaxed ${
                                        item.done
                                          ? "text-slate-400"
                                          : "text-slate-600"
                                      }`}
                                    >
                                      {item.description}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${roleBadgeClass(
                                      item.role
                                    )}`}
                                  >
                                    {item.role}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                      item.done
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {item.done ? "Done" : "Pending"}
                                  </span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </article>
                  );
                }
              )}
            </div>
          )}
        </section>

        {/* Open Questions Reference (Section 8) */}
        <section
          aria-labelledby="questions-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <h2
              id="questions-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Open Questions from Systemrequirment.md (Section 8)
            </h2>
          </div>
          <ul className="mt-4 divide-y divide-slate-100">
            {OPEN_QUESTIONS.map((q) => (
              <li
                key={q.id}
                className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <p className="text-sm font-medium text-slate-800">
                  <span className="mr-2 font-mono text-xs text-slate-400">
                    Q{q.id}.
                  </span>
                  {q.question}
                </p>
                <span className="shrink-0 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200/80">
                  {q.currentDefault}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
