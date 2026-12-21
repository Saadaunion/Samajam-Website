"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { TodoChecklistCard } from "@/components/admin/todos/TodoChecklistCard";
import { useTeamAdmin } from "@/components/team-admin/TeamAdminProvider";
import { TeamAdminShell } from "@/components/team-admin/TeamAdminShell";
import {
  TODO_CATEGORY_META,
  deriveTaskStatus,
  type TodoCategory,
  type TodoPriority,
  type TodoStatus,
} from "@/lib/admin-todos-mock-data";

export function TeamAdminTodosClient() {
  const {
    activeLeader,
    activeTeam,
    coLeaders,
    allTodos,
    toggleTodoSubtask,
    addTodoSubtask,
    deleteTodoSubtask,
    createTeamTodo,
  } = useTeamAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TodoStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | TodoCategory>(
    "all"
  );
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [includeGeneral, setIncludeGeneral] = useState(false);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCat, setNewCat] = useState<TodoCategory>("team-prep");
  const [newPrio, setNewPrio] = useState<TodoPriority>("medium");
  const [newDue, setNewDue] = useState("2026-12-15");
  const [newLeadId, setNewLeadId] = useState(() => activeLeader.id);
  const [newSubs, setNewSubs] = useState(
    "Confirm 4 speakers\nRehearse anchoring script\nCheck mic & timer bell"
  );

  // Detail Modal
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [inlineSub, setInlineSub] = useState("");

  const scopedTodos = useMemo(() => {
    return allTodos.filter(
      (t) =>
        t.teamId === activeTeam.id ||
        (includeGeneral && t.teamId === "general")
    );
  }, [allTodos, activeTeam.id, includeGeneral]);

  const filteredTodos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedTodos.filter((t) => {
      if (statusFilter !== "all" && deriveTaskStatus(t.subtasks) !== statusFilter)
        return false;
      if (categoryFilter !== "all" && t.category !== categoryFilter)
        return false;
      if (
        assigneeFilter !== "all" &&
        t.leadAssigneeId !== assigneeFilter &&
        !t.assigneeIds.includes(assigneeFilter)
      ) {
        return false;
      }
      if (q) {
        const hay = `${t.title} ${t.description} ${t.subtasks
          .map((s) => s.title)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedTodos, statusFilter, categoryFilter, assigneeFilter, search]);

  const detailTask = useMemo(
    () => allTodos.find((t) => t.id === detailTaskId) ?? null,
    [allTodos, detailTaskId]
  );

  const counts = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let upcoming = 0;
    for (const t of scopedTodos) {
      const st = deriveTaskStatus(t.subtasks);
      if (st === "completed") completed += 1;
      else if (st === "in-progress") inProgress += 1;
      else upcoming += 1;
    }
    return { total: scopedTodos.length, completed, inProgress, upcoming };
  }, [scopedTodos]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createTeamTodo({
      title: newTitle,
      description: newDesc,
      category: newCat,
      priority: newPrio,
      dueDate: newDue,
      leadAssigneeId: newLeadId,
      subtasks: newSubs
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
    });
    setNewTitle("");
    setNewDesc("");
    setCreateOpen(false);
  };

  return (
    <TeamAdminShell activeNavId="todos">
      {/* Hero Header */}
      <section className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-white/75">
            Coordinate {activeTeam.name} preparation across your 3 team leaders
          </p>
          <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
            {activeTeam.shortName} Todos &amp; Checklists
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            aria-pressed={includeGeneral}
            onClick={() => setIncludeGeneral((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold backdrop-blur-md transition ${
              includeGeneral
                ? "bg-white text-slate-900 shadow-lg"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {includeGeneral
              ? "Showing General Tasks"
              : "Include General Samajam"}
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            New Team Task
          </button>
        </div>
      </section>

      {/* Main White Split Workspace */}
      <div className="mt-7 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10 lg:grid lg:grid-cols-[1fr_290px]">
        {/* Left Checklist Grid */}
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-800">
                Total: {counts.total}
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-800">
                In Progress: {counts.inProgress}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">
                Completed: {counts.completed}
              </span>
            </div>

            <div className="relative min-w-[200px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks..."
                aria-label="Search team tasks"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {filteredTodos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center">
              <CheckCircle2
                className="mx-auto h-9 w-9 text-emerald-500"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-sm font-semibold text-slate-900">
                No tasks match your filters
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Reset filters or click &ldquo;New Team Task&rdquo; to add one.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {filteredTodos.map((task) => (
                <TodoChecklistCard
                  key={task.id}
                  task={task}
                  onToggleSubtask={toggleTodoSubtask}
                  onOpenTask={(t) => {
                    setDetailTaskId(t.id);
                    setInlineSub("");
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Border-Divided Filter Sidebar */}
        <aside
          aria-label="Team todo filters"
          className="space-y-5 border-t border-slate-100 bg-slate-50/55 p-5 lg:border-l lg:border-t-0"
        >
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Status
            </h2>
            <div className="mt-2 space-y-1">
              {(
                [
                  { id: "all", label: "All Tasks" },
                  { id: "in-progress", label: "In Progress" },
                  { id: "upcoming", label: "Upcoming" },
                  { id: "completed", label: "Completed" },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={statusFilter === st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    statusFilter === st.id
                      ? "bg-[#12161E] text-white"
                      : "text-slate-600 hover:bg-white hover:text-slate-900"
                  }`}
                >
                  <span>{st.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Category
            </h2>
            <CustomSelect
              ariaLabel="Filter team todos by category"
              value={categoryFilter}
              onChange={(v) => setCategoryFilter(v as "all" | TodoCategory)}
              options={[
                { value: "all", label: "All Categories" },
                ...Object.entries(TODO_CATEGORY_META).map(([k, m]) => ({
                  value: k,
                  label: m.label,
                  dotClass: m.dotClass,
                })),
              ]}
              size="sm"
            />
          </div>

          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Co-Leader Assignee
            </h2>
            <CustomSelect
              ariaLabel="Filter team todos by leader"
              value={assigneeFilter}
              onChange={setAssigneeFilter}
              options={[
                { value: "all", label: "All Co-Leaders" },
                ...coLeaders.map((l) => ({ value: l.id, label: l.name })),
              ]}
              size="sm"
            />
          </div>
        </aside>
      </div>

      {/* Create Team Task Modal */}
      <AdminModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={`New ${activeTeam.name} Task`}
        subtitle="Creates a checklist card for your co-leaders."
        size="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="ta-todo-title"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Task Title
            </label>
            <input
              id="ta-todo-title"
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Prepare Tuesday Quiz Cards"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="ta-todo-desc"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Description
            </label>
            <textarea
              id="ta-todo-desc"
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ta-todo-cat"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Category
              </label>
              <CustomSelect
                id="ta-todo-cat"
                ariaLabel="Task category"
                value={newCat}
                onChange={(v) => setNewCat(v as TodoCategory)}
                options={Object.entries(TODO_CATEGORY_META).map(([k, m]) => ({
                  value: k,
                  label: m.label,
                  dotClass: m.dotClass,
                }))}
                size="md"
              />
            </div>
            <div>
              <label
                htmlFor="ta-todo-prio"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Priority
              </label>
              <CustomSelect
                id="ta-todo-prio"
                ariaLabel="Task priority"
                value={newPrio}
                onChange={(v) => setNewPrio(v as TodoPriority)}
                options={[
                  { value: "high", label: "High" },
                  { value: "medium", label: "Medium" },
                  { value: "low", label: "Low" },
                ]}
                size="md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ta-todo-due"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Due Date
              </label>
              <CustomDatePicker
                id="ta-todo-due"
                ariaLabel="Due date"
                value={newDue}
                onChange={setNewDue}
                highlightTuesdays
                size="md"
              />
            </div>
            <div>
              <label
                htmlFor="ta-todo-lead"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Lead Co-Leader
              </label>
              <CustomSelect
                id="ta-todo-lead"
                ariaLabel="Lead co-leader"
                value={newLeadId}
                onChange={setNewLeadId}
                options={coLeaders.map((l) => ({ value: l.id, label: l.name }))}
                size="md"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="ta-todo-subs"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Checklist Subtasks (one per line)
            </label>
            <textarea
              id="ta-todo-subs"
              rows={3}
              value={newSubs}
              onChange={(e) => setNewSubs(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Create Task
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Task Detail Subtask Editor */}
      <AdminModal
        open={Boolean(detailTask)}
        onClose={() => setDetailTaskId(null)}
        title={detailTask?.title ?? "Task Details"}
        subtitle={
          detailTask
            ? `${detailTask.dueLabel} · ${
                detailTask.subtasks.filter((s) => s.done).length
              }/${detailTask.subtasks.length} done`
            : undefined
        }
        size="md"
      >
        {detailTask && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">
              {detailTask.description}
            </p>
            <div className="space-y-1.5">
              {detailTask.subtasks.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/75 bg-slate-50/70 px-3 py-2"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={sub.done}
                    onClick={() => toggleTodoSubtask(detailTask.id, sub.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition ${
                        sub.done
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-300 bg-white text-transparent"
                      }`}
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                    </span>
                    <span
                      className={`truncate text-xs font-medium ${
                        sub.done
                          ? "text-slate-400 line-through"
                          : "text-slate-800"
                      }`}
                    >
                      {sub.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTodoSubtask(detailTask.id, sub.id)}
                    aria-label={`Delete ${sub.title}`}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!inlineSub.trim()) return;
                addTodoSubtask(detailTask.id, inlineSub);
                setInlineSub("");
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={inlineSub}
                onChange={(e) => setInlineSub(e.target.value)}
                placeholder="Add subtask..."
                aria-label="New subtask title"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#12161E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Add
              </button>
            </form>
          </div>
        )}
      </AdminModal>
    </TeamAdminShell>
  );
}
