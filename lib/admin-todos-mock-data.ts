import { ADMIN_AVATAR_URL, INITIAL_LEADERS } from "@/lib/teams-mock-data";

export type TodoCategory =
  | "general"
  | "team-prep"
  | "posters"
  | "attendance"
  | "logistics"
  | "admin";

export type TodoPriority = "high" | "medium" | "low";

export type TodoStatus = "upcoming" | "in-progress" | "completed";

export interface TodoAssignee {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  avatarGradient: string;
}

export interface TodoSubtask {
  id: string;
  title: string;
  done: boolean;
  assigneeId?: string;
}

export interface AdminTodoTask {
  id: string;
  title: string;
  description: string;
  category: TodoCategory;
  teamId: string; // "general" or team-haritha | team-neela | team-surya | team-aruna
  priority: TodoPriority;
  dueDate: string; // YYYY-MM-DD
  dueLabel: string;
  leadAssigneeId: string;
  assigneeIds: string[];
  subtasks: TodoSubtask[];
  timelineGroup: "today" | "week" | "month";
  timelineTimeLabel: string;
}

export const TODO_CATEGORY_META: Record<
  TodoCategory,
  { label: string; dotClass: string; pillClass: string }
> = {
  general: {
    label: "General",
    dotClass: "bg-slate-500",
    pillClass: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/80",
  },
  "team-prep": {
    label: "Team Prep",
    dotClass: "bg-emerald-500",
    pillClass: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
  },
  posters: {
    label: "Posters & Media",
    dotClass: "bg-sky-500",
    pillClass: "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80",
  },
  attendance: {
    label: "Attendance",
    dotClass: "bg-amber-500",
    pillClass: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80",
  },
  logistics: {
    label: "Stage & Logistics",
    dotClass: "bg-indigo-500",
    pillClass: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/80",
  },
  admin: {
    label: "Admin & Cycle",
    dotClass: "bg-slate-600",
    pillClass: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/80",
  },
};

export const TODO_TEAM_META: Record<
  string,
  { name: string; shortName: string; dotClass: string }
> = {
  general: {
    name: "General Samajam",
    shortName: "General",
    dotClass: "bg-slate-500",
  },
  "team-haritha": {
    name: "Team Haritha",
    shortName: "Haritha",
    dotClass: "bg-emerald-500",
  },
  "team-neela": {
    name: "Team Neela",
    shortName: "Neela",
    dotClass: "bg-sky-500",
  },
  "team-surya": {
    name: "Team Surya",
    shortName: "Surya",
    dotClass: "bg-amber-500",
  },
  "team-aruna": {
    name: "Team Aruna",
    shortName: "Aruna",
    dotClass: "bg-rose-500",
  },
};

export const TODO_ASSIGNEES: TodoAssignee[] = [
  {
    id: "admin",
    name: "Main Admin",
    initials: "MA",
    avatarUrl: ADMIN_AVATAR_URL,
    avatarGradient: "from-[#234B84] to-[#4BA5E2]",
  },
  ...INITIAL_LEADERS.map((l) => ({
    id: l.id,
    name: l.name,
    initials: l.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join(""),
    avatarUrl: l.avatarUrl,
    avatarGradient: l.avatarGradient,
  })),
];

export function getAssigneeById(id?: string): TodoAssignee | undefined {
  if (!id) return undefined;
  return TODO_ASSIGNEES.find((a) => a.id === id);
}

export function deriveTaskStatus(subtasks: TodoSubtask[]): TodoStatus {
  if (subtasks.length === 0) return "upcoming";
  const doneCount = subtasks.filter((s) => s.done).length;
  if (doneCount === 0) return "upcoming";
  if (doneCount === subtasks.length) return "completed";
  return "in-progress";
}

