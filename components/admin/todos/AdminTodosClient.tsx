"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  ListChecks,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import {
  TodoChecklistCard,
  type TodoTeamMetaEntry,
} from "@/components/admin/todos/TodoChecklistCard";
import { TodoCurvedTimeline } from "@/components/admin/todos/TodoCurvedTimeline";
import { TodoRightSidebar } from "@/components/admin/todos/TodoRightSidebar";
import {
  TODO_ASSIGNEES,
  TODO_CATEGORY_META,
  deriveTaskStatus,
  getAssigneeById,
  type AdminTodoTask,
  type TodoCategory,
  type TodoPriority,
  type TodoStatus,
} from "@/lib/admin-todos-mock-data";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import {
  useAddSubtaskMutation,
  useCreateTodoMutation,
  useDeleteSubtaskMutation,
  useDeleteTodoMutation,
  useMarkAllSubtasksDoneMutation,
  useTodosQuery,
  useToggleSubtaskMutation,
  useUpdateTodoMutation,
} from "@/lib/hooks/useTodos";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatShortDue(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "Dec 08";
  return `${MONTHS_SHORT[m - 1] ?? "Dec"} ${String(d).padStart(2, "0")}`;
}

export function AdminTodosClient() {
  const {
    data: tasks = [],
    isLoading,
    isFetching,
    isError,
    error: queryError,
    refetch,
  } = useTodosQuery();
  const { data: teamsData } = useTeamsQuery();

  const createTodoMutation = useCreateTodoMutation();
  const updateTodoMutation = useUpdateTodoMutation();
  const deleteTodoMutation = useDeleteTodoMutation();
  const toggleSubtaskMutation = useToggleSubtaskMutation();
  const addSubtaskMutation = useAddSubtaskMutation();
  const deleteSubtaskMutation = useDeleteSubtaskMutation();
  const markAllDoneMutation = useMarkAllSubtasksDoneMutation();

  const dynamicTeams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);
  const dynamicLeaders = useMemo(
    () => teamsData?.leaders ?? [],
    [teamsData?.leaders]
  );

  const teamMetaMap = useMemo<Record<string, TodoTeamMetaEntry>>(() => {
    const map: Record<string, TodoTeamMetaEntry> = {};
    for (const t of dynamicTeams) {
      map[t.id] = {
        name: t.name,
        shortName: t.shortName,
        dotClass: getTeamDotClass(t.color),
        colorHex: getTeamColorHex(t.color),
      };
    }
    return map;
  }, [dynamicTeams]);

  const cardTeamMetaMap = useMemo<Record<string, TodoTeamMetaEntry>>(
    () => ({
      general: {
        name: "General",
        shortName: "General",
        dotClass: "bg-slate-500",
      },
      ...teamMetaMap,
    }),
    [teamMetaMap]
  );

  const [viewMode, setViewMode] = useState<"split" | "cards" | "timeline">(
    "split"
  );
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TodoStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | TodoCategory>(
    "all"
  );
  const [teamFilter, setTeamFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TodoPriority>(
    "all"
  );
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState<TodoCategory>("team-prep");
  const [newTeamId, setNewTeamId] = useState("");
  const [newPriority, setNewPriority] = useState<TodoPriority>("medium");
  const [newLeadId, setNewLeadId] = useState("admin");
  const [newDueDate, setNewDueDate] = useState("2026-12-08");
  const [newSubtasksText, setNewSubtasksText] = useState(
    "Confirm student participants\nPrepare stage script\nNotify parents on channel"
  );

  // Detail modal state
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [newInlineSubtask, setNewInlineSubtask] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const detailTask = useMemo(
    () => tasks.find((t) => t.id === detailTaskId) ?? null,
    [tasks, detailTaskId]
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matched = tasks.filter((t) => {
      if (selectedDate && t.dueDate !== selectedDate) return false;
      if (statusFilter !== "all" && deriveTaskStatus(t.subtasks) !== statusFilter)
        return false;
      if (categoryFilter !== "all" && t.category !== categoryFilter)
        return false;
      if (teamFilter !== "all" && t.teamId !== teamFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter)
        return false;
      if (q) {
        const matchesTitle = t.title.toLowerCase().includes(q);
        const matchesDesc = t.description.toLowerCase().includes(q);
        const matchesSub = t.subtasks.some((s) =>
          s.title.toLowerCase().includes(q)
        );
        if (!matchesTitle && !matchesDesc && !matchesSub) return false;
      }
      return true;
    });

    if (teamFilter === "all" && categoryFilter !== "general") {
      const seenGeneral = new Set<string>();
      return matched.filter((t) => {
        if (t.category !== "general") return true;
        const key = `${t.title.trim().toLowerCase()}::${t.dueDate}`;
        if (seenGeneral.has(key)) return false;
        seenGeneral.add(key);
        return true;
      });
    }

    return matched;
  }, [
    tasks,
    selectedDate,
    statusFilter,
    categoryFilter,
    teamFilter,
    priorityFilter,
    search,
  ]);

  const summaryStats = useMemo(() => {
    let inProgress = 0;
    let totalSub = 0;
    let doneSub = 0;
    for (const t of filteredTasks) {
      if (deriveTaskStatus(t.subtasks) === "in-progress") inProgress += 1;
      for (const s of t.subtasks) {
        totalSub += 1;
        if (s.done) doneSub += 1;
      }
    }
    return { inProgress, totalSub, doneSub };
  }, [filteredTasks]);

  const handleResetFilters = () => {
    setSearch("");
    setSelectedDate("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setTeamFilter("all");
    setPriorityFilter("all");
  };

  const handleSidebarTeamSelect = (id: string) => {
    setTeamFilter(id);
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    const sub = task?.subtasks.find((s) => s.id === subtaskId);
    if (!sub) return;
    try {
      await toggleSubtaskMutation.mutateAsync({
        todoId: taskId,
        subtaskId,
        done: !sub.done,
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update subtask"
      );
    }
  };

  const handleAddInlineSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailTask || !newInlineSubtask.trim()) return;
    const title = newInlineSubtask.trim();
    try {
      await addSubtaskMutation.mutateAsync({
        todoId: detailTask.id,
        title,
        assigneeId: detailTask.leadAssigneeId,
      });
      setNewInlineSubtask("");
      showToast("Added subtask item");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add subtask");
    }
  };

  const handleRemoveSubtask = async (taskId: string, subtaskId: string) => {
    try {
      await deleteSubtaskMutation.mutateAsync({ todoId: taskId, subtaskId });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete subtask"
      );
    }
  };

  const handleMarkAllDone = async (taskId: string) => {
    try {
      await markAllDoneMutation.mutateAsync(taskId);
      showToast("Marked all subtasks completed");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to mark subtasks done"
      );
    }
  };

  const handleUpdateTaskField = async (
    taskId: string,
    patch: Partial<
      Pick<AdminTodoTask, "dueDate" | "dueLabel" | "teamId" | "priority">
    >
  ) => {
    try {
      await updateTodoMutation.mutateAsync({
        id: taskId,
        dueDate: patch.dueDate,
        teamId: patch.teamId,
        priority: patch.priority,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update task");
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTodoMutation.mutateAsync(taskId);
      setDetailTaskId(null);
      showToast("Deleted task");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete task");
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const lines = newSubtasksText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    try {
      const { todo } = await createTodoMutation.mutateAsync({
        title: newTitle.trim(),
        description:
          newDesc.trim() || "Samajam action item assigned to team leaders.",
        category: newCategory,
        teamId:
          newCategory === "general"
            ? "general"
            : newTeamId || dynamicTeams[0]?.id || "",
        priority: newPriority,
        dueDate: newDueDate || "2026-12-08",
        leadAssigneeId: newLeadId,
        subtasks: lines,
      });
      setCreateOpen(false);
      setNewTitle("");
      setNewDesc("");
      showToast(`Created task "${todo.title}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create task");
    }
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/admin/todos");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
      showToast("Copied /admin/todos");
    } catch {
      showToast("Route: /admin/todos");
    }
  };

  return (
    <AdminShell
      activeNavId="todos"
      selectedTeamId={teamFilter === "general" ? "all" : teamFilter}
      onSelectTeam={handleSidebarTeamSelect}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Floating White Split Workspace */}
      <div className="mt-7 min-h-[calc(100dvh-8.5rem)] overflow-visible rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Breadcrumb & Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Admin</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>Samajam</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span className="font-mono font-medium text-slate-800">
              /tasks-todos
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              aria-label="Copy tasks route path"
              title="Copy route"
              className="ml-1 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              {copiedPath ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700">
                <RefreshCw
                  className="h-3 w-3 animate-spin"
                  aria-hidden="true"
                />
                Syncing
              </span>
            )}

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-label="Refresh tasks"
              title="Refresh tasks"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>

            {/* View Mode Pill Switcher */}
            <div
              role="group"
              aria-label="Todo view layout"
              className="inline-flex items-center rounded-full bg-slate-100 p-1"
            >
              {(["split", "cards", "timeline"] as const).map((mode) => {
                const active = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewMode(mode)}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                      active
                        ? "bg-white font-semibold text-slate-950 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              New Task
            </button>
          </div>
        </div>

        {/* Main Split Workspace: Left Content + Right Border-Divided Sidebar */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_316px]">
          {/* Left Main Content Area */}
          <div className="min-w-0 p-5 sm:p-7">
            {/* Title, Subtitle & Stat Pills */}
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
                Samajam Tasks &amp; Todos
              </h1>
              <BadgeCheck
                className="h-5 w-5 fill-[#2563EB] text-white"
                aria-label="Team Leader Action Items"
              />
            </div>
            <p className="mt-1.5 text-sm text-slate-500">
              Coordinate weekly team programme prep, bilingual poster releases,
              attendance follow-ups, and hall logistics across Term 2.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs">
                <span className="flex -space-x-1.5" aria-hidden="true">
                  {dynamicLeaders.slice(0, 3).map((ldr) => (
                    <Avatar
                      key={ldr.id}
                      name={ldr.name}
                      src={ldr.avatarUrl}
                      size="xs"
                      fallbackGradient={ldr.avatarGradient}
                      className="ring-2 ring-white"
                    />
                  ))}
                </span>
                {filteredTasks.length} visible task(s)
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
                <Clock className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                {summaryStats.inProgress} in progress
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
                <ListChecks
                  className="h-3.5 w-3.5 text-emerald-500"
                  aria-hidden="true"
                />
                {summaryStats.doneSub}/{summaryStats.totalSub} subtasks checked
              </span>
            </div>

            {/* Inline Team Filter Strip */}
            <div
              role="group"
              aria-label="Filter tasks by team"
              className="mt-4 flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => setTeamFilter("all")}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  teamFilter === "all"
                    ? "bg-[#12161E] text-white shadow-2xs"
                    : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                All Teams
              </button>
              <button
                type="button"
                onClick={() =>
                  setTeamFilter(teamFilter === "general" ? "all" : "general")
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                  teamFilter === "general"
                    ? "bg-[#12161E] text-white shadow-2xs"
                    : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-slate-500" />
                General
              </button>
              {dynamicTeams.map((t) => {
                const active = teamFilter === t.id;
                const hex = getTeamColorHex(t.color);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTeamFilter(active ? "all" : t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-[#12161E] text-white shadow-2xs"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${getTeamDotClass(t.color)}`}
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                    {t.shortName}
                  </button>
                );
              })}
            </div>

            {isError && (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {queryError instanceof Error
                    ? queryError.message
                    : "Failed to load tasks."}
                </span>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="rounded-lg bg-white px-3 py-1 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Task Cards + Timeline Body */}
            {isLoading ? (
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={`todo-skel-${idx}`}
                    className="animate-pulse rounded-[20px] border border-slate-200/80 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-2">
                        <div className="h-4 w-44 rounded bg-slate-200" />
                        <div className="h-3 w-56 rounded bg-slate-100" />
                      </div>
                      <div className="h-10 w-10 rounded-full bg-slate-200" />
                    </div>
                    <div className="mt-4 space-y-2">
                      <div className="h-3 w-full rounded bg-slate-100" />
                      <div className="h-3 w-5/6 rounded bg-slate-100" />
                      <div className="h-3 w-2/3 rounded bg-slate-100" />
                    </div>
                    <div className="mt-5 flex items-center justify-between">
                      <div className="h-5 w-20 rounded-full bg-slate-200" />
                      <div className="h-6 w-16 rounded-full bg-slate-200" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  No tasks match the current filters
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Clear the date, team, or category filters to view all Samajam
                  tasks.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <>
                {(viewMode === "split" || viewMode === "cards") && (
                  <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filteredTasks.map((task) => (
                      <TodoChecklistCard
                        key={task.id}
                        task={task}
                        teamMetaMap={cardTeamMetaMap}
                        onToggleSubtask={handleToggleSubtask}
                        onOpenTask={(t) => setDetailTaskId(t.id)}
                      />
                    ))}
                  </div>
                )}

                {(viewMode === "split" || viewMode === "timeline") && (
                  <div
                    className={
                      viewMode === "split"
                        ? "mt-7 border-t border-slate-100 pt-6"
                        : "mt-6"
                    }
                  >
                    <TodoCurvedTimeline
                      tasks={filteredTasks}
                      teamMetaMap={teamMetaMap}
                      onOpenTask={(t) => setDetailTaskId(t.id)}
                    />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Sidebar Divided by Left Border */}
          <TodoRightSidebar
            allTasks={tasks}
            visibleTasks={filteredTasks}
            teamMetaMap={teamMetaMap}
            search={search}
            onSearchChange={setSearch}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            teamFilter={teamFilter}
            onTeamFilterChange={setTeamFilter}
            priorityFilter={priorityFilter}
            onPriorityFilterChange={setPriorityFilter}
            onResetFilters={handleResetFilters}
          />
        </div>
      </div>

      {/* Create Task Modal */}
      <AdminModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Samajam Task"
        subtitle="Add a checklist item for a team, poster release, or Tuesday slot."
        size="lg"
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label
              htmlFor="todo-new-title"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Task Title
            </label>
            <input
              id="todo-new-title"
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Team Surya Science Quiz Preparation"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="todo-new-desc"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Description
            </label>
            <input
              id="todo-new-desc"
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Brief instructions for team leaders..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="todo-new-category"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Category
              </label>
              <CustomSelect
                id="todo-new-category"
                ariaLabel="Task category"
                value={newCategory}
                onChange={(val) => setNewCategory(val as TodoCategory)}
                options={(Object.keys(TODO_CATEGORY_META) as TodoCategory[]).map(
                  (c) => ({
                    value: c,
                    label: TODO_CATEGORY_META[c].label,
                    dotClass: TODO_CATEGORY_META[c].dotClass,
                  })
                )}
              />
            </div>

            <div>
              <label
                htmlFor="todo-new-team"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Team Scope
              </label>
              {newCategory === "general" ? (
                <div className="flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-slate-500" />
                  All Teams (1 personal task per team)
                </div>
              ) : (
                <CustomSelect
                  id="todo-new-team"
                  ariaLabel="Team scope"
                  value={newTeamId || dynamicTeams[0]?.id || ""}
                  onChange={setNewTeamId}
                  options={Object.entries(teamMetaMap).map(([id, meta]) => ({
                    value: id,
                    label: meta.name,
                    dotClass: meta.dotClass,
                  }))}
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="todo-new-priority"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Priority
              </label>
              <CustomSelect
                id="todo-new-priority"
                ariaLabel="Task priority"
                value={newPriority}
                onChange={(val) => setNewPriority(val as TodoPriority)}
                options={[
                  { value: "high", label: "High", dotClass: "bg-rose-500" },
                  { value: "medium", label: "Medium", dotClass: "bg-amber-400" },
                  { value: "low", label: "Low", dotClass: "bg-slate-400" },
                ]}
              />
            </div>

            <div>
              <label
                htmlFor="todo-new-lead"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Lead Assignee
              </label>
              <CustomSelect
                id="todo-new-lead"
                ariaLabel="Lead assignee"
                value={newLeadId}
                onChange={setNewLeadId}
                options={[
                  { value: "admin", label: "Main Admin" },
                  ...(dynamicLeaders.length > 0
                    ? dynamicLeaders.map((l) => ({
                        value: l.id,
                        label: l.name,
                      }))
                    : TODO_ASSIGNEES.filter((a) => a.id !== "admin").map(
                        (a) => ({ value: a.id, label: a.name })
                      )),
                ]}
              />
            </div>

            <div>
              <label
                htmlFor="todo-new-due"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Due Date
              </label>
              <CustomDatePicker
                id="todo-new-due"
                ariaLabel="Task due date"
                value={newDueDate}
                onChange={setNewDueDate}
                highlightTuesdays
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="todo-new-subtasks"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Subtasks (one per line)
            </label>
            <textarea
              id="todo-new-subtasks"
              rows={3}
              value={newSubtasksText}
              onChange={(e) => setNewSubtasksText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs leading-relaxed focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createTodoMutation.isPending}
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {createTodoMutation.isPending ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Task Detail & Subtask Editor Modal */}
      <AdminModal
        open={Boolean(detailTask)}
        onClose={() => setDetailTaskId(null)}
        title={detailTask?.title ?? "Task Details"}
        subtitle={
          detailTask
            ? `${cardTeamMetaMap[detailTask.teamId]?.name ?? "Samajam"} · ${
                TODO_CATEGORY_META[detailTask.category].label
              } · Due ${detailTask.dueLabel}`
            : ""
        }
        size="lg"
      >
        {detailTask && (
          <div className="space-y-5">
            <p className="text-xs leading-relaxed text-slate-600">
              {detailTask.description}
            </p>

            {/* Quick Metadata Editors */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Team Scope
                </label>
                <CustomSelect
                  ariaLabel="Update task team"
                  size="sm"
                  value={detailTask.teamId}
                  onChange={(val) =>
                    handleUpdateTaskField(detailTask.id, { teamId: val })
                  }
                  options={Object.entries(teamMetaMap).map(([id, meta]) => ({
                    value: id,
                    label: meta.name,
                    dotClass: meta.dotClass,
                  }))}
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Priority
                </label>
                <CustomSelect
                  ariaLabel="Update task priority"
                  size="sm"
                  value={detailTask.priority}
                  onChange={(val) =>
                    handleUpdateTaskField(detailTask.id, {
                      priority: val as TodoPriority,
                    })
                  }
                  options={[
                    { value: "high", label: "High", dotClass: "bg-rose-500" },
                    {
                      value: "medium",
                      label: "Medium",
                      dotClass: "bg-amber-400",
                    },
                    { value: "low", label: "Low", dotClass: "bg-slate-400" },
                  ]}
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                  Due Date
                </label>
                <CustomDatePicker
                  ariaLabel="Update task due date"
                  size="sm"
                  value={detailTask.dueDate}
                  onChange={(val) =>
                    handleUpdateTaskField(detailTask.id, {
                      dueDate: val || detailTask.dueDate,
                      dueLabel: formatShortDue(val || detailTask.dueDate),
                    })
                  }
                  highlightTuesdays
                />
              </div>
            </div>

            {/* Subtasks Editor */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  Checklist Items (
                  {detailTask.subtasks.filter((s) => s.done).length}/
                  {detailTask.subtasks.length})
                </span>
                <button
                  type="button"
                  onClick={() => handleMarkAllDone(detailTask.id)}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                >
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Mark all done
                </button>
              </div>

              <div className="space-y-1.5">
                {detailTask.subtasks.map((sub) => {
                  const subAssignee = getAssigneeById(sub.assigneeId);
                  return (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200/60"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <RoundCheckbox
                          checked={sub.done}
                          onChange={() =>
                            handleToggleSubtask(detailTask.id, sub.id)
                          }
                          ariaLabel={`Toggle ${sub.title}`}
                        />
                        <span
                          className={`truncate text-xs ${
                            sub.done
                              ? "text-slate-400 line-through"
                              : "font-medium text-slate-800"
                          }`}
                        >
                          {sub.title}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {subAssignee && (
                          <Avatar
                            name={subAssignee.name}
                            src={subAssignee.avatarUrl}
                            size="xs"
                            fallbackGradient={subAssignee.avatarGradient}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveSubtask(detailTask.id, sub.id)
                          }
                          aria-label={`Remove ${sub.title}`}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Subtask Form */}
              <form
                onSubmit={handleAddInlineSubtask}
                className="mt-3 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={newInlineSubtask}
                  onChange={(e) => setNewInlineSubtask(e.target.value)}
                  placeholder="Add a new subtask item..."
                  aria-label="New subtask title"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#12161E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </button>
              </form>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => handleDeleteTask(detailTask.id)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete task
              </button>
              <button
                type="button"
                onClick={() => setDetailTaskId(null)}
                className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </AdminModal>
    </AdminShell>
  );
}
