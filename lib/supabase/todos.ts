import type {
  AdminTodoTask,
  TodoCategory,
  TodoPriority,
  TodoSubtask,
} from "@/lib/admin-todos-mock-data";

export interface TodoSubtaskRow {
  id: string;
  todo_id: string;
  title: string;
  done: boolean;
  assignee_id: string | null;
  sort_order: number;
}

export interface AdminTodoRow {
  id: string;
  title: string;
  description: string;
  category: string;
  team_id: string | null;
  priority: string;
  due_date: string;
  lead_assignee_id: string;
  assignee_ids: string[] | null;
  timeline_group: string;
  timeline_time_label: string;
  admin_todo_subtasks?: TodoSubtaskRow[];
}

export const TODO_SELECT_COLUMNS =
  "id, title, description, category, team_id, priority, due_date, lead_assignee_id, assignee_ids, timeline_group, timeline_time_label, admin_todo_subtasks(id, todo_id, title, done, assignee_id, sort_order)";

const MONTHS = [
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
] as const;

export function formatTodoDueLabel(isoDate: string): string {
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [, month, day] = parts;
  return `${MONTHS[(month ?? 1) - 1] ?? "Dec"} ${day}`;
}

export function deriveTimelineGroup(
  isoDate: string
): "today" | "week" | "month" {
  const today = new Date();
  const target = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return "week";
  const diffDays = Math.round(
    (target.getTime() - new Date(today.toDateString()).getTime()) / 86_400_000
  );
  if (diffDays <= 0) return "today";
  if (diffDays <= 7) return "week";
  return "month";
}

function toCategory(raw: string): TodoCategory {
  if (
    raw === "general" ||
    raw === "team-prep" ||
    raw === "posters" ||
    raw === "attendance" ||
    raw === "logistics" ||
    raw === "admin"
  ) {
    return raw;
  }
  return "team-prep";
}

function toPriority(raw: string): TodoPriority {
  if (raw === "high" || raw === "medium" || raw === "low") return raw;
  return "medium";
}

function toTimelineGroup(raw: string): "today" | "week" | "month" {
  if (raw === "today" || raw === "week" || raw === "month") return raw;
  return "week";
}

export function mapTodoRow(row: AdminTodoRow): AdminTodoTask {
  const subtasks: TodoSubtask[] = [...(row.admin_todo_subtasks ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((s) => ({
      id: s.id,
      title: s.title,
      done: s.done,
      assigneeId: s.assignee_id ?? undefined,
    }));

  const dueLabel = formatTodoDueLabel(row.due_date);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: toCategory(row.category),
    teamId: row.team_id ?? "general",
    priority: toPriority(row.priority),
    dueDate: row.due_date,
    dueLabel,
    leadAssigneeId: row.lead_assignee_id,
    assigneeIds: row.assignee_ids ?? [row.lead_assignee_id, "admin"],
    subtasks,
    timelineGroup: toTimelineGroup(row.timeline_group),
    timelineTimeLabel: row.timeline_time_label || dueLabel,
  };
}