export const INITIAL_ADMIN_TODOS: AdminTodoTask[] = [
  {
    id: "todo-1",
    title: "Team Haritha Programme Prep",
    description:
      "Finalize speakers, anchoring script, and Malayalam theme intro for today's Team Haritha Tuesday Samajam (#25).",
    category: "team-prep",
    teamId: "team-haritha",
    priority: "high",
    dueDate: "2026-12-08",
    dueLabel: "Dec 08",
    leadAssigneeId: "ldr-1",
    assigneeIds: ["ldr-1", "ldr-2", "ldr-3"],
    timelineGroup: "today",
    timelineTimeLabel: "Today · 3:00 PM",
    subtasks: [
      { id: "st-1-1", title: "Confirm inaugurator & chair", done: true, assigneeId: "ldr-1" },
      { id: "st-1-2", title: "Assign 4 student speech topics", done: true, assigneeId: "ldr-2" },
      { id: "st-1-3", title: "Approve Malayalam theme slide", done: true, assigneeId: "ldr-1" },
      { id: "st-1-4", title: "Print role cue cards for anchor", done: false, assigneeId: "ldr-3" },
      { id: "st-1-5", title: "Stage sound & mic check", done: false, assigneeId: "ldr-2" },
    ],
  },
  {
    id: "todo-2",
    title: "Weekly Poster & Announcement Kit",
    description:
      "Export bilingual PNG & printable PDF posters for Sequence #25 and circulate in parent notice channels.",
    category: "posters",
    teamId: "team-haritha",
    priority: "high",
    dueDate: "2026-12-08",
    dueLabel: "Dec 08",
    leadAssigneeId: "ldr-2",
    assigneeIds: ["ldr-2", "ldr-5", "admin"],
    timelineGroup: "today",
    timelineTimeLabel: "Today · 1:45 PM",
    subtasks: [
      { id: "st-2-1", title: "Verify speaker spelling & classes", done: true, assigneeId: "ldr-5" },
      { id: "st-2-2", title: "Apply Term 2 Haritha frame", done: true, assigneeId: "ldr-2" },
      { id: "st-2-3", title: "Export high-res PNG poster", done: true, assigneeId: "ldr-2" },
      { id: "st-2-4", title: "Publish on Samajam notice board", done: false, assigneeId: "admin" },
    ],
  },
  {
    id: "todo-3",
    title: "Dec 01 Attendance Exception Follow-up",
    description:
      "Confirm notes for excused & absent students from General Samajam #24 and sync quick-review status.",
    category: "attendance",
    teamId: "general",
    priority: "medium",
    dueDate: "2026-12-09",
    dueLabel: "Dec 09",
    leadAssigneeId: "admin",
    assigneeIds: ["admin", "ldr-4", "ldr-7"],
    timelineGroup: "week",
    timelineTimeLabel: "Tomorrow · 11:00 AM",
    subtasks: [
      { id: "st-3-1", title: "Review Rayyan K absence note", done: true, assigneeId: "ldr-7" },
      { id: "st-3-2", title: "Verify Devika Nair quiz excuse", done: false, assigneeId: "admin" },
      { id: "st-3-3", title: "Notify late-arrival group", done: false, assigneeId: "ldr-4" },
      { id: "st-3-4", title: "Archive Dec 01 CSV sheet", done: false, assigneeId: "admin" },
    ],
  },
  {
    id: "todo-4",
    title: "Hall & PA Stage Logistics",
    description:
      "Prepare Samajam banner, podium mic, timer bell, and seating layout in Main Auditorium.",
    category: "logistics",
    teamId: "team-aruna",
    priority: "medium",
    dueDate: "2026-12-08",
    dueLabel: "Dec 08",
    leadAssigneeId: "ldr-10",
    assigneeIds: ["ldr-10", "ldr-11", "admin"],
    timelineGroup: "today",
    timelineTimeLabel: "Today · 2:15 PM",
    subtasks: [
      { id: "st-4-1", title: "Test wireless podium mic batteries", done: true, assigneeId: "ldr-10" },
      { id: "st-4-2", title: "Arrange 4 team house rows", done: true, assigneeId: "ldr-11" },
      { id: "st-4-3", title: "Place attendance clipboard desk", done: true, assigneeId: "admin" },
    ],
  },
  {
    id: "todo-5",
    title: "Team Neela Next-Cycle Kickoff",
    description:
      "Collect candidate speakers and bilingual topics ahead of Dec 29 Team Neela rotation programme.",
    category: "team-prep",
    teamId: "team-neela",
    priority: "medium",
    dueDate: "2026-12-15",
    dueLabel: "Dec 15",
    leadAssigneeId: "ldr-4",
    assigneeIds: ["ldr-4", "ldr-5", "ldr-6"],
    timelineGroup: "week",
    timelineTimeLabel: "Tue, Dec 15",
    subtasks: [
      { id: "st-5-1", title: "Shortlist Class 6–8 speakers", done: false, assigneeId: "ldr-4" },
      { id: "st-5-2", title: "Pick anchoring duo", done: false, assigneeId: "ldr-5" },
      { id: "st-5-3", title: "Draft Clean Campus theme intro", done: false, assigneeId: "ldr-6" },
      { id: "st-5-4", title: "Submit roster to Main Admin", done: false, assigneeId: "ldr-4" },
    ],
  },
  {
    id: "todo-6",
    title: "Term 2 Holiday & Shift Audit",
    description:
      "Verify upcoming January school holidays so Tuesday cycle postponements keep team rotation intact.",
    category: "admin",
    teamId: "general",
    priority: "low",
    dueDate: "2026-12-22",
    dueLabel: "Dec 22",
    leadAssigneeId: "admin",
    assigneeIds: ["admin", "ldr-7", "ldr-10"],
    timelineGroup: "month",
    timelineTimeLabel: "Tue, Dec 22",
    subtasks: [
      { id: "st-6-1", title: "Cross-check school exam dates", done: true, assigneeId: "admin" },
      { id: "st-6-2", title: "Run shift preview for Jan 12", done: false, assigneeId: "admin" },
      { id: "st-6-3", title: "Confirm Team Surya rotation lock", done: false, assigneeId: "ldr-7" },
    ],
  },
  {
    id: "todo-7",
    title: "Neela Science Quiz Slide Deck",
    description:
      "Compile 15 rapid-fire STEM & environment questions for Team Neela's Dec 29 stage quiz round.",
    category: "posters",
    teamId: "team-neela",
    priority: "medium",
    dueDate: "2026-12-22",
    dueLabel: "Dec 22",
    leadAssigneeId: "ldr-5",
    assigneeIds: ["ldr-4", "ldr-5", "ldr-6"],
    timelineGroup: "week",
    timelineTimeLabel: "Tue, Dec 22",
    subtasks: [
      { id: "st-7-1", title: "Draft 10 Malayalam & English quiz cards", done: true, assigneeId: "ldr-5" },
      { id: "st-7-2", title: "Prepare visual buzzer slides", done: true, assigneeId: "ldr-6" },
      { id: "st-7-3", title: "Confirm two student quizmasters", done: false, assigneeId: "ldr-4" },
    ],
  },
  {
    id: "todo-8",
    title: "Surya Attendance Outreach Call",
    description:
      "Follow up with Class 5–7 parents and review absence excuses to lift Team Surya above 80%.",
    category: "attendance",
    teamId: "team-surya",
    priority: "high",
    dueDate: "2026-12-10",
    dueLabel: "Dec 10",
    leadAssigneeId: "ldr-7",
    assigneeIds: ["ldr-7", "ldr-8", "ldr-9"],
    timelineGroup: "today",
    timelineTimeLabel: "Thu · 4:30 PM",
    subtasks: [
      { id: "st-8-1", title: "Review Dec 01 Surya watchlist rows", done: true, assigneeId: "ldr-7" },
      { id: "st-8-2", title: "Check bus timing clashes with Class 6", done: false, assigneeId: "ldr-8" },
      { id: "st-8-3", title: "Assign mentoring buddies for Tuesday", done: false, assigneeId: "ldr-9" },
    ],
  },
  {
    id: "todo-9",
    title: "Surya Cultural Storytelling Rehearsal",
    description:
      "Coach storytelling and poetry performers ahead of Team Surya Main Programme (#31).",
    category: "team-prep",
    teamId: "team-surya",
    priority: "medium",
    dueDate: "2027-01-12",
    dueLabel: "Jan 12",
    leadAssigneeId: "ldr-8",
    assigneeIds: ["ldr-7", "ldr-8", "ldr-9"],
    timelineGroup: "month",
    timelineTimeLabel: "Tue, Jan 12",
    subtasks: [
      { id: "st-9-1", title: "Audition 4 storytelling candidates", done: true, assigneeId: "ldr-8" },
      { id: "st-9-2", title: "Select background flute cue track", done: false, assigneeId: "ldr-9" },
      { id: "st-9-3", title: "Rehearse anchoring transitions", done: false, assigneeId: "ldr-7" },
    ],
  },
  {
    id: "todo-10",
    title: "Aruna Creative Writing Bulletin",
    description:
      "Curate top 5 student essays from Team Aruna notebooks for the Samajam notice board & poster.",
    category: "team-prep",
    teamId: "team-aruna",
    priority: "medium",
    dueDate: "2026-12-15",
    dueLabel: "Dec 15",
    leadAssigneeId: "ldr-11",
    assigneeIds: ["ldr-10", "ldr-11", "ldr-12"],
    timelineGroup: "week",
    timelineTimeLabel: "Tue, Dec 15",
    subtasks: [
      { id: "st-10-1", title: "Collect Class 7 & 8 essay drafts", done: true, assigneeId: "ldr-11" },
      { id: "st-10-2", title: "Proofread Malayalam poem entries", done: true, assigneeId: "ldr-12" },
      { id: "st-10-3", title: "Generate announcement card on studio", done: false, assigneeId: "ldr-10" },
    ],
  },
];
