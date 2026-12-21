"use client";

import React, { useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Clock,
  Copy,
  ListChecks,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import { TodoChecklistCard } from "@/components/admin/todos/TodoChecklistCard";
import { TodoCurvedTimeline } from "@/components/admin/todos/TodoCurvedTimeline";
import { TodoRightSidebar } from "@/components/admin/todos/TodoRightSidebar";
import {
  TODO_CATEGORY_META,
  deriveTaskStatus,
  getAssigneeById,
  type AdminTodoTask,
  type TodoCategory,
  type TodoPriority,
  type TodoStatus,
} from "@/lib/admin-todos-mock-data";
import { getTeamPortalStyle } from "@/lib/team-portal-data";
import type {
  ManagedTeam,
  TeamLeaderProfile,
} from "@/lib/teams-mock-data";

const PRIORITY_META: Record<
  TodoPriority,
  { label: string; pillClass: string }
> = {
  high: {
    label: "High",
    pillClass: "bg-rose-50 text-rose-700 ring-rose-200/80",
  },
  medium: {
    label: "Medium",
    pillClass: "bg-amber-50 text-amber-700 ring-amber-200/80",
  },
  low: {
    label: "Low",
    pillClass: "bg-slate-100 text-slate-600 ring-slate-200/80",
  },
};

const STATUS_META: Record<
  TodoStatus,
  { label: string; pillClass: string; dotClass: string }
> = {
  upcoming: {
    label: "Upcoming",
    pillClass: "bg-slate-100 text-slate-600 ring-slate-200/80",
    dotClass: "bg-slate-400",
  },
  "in-progress": {
    label: "In progress",
    pillClass: "bg-sky-50 text-[#234B84] ring-sky-200/80",
    dotClass: "bg-sky-500",
  },
  completed: {
    label: "Completed",
    pillClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dotClass: "bg-emerald-500",
  },
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10";
const labelClass = "mb-1.5 block text-[11.5px] font-semibold text-slate-600";

type ViewMode = "split" | "cards" | "timeline";

export function TeamTodosSection({
  team,
  leaders,
  tasks,
  isMainAdmin = false,
  isLoading = false,
  isFetching = false,
  onToggleSubtask,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onAddSubtask,
  onShowToast,
  onNavigate,
}: {
  team: ManagedTeam;
  leaders: TeamLeaderProfile[];
  tasks: AdminTodoTask[];
  isMainAdmin?: boolean;
  isLoading?: boolean;
  isFetching?: boolean;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onAddTask: (input: {
    title: string;
    description: string;
    category: TodoCategory;
    priority: TodoPriority;
    dueDate: string;
    checklist: string[];
  }) => void;
  onUpdateTask?: (input: {
    id: string;
    title: string;
    description: string;
    priority: TodoPriority;
    dueDate: string;
  }) => void;
  onDeleteTask?: (taskId: string) => void;
  onAddSubtask?: (taskId: string, title: string) => void;
  onShowToast: (message: string) => void;
  onNavigate: (section: "calendar") => void;
}) {
  const style = getTeamPortalStyle(team.color);

  const teamTasks = useMemo(
    () =>
      tasks.filter(
        (task) => task.teamId === team.id || task.teamId === "general"
      ),
    [tasks, team.id]
  );

  const teamLeaders = useMemo(
    () =>
      team.leaderIds
        .map((id) => leaders.find((leader) => leader.id === id))
        .filter((leader): leader is TeamLeaderProfile => Boolean(leader)),
    [team.leaderIds, leaders]
  );

  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [copiedPath, setCopiedPath] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TodoStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<
    "all" | TodoCategory
  >("all");
  const [priorityFilter, setPriorityFilter] = useState<
    "all" | TodoPriority
  >("all");

  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [newInlineSubtask, setNewInlineSubtask] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<TodoPriority>("medium");
  const [editDueDate, setEditDueDate] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newCategory, setNewCategory] = useState<TodoCategory>("team-prep");
  const [newPriority, setNewPriority] = useState<TodoPriority>("medium");
  const [newDueDate, setNewDueDate] = useState("2026-12-15");
  const [newChecklist, setNewChecklist] = useState(
    "Draft the plan\nConfirm with co-leaders"
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return teamTasks
      .filter((task) => {
        const status = deriveTaskStatus(task.subtasks);
        if (statusFilter !== "all" && status !== statusFilter) return false;
        if (categoryFilter !== "all" && task.category !== categoryFilter) {
          return false;
        }
        if (priorityFilter !== "all" && task.priority !== priorityFilter) {
          return false;
        }
        if (selectedDate && task.dueDate !== selectedDate) return false;
        if (query) {
          const haystack = [
            task.title,
            task.description,
            ...task.subtasks.map((subtask) => subtask.title),
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aDone = deriveTaskStatus(a.subtasks) === "completed";
        const bDone = deriveTaskStatus(b.subtasks) === "completed";
        if (aDone !== bDone) return aDone ? 1 : -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [
    teamTasks,
    search,
    statusFilter,
    categoryFilter,
    priorityFilter,
    selectedDate,
  ]);

  const stats = useMemo(() => {
    let inProgress = 0;
    let doneSubtasks = 0;
    let totalSubtasks = 0;
    for (const task of teamTasks) {
      if (deriveTaskStatus(task.subtasks) === "in-progress") inProgress += 1;
      doneSubtasks += task.subtasks.filter((subtask) => subtask.done).length;
      totalSubtasks += task.subtasks.length;
    }
    return { inProgress, doneSubtasks, totalSubtasks };
  }, [teamTasks]);

  const hasActiveFilter =
    Boolean(search.trim()) ||
    Boolean(selectedDate) ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    priorityFilter !== "all";

  const handleResetFilters = () => {
    setSearch("");
    setSelectedDate("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setPriorityFilter("all");
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/team/todos");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
      onShowToast("Copied /team/todos");
    } catch {
      onShowToast("Route: /team/todos");
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim()) return;
    const checklist = newChecklist
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    onAddTask({
      title: newTitle.trim(),
      description:
        newDescription.trim() ||
        `Coordinator task added by ${team.shortName} leaders.`,
      category: newCategory,
      priority: newPriority,
      dueDate: newDueDate || "2026-12-15",
      checklist,
    });
    onShowToast(`Added “${newTitle.trim()}” to the team checklist`);
    setNewTitle("");
    setNewDescription("");
    setNewPriority("medium");
    setAddOpen(false);
  };

  const leaderById = useMemo(() => {
    const map = new Map<string, TeamLeaderProfile>();
    for (const leader of leaders) map.set(leader.id, leader);
    return map;
  }, [leaders]);

  const detailTask = useMemo(
    () => teamTasks.find((task) => task.id === detailTaskId) ?? null,
    [teamTasks, detailTaskId]
  );

  const canEditTask = (task: AdminTodoTask) =>
    isMainAdmin || task.teamId === team.id;

  const openEditForTask = (task: AdminTodoTask) => {
    if (!canEditTask(task)) {
      onShowToast("Only Main Admin can edit General Samajam tasks");
      return;
    }
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditPriority(task.priority);
    setEditDueDate(task.dueDate);
  };

  const handleSaveEdit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingTaskId || !editTitle.trim() || !onUpdateTask) return;
    onUpdateTask({
      id: editingTaskId,
      title: editTitle.trim(),
      description: editDescription.trim(),
      priority: editPriority,
      dueDate: editDueDate,
    });
    setEditingTaskId(null);
  };

  return (
    <div className="mt-6 overflow-visible rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
      {/* Top Breadcrumb & Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-700">Leader</span>
          <ChevronRight
            className="h-3.5 w-3.5 text-slate-300"
            aria-hidden="true"
          />
          <span>{team.shortName}</span>
          <ChevronRight
            className="h-3.5 w-3.5 text-slate-300"
            aria-hidden="true"
          />
          <span className="font-mono font-medium text-slate-800">
            /team/todos
          </span>
          <button
            type="button"
            onClick={handleCopyPath}
            aria-label="Copy todos route path"
            title="Copy route"
            className="ml-1 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            {copiedPath ? (
              <Check
                className="h-3.5 w-3.5 text-emerald-600"
                aria-hidden="true"
              />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-[#234B84] ring-1 ring-sky-200/80">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
              Syncing
            </span>
          )}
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
            onClick={() => setAddOpen(true)}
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
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
              {team.name} Tasks &amp; Todos
            </h1>
            <BadgeCheck
              className="h-5 w-5 fill-[#2563EB] text-white"
              aria-label="Team Leader Action Items"
            />
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Coordinate weekly team programme prep, bilingual poster releases,
            attendance follow-ups, and hall logistics with your co-leaders.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs">
              <span className="flex -space-x-1.5" aria-hidden="true">
                {teamLeaders.slice(0, 3).map((leader) => (
                  <Avatar
                    key={leader.id}
                    name={leader.name}
                    src={leader.avatarUrl}
                    size="xs"
                    fallbackGradient={leader.avatarGradient}
                    className="ring-2 ring-white"
                  />
                ))}
              </span>
              {filtered.length} visible task(s)
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
              <Clock className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              {stats.inProgress} in progress
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
              <ListChecks
                className="h-3.5 w-3.5 text-emerald-500"
                aria-hidden="true"
              />
              {stats.doneSubtasks}/{stats.totalSubtasks} subtasks checked
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${style.softPillClass}`}
            >
              <span
                className={`h-2 w-2 rounded-full ${style.dotClass}`}
                aria-hidden="true"
              />
              {team.name} · own team only
            </span>
          </div>

          {/* Task Cards + Timeline Body */}
          {isLoading ? (
            <div className="mt-6 space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-48 animate-pulse rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-5 w-24 rounded-full bg-slate-200/80" />
                      <div className="h-5 w-14 rounded-full bg-slate-200/80" />
                    </div>
                    <div className="mt-3 h-5 w-3/4 rounded bg-slate-200/80" />
                    <div className="mt-2 h-3.5 w-full rounded bg-slate-200/60" />
                    <div className="mt-4 space-y-2">
                      <div className="h-4 w-5/6 rounded bg-slate-200/70" />
                      <div className="h-4 w-2/3 rounded bg-slate-200/70" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="h-32 animate-pulse rounded-2xl border border-slate-200/80 bg-slate-50/70" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No tasks match the current filters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Clear the date, status, category, or priority filters to view
                all team tasks.
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <>
              {(viewMode === "split" || viewMode === "cards") && (
                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filtered.map((task) => (
                    <TodoChecklistCard
                      key={task.id}
                      task={task}
                      readOnly={!canEditTask(task) && task.teamId !== "general"}
                      onToggleSubtask={onToggleSubtask}
                      onOpenTask={(nextTask) => setDetailTaskId(nextTask.id)}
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
                    tasks={filtered}
                    onOpenTask={(nextTask) => setDetailTaskId(nextTask.id)}
                  />
                </div>
              )}
            </>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50/80 px-4 py-3 text-[11.5px] text-slate-500 ring-1 ring-slate-100">
            <span>
              Checklist updates sync automatically across your team leaders.
            </span>
            <button
              type="button"
              onClick={() => onNavigate("calendar")}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
            >
              Check the rotation
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Sidebar Divided by Left Border */}
        <TodoRightSidebar
          allTasks={teamTasks}
          visibleTasks={filtered}
          search={search}
          onSearchChange={setSearch}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          categoryFilter={categoryFilter}
          onCategoryFilterChange={setCategoryFilter}
          teamFilter="all"
          onTeamFilterChange={() => undefined}
          priorityFilter={priorityFilter}
          onPriorityFilterChange={setPriorityFilter}
          onResetFilters={handleResetFilters}
          showTeamFilter={false}
        />
      </div>

      <AdminModal
        open={Boolean(detailTask)}
        onClose={() => setDetailTaskId(null)}
        title={detailTask?.title ?? "Task details"}
        subtitle={
          detailTask
            ? `${
                detailTask.teamId === "general"
                  ? "Shared Samajam"
                  : team.name
              } · Due ${detailTask.dueLabel}`
            : undefined
        }
        size="lg"
      >
        {detailTask &&
          (() => {
            const status = deriveTaskStatus(detailTask.subtasks);
            const categoryMeta = TODO_CATEGORY_META[detailTask.category];
            const priorityMeta = PRIORITY_META[detailTask.priority];
            const doneCount = detailTask.subtasks.filter(
              (subtask) => subtask.done
            ).length;
            const assignees = detailTask.assigneeIds
              .map((id) => leaderById.get(id) ?? getAssigneeById(id))
              .filter(
                (
                  person
                ): person is
                  | TeamLeaderProfile
                  | NonNullable<ReturnType<typeof getAssigneeById>> =>
                  Boolean(person)
              );

            return (
              <div className="space-y-4">
                <p className="text-[12.5px] leading-relaxed text-slate-600">
                  {detailTask.description}
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset ${categoryMeta.pillClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${categoryMeta.dotClass}`}
                      aria-hidden="true"
                    />
                    {categoryMeta.label}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset ${priorityMeta.pillClass}`}
                  >
                    {priorityMeta.label} priority
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset ${STATUS_META[status].pillClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${STATUS_META[status].dotClass}`}
                      aria-hidden="true"
                    />
                    {STATUS_META[status].label}
                  </span>
                  {detailTask.teamId === "general" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">
                      <Users className="h-2.5 w-2.5" aria-hidden="true" />
                      Shared
                    </span>
                  )}
                </div>

                <div className="rounded-2xl bg-slate-50/70 p-3 ring-1 ring-slate-200/70">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Checklist
                    </p>
                    <div className="flex items-center gap-2">
                      {!canEditTask(detailTask) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          View-only
                        </span>
                      )}
                      <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                        {doneCount}/{detailTask.subtasks.length} done
                      </span>
                    </div>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {detailTask.subtasks.map((subtask) => {
                      const assignee = subtask.assigneeId
                        ? leaderById.get(subtask.assigneeId) ??
                          getAssigneeById(subtask.assigneeId)
                        : undefined;
                      return (
                        <li
                          key={subtask.id}
                          className="flex items-center gap-2.5 rounded-xl px-1 py-1.5"
                        >
                          <RoundCheckbox
                            checked={subtask.done}
                            onChange={() =>
                              onToggleSubtask(detailTask.id, subtask.id)
                            }
                            ariaLabel={`Toggle ${subtask.title}`}
                          />
                          <span
                            className={`min-w-0 flex-1 text-[12px] ${
                              subtask.done
                                ? "text-slate-400 line-through"
                                : "text-slate-700"
                            }`}
                          >
                            {subtask.title}
                          </span>
                          {assignee && (
                            <span className="shrink-0 text-[10px] font-medium text-slate-400">
                              {assignee.name.split(" ")[0]}
                            </span>
                          )}
                        </li>
                      );
                    })}
                    {detailTask.subtasks.length === 0 && (
                      <li className="px-1 py-2 text-[11.5px] text-slate-500">
                        No checklist steps added yet.
                      </li>
                    )}
                  </ul>

                  {canEditTask(detailTask) && onAddSubtask && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newInlineSubtask.trim()) return;
                        onAddSubtask(detailTask.id, newInlineSubtask.trim());
                        setNewInlineSubtask("");
                      }}
                      className="mt-2.5 flex gap-2 border-t border-slate-200/70 pt-2.5"
                    >
                      <input
                        type="text"
                        value={newInlineSubtask}
                        onChange={(e) => setNewInlineSubtask(e.target.value)}
                        placeholder="Add another step..."
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-[#12161E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Add
                      </button>
                    </form>
                  )}
                </div>

                {canEditTask(detailTask) && (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {onUpdateTask && (
                      <button
                        type="button"
                        onClick={() => openEditForTask(detailTask)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit task
                      </button>
                    )}
                    {onDeleteTask && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTask(detailTask.id);
                          setDetailTaskId(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-1.5">
                      {assignees.slice(0, 4).map((person) => (
                        <Avatar
                          key={person.id}
                          name={person.name}
                          src={
                            "avatarUrl" in person
                              ? person.avatarUrl
                              : undefined
                          }
                          size="sm"
                          fallbackGradient={style.avatarGradient}
                          className="ring-2 ring-white"
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Assigned to{" "}
                      <span className="font-semibold text-slate-700">
                        {assignees
                          .map((person) => person.name.split(" ")[0])
                          .slice(0, 3)
                          .join(", ") || "the team"}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailTaskId(null)}
                    className="rounded-full bg-[#12161E] px-4 py-2 text-[11.5px] font-semibold text-white transition hover:bg-slate-800"
                  >
                    Done
                  </button>
                </div>
              </div>
            );
          })()}
      </AdminModal>

      {/* Edit Task Modal */}
      <AdminModal
        open={Boolean(editingTaskId)}
        onClose={() => setEditingTaskId(null)}
        title="Edit Team Task"
        subtitle={`Update details for ${team.name}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label htmlFor="team-edit-title" className={labelClass}>
              Task title
            </label>
            <input
              id="team-edit-title"
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="team-edit-desc" className={labelClass}>
              Description
            </label>
            <textarea
              id="team-edit-desc"
              rows={2}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Priority</label>
              <CustomSelect
                ariaLabel="Edit priority"
                value={editPriority}
                onChange={(val) => setEditPriority(val as TodoPriority)}
                options={[
                  { value: "high", label: "High" },
                  { value: "medium", label: "Medium" },
                  { value: "low", label: "Low" },
                ]}
              />
            </div>
            <div>
              <label htmlFor="team-edit-due" className={labelClass}>
                Due date
              </label>
              <input
                id="team-edit-due"
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingTaskId(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save changes
            </button>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a coordinator task"
        subtitle={`New tasks are visible to ${team.name} leaders only.`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="portal-task-title">
              Task title
            </label>
            <input
              id="portal-task-title"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder="e.g. Confirm the Malayalam speech list"
              className={inputClass}
              autoFocus
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="portal-task-description">
              Description
            </label>
            <textarea
              id="portal-task-description"
              value={newDescription}
              onChange={(event) => setNewDescription(event.target.value)}
              rows={2}
              placeholder="Short note for co-leaders..."
              className={`${inputClass} resize-none`}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Category</label>
              <CustomSelect
                ariaLabel="Task category"
                value={newCategory}
                onChange={(value) => setNewCategory(value as TodoCategory)}
                options={(
                  Object.keys(TODO_CATEGORY_META) as TodoCategory[]
                ).map((category) => ({
                  value: category,
                  label: TODO_CATEGORY_META[category].label,
                  dotClass: TODO_CATEGORY_META[category].dotClass,
                }))}
              />
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <CustomSelect
                ariaLabel="Task priority"
                value={newPriority}
                onChange={(value) =>
                  setNewPriority(value as TodoPriority)
                }
                options={[
                  { value: "high", label: "High priority" },
                  { value: "medium", label: "Medium priority" },
                  { value: "low", label: "Low priority" },
                ]}
              />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="portal-task-due">
              Due date
            </label>
            <input
              id="portal-task-due"
              type="date"
              value={newDueDate}
              onChange={(event) => setNewDueDate(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="portal-task-checklist">
              Checklist steps{" "}
              <span className="font-normal text-slate-400">
                (one per line)
              </span>
            </label>
            <textarea
              id="portal-task-checklist"
              value={newChecklist}
              onChange={(event) => setNewChecklist(event.target.value)}
              rows={3}
              className={`${inputClass} resize-none font-mono text-[12px]`}
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-full px-3.5 py-2 text-[11.5px] font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-4 py-2 text-[11.5px] font-semibold text-white transition hover:bg-slate-800"
            >
              Add task
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
