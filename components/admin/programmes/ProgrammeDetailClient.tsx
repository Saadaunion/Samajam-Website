"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileImage,
  ListTodo,
  MapPin,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { TodoChecklistCard } from "@/components/admin/todos/TodoChecklistCard";
import { TEAM_META_LIST, getTeamMetaMap } from "@/lib/analytics-mock-data";
import { useCalendarQuery } from "@/lib/hooks/useCalendar";
import {
  useAssignProgrammeRoleMutation,
  useProgrammesQuery,
  useRemoveProgrammeRoleMutation,
  useUpdateProgrammeMutation,
} from "@/lib/hooks/useProgrammes";
import { useStudentsQuery } from "@/lib/hooks/useStudents";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import {
  useAddSubtaskMutation,
  useCreateTodoMutation,
  useDeleteSubtaskMutation,
  useTodosQuery,
  useToggleSubtaskMutation,
} from "@/lib/hooks/useTodos";
import {
  INITIAL_PROGRAMME_DETAILS,
  type ProgrammeDetailRecord,
  type ProgrammeDetailTab,
} from "@/lib/programmes-posters-data";
import { INITIAL_SETTINGS_STATE } from "@/lib/settings-mock-data";
import {
  TODO_CATEGORY_META,
  TODO_TEAM_META,
  deriveTaskStatus,
  type TodoCategory,
  type TodoPriority,
  type TodoStatus,
} from "@/lib/admin-todos-mock-data";
import {
  INITIAL_PASSED_SESSIONS,
  type AttendanceRecord,
  type AttendanceStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import type { StudentRecord } from "@/lib/students-mock-data";
import { getTeamDotClass, type TeamLeaderProfile } from "@/lib/teams-mock-data";

const ROLE_TARGET = 6;

const SHORT_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"] as const;

function formatDueLabel(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${SHORT_MONTHS[Number(m[2]) - 1] ?? "Dec"} ${m[3]}`;
}

const ATT_META: Record<AttendanceStatus, { label: string; pillClass: string; dotClass: string }> = {
  present: { label: "Present", pillClass: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200", dotClass: "bg-emerald-500" },
  late:    { label: "Late",    pillClass: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",   dotClass: "bg-amber-500"  },
  excused: { label: "Excused", pillClass: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200",         dotClass: "bg-sky-500"    },
  absent:  { label: "Absent",  pillClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",      dotClass: "bg-rose-500"   },
};

function DotBar({ pct, barClass, dots = 28, ariaLabel, compact = false }: {
  pct: number; barClass: string; dots?: number; ariaLabel: string; compact?: boolean;
}) {
  const filled = Math.round((Math.max(0, Math.min(100, pct)) / 100) * dots);
  return (
    <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={ariaLabel}
      className="flex w-full items-center justify-between gap-0.5">
      {Array.from({ length: dots }).map((_, i) => (
        <span key={i} aria-hidden="true"
          className={`shrink-0 rounded-full transition-colors ${compact ? "h-1.5 w-1.5" : "h-1.5 w-1.5 sm:h-2 sm:w-2"} ${i < filled ? barClass : "bg-slate-200/85"}`} />
      ))}
    </div>
  );
}

export function ProgrammeDetailClient({
  programmeId,
  initialTab = "overview",
}: {
  programmeId: string;
  initialTab?: ProgrammeDetailTab;
}) {
  const router = useRouter();

  const seedProgramme = useMemo(
    () => INITIAL_PROGRAMME_DETAILS.find((p) => p.id === programmeId) ?? INITIAL_PROGRAMME_DETAILS[0],
    [programmeId]
  );

  const { data: remoteProgrammes } = useProgrammesQuery();
  const { data: calendarEvents = [] } = useCalendarQuery();
  const { data: students = [] } = useStudentsQuery();
  const { data: teamsData } = useTeamsQuery();
  const scopedTodoTeamId = remoteProgrammes?.find(
    (p) => p.id === programmeId
  )?.teamId;
  const { data: todos = [] } = useTodosQuery(scopedTodoTeamId);

  const assignRoleMutation = useAssignProgrammeRoleMutation();
  const removeRoleMutation = useRemoveProgrammeRoleMutation();
  const updateProgrammeMutation = useUpdateProgrammeMutation();
  const createTodoMutation = useCreateTodoMutation();
  const toggleSubtaskMutation = useToggleSubtaskMutation(scopedTodoTeamId);
  const addSubtaskMutation = useAddSubtaskMutation();
  const deleteSubtaskMutation = useDeleteSubtaskMutation();

  const programmes = useMemo(
    () =>
      remoteProgrammes && remoteProgrammes.length > 0
        ? remoteProgrammes
        : INITIAL_PROGRAMME_DETAILS,
    [remoteProgrammes]
  );
  const managedTeams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);
  const allLeaders = useMemo(() => teamsData?.leaders ?? [], [teamsData?.leaders]);

  const [activeTab, setActiveTab] = useState<ProgrammeDetailTab>(initialTab);
  const [toast, setToast] = useState<string | null>(null);

  const programme = useMemo(() => {
    const direct = programmes.find((p) => p.id === programmeId);
    if (direct) return direct;

    const cal = calendarEvents.find((e) => e.id === programmeId);
    if (cal) {
      const bySeq = programmes.find(
        (p) => p.sequenceNo === cal.sequenceNo && p.date === cal.date
      );
      if (bySeq) return bySeq;
      return {
        id: cal.id,
        sequenceNo: cal.sequenceNo,
        date: cal.date,
        dateDisplay: cal.date,
        meetingTime: "02:30 PM",
        venue: "Main Samajam Hall",
        type: cal.type,
        teamId: cal.teamId,
        title: cal.title,
        topic: cal.topic,
        status: cal.status === "done" ? ("done" as const) : ("planned" as const),
        posterReady: cal.posterReady,
        attendanceLabel:
          cal.status === "done" ? "Recorded · Completed" : "Scheduled · Upcoming",
        notes: cal.topic,
        roles: [],
      };
    }

    return programmes[0] ?? seedProgramme;
  }, [programmes, calendarEvents, programmeId, seedProgramme]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2800);
  };

  const selectTab = (next: ProgrammeDetailTab) => {
    setActiveTab(next);
    if (typeof window !== "undefined") {
      const url = next === "overview"
        ? `/admin/programmes/${programme.id}`
        : `/admin/programmes/${programme.id}/${next}`;
      window.history.replaceState(null, "", url);
    }
  };

  const openProgramme = (nextId: string, tab = activeTab) => {
    if (nextId === programme.id) return;
    router.push(tab === "overview" ? `/admin/programmes/${nextId}` : `/admin/programmes/${nextId}/${tab}`);
  };

  const teamMetaMap = useMemo(() => {
    const base = getTeamMetaMap();
    for (const t of managedTeams) {
      base[t.id] = {
        id: t.id,
        name: t.name,
        shortName: t.shortName,
        dotClass: getTeamDotClass(t.color),
        barClass: getTeamDotClass(t.color),
        strokeHex: "#0EA5E9",
        avatarGradient: "from-sky-500 to-blue-600",
      };
    }
    return base;
  }, [managedTeams]);
  const activeStudents = useMemo(() => students.filter((s) => s.active), [students]);

  const presentingTeam = useMemo(
    () => programme.teamId ? managedTeams.find((t) => t.id === programme.teamId) ?? null : null,
    [programme.teamId, managedTeams]
  );

  const involvedTeamIds = useMemo(() => {
    const ids = new Set<string>();
    if (programme.teamId) ids.add(programme.teamId);
    for (const r of programme.roles) if (r.teamId) ids.add(r.teamId);
    return [...ids];
  }, [programme]);

  const involvedTeams = useMemo(
    () => involvedTeamIds.map((id) => managedTeams.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [involvedTeamIds, managedTeams]
  );

  const teamLeadersByTeam = useMemo(() => {
    const map = new Map<string, TeamLeaderProfile[]>();
    for (const team of managedTeams) {
      map.set(team.id, allLeaders.filter((l) => l.teamId === team.id));
    }
    return map;
  }, [managedTeams, allLeaders]);

  const [sessions, setSessions] = useState<PassedSamajamSession[]>(INITIAL_PASSED_SESSIONS);

  const attendanceSession = useMemo<PassedSamajamSession>(() => {
    const found = sessions.find((s) => s.id === programme.id);
    if (found) return found;
    return {
      id: programme.id,
      date: programme.date,
      dateShort: programme.dateDisplay.split(", ")[1]?.slice(0, 6) ?? programme.date,
      dateDisplay: programme.dateDisplay,
      sequenceNo: programme.sequenceNo,
      type: programme.type,
      teamId: programme.teamId,
      title: programme.title,
      topic: programme.topic,
      submittedByCount: 4,
      records: activeStudents.map((s) => ({
        studentId: s.id,
        status: "present" as AttendanceStatus,
        markedBy: "Team Leader",
        markedAt: "Scheduled",
      })),
    };
  }, [sessions, programme, activeStudents]);

  const handleOverrideAttendanceStatus = (studentId: string, status: AttendanceStatus) => {
    setSessions((prev) => {
      const exists = prev.some((s) => s.id === attendanceSession.id);
      if (!exists) {
        return [
          ...prev,
          {
            ...attendanceSession,
            records: attendanceSession.records.map((r) =>
              r.studentId === studentId ? { ...r, status, markedAt: "Updated now" } : r
            ),
          },
        ];
      }
      return prev.map((s) =>
        s.id === attendanceSession.id
          ? {
              ...s,
              records: s.records.map((r) =>
                r.studentId === studentId ? { ...r, status, markedAt: "Updated now" } : r
              ),
            }
          : s
      );
    });
    showToast(`Updated status to ${ATT_META[status].label}`);
  };

  // ── Roles & Teams Filter ───────────────────────────────────────
  const [assignRole, setAssignRole] = useState("Speaker");
  const [assignStudentId, setAssignStudentId] = useState("st-1");
  const [assignSpeechTopic, setAssignSpeechTopic] = useState("");
  const [teamsRoleFilter, setTeamsRoleFilter] = useState("all");
  const [teamsRoleSearch, setTeamsRoleSearch] = useState("");

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = activeStudents.find((s) => s.id === assignStudentId) ?? activeStudents[0];
    if (!student) return;
    try {
      await assignRoleMutation.mutateAsync({
        programmeId: programme.id,
        role: assignRole,
        studentId: student.id,
        studentName: student.name,
        className: student.className,
        teamId: student.teamId,
        speechTitle: assignSpeechTopic.trim() || undefined,
      });
      setAssignSpeechTopic("");
      showToast(`Assigned ${assignRole} to ${student.name.split(" (")[0]}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to assign role");
    }
  };

  const handleRemoveRole = async (roleId: string) => {
    try {
      await removeRoleMutation.mutateAsync({ programmeId: programme.id, roleId });
      showToast("Removed role assignment");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to remove role");
    }
  };

  // ── Attendance ─────────────────────────────────────────────────
  const [attTeamFilter, setAttTeamFilter] = useState("all");
  const [attStatusFilter, setAttStatusFilter] = useState("all");
  const [attSearch, setAttSearch] = useState("");

  const sessionStats = useMemo(() => {
    if (!attendanceSession) return { present: 0, late: 0, excused: 0, absent: 0, attended: 0, total: 0, pct: 0 };
    let present = 0, late = 0, excused = 0, absent = 0;
    for (const r of attendanceSession.records) {
      if (r.status === "present") present++;
      else if (r.status === "late") late++;
      else if (r.status === "excused") excused++;
      else absent++;
    }
    const total = attendanceSession.records.length;
    const attended = present + late;
    return { present, late, excused, absent, attended, total, pct: total > 0 ? (attended / total) * 100 : 0 };
  }, [attendanceSession]);

  const attendanceRows = useMemo(() => {
    if (!attendanceSession) return [];
    const q = attSearch.trim().toLowerCase();
    const rows: { record: AttendanceRecord; student: StudentRecord }[] = [];
    for (const record of attendanceSession.records) {
      const student = students.find((s) => s.id === record.studentId);
      if (!student) continue;
      rows.push({ record, student });
    }
    return rows.filter(({ student, record }) => {
      if (attTeamFilter !== "all" && student.teamId !== attTeamFilter) return false;
      if (attStatusFilter !== "all" && record.status !== attStatusFilter) return false;
      if (q && !student.name.toLowerCase().includes(q) && !student.admissionNo.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [attendanceSession, students, attTeamFilter, attStatusFilter, attSearch]);

  const expectedRoster = useMemo(
    () => involvedTeams.map((team) => ({ team, count: activeStudents.filter((s) => s.teamId === team.id).length, pct: team.attendancePct })),
    [involvedTeams, activeStudents]
  );

  const handleExportAttendanceCsv = () => {
    if (!attendanceSession) return;
    const header = "Admission No,Name,Class,Team,Status,Note,Marked By";
    const rows = attendanceRows.map(({ record, student }) =>
      [student.admissionNo, `"${student.name.replace(/"/g, '""')}"`, student.className, teamMetaMap[student.teamId]?.shortName ?? student.teamId, ATT_META[record.status].label, `"${(record.note ?? "").replace(/"/g, '""')}"`, `"${record.markedBy}"`].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${programme.id}-attendance.csv`; a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${attendanceRows.length} attendance row(s)`);
  };

  // ── Todos ──────────────────────────────────────────────────────
  const [todoStatusFilter, setTodoStatusFilter] = useState<"all" | TodoStatus>("all");
  const [todoCategoryFilter, setTodoCategoryFilter] = useState<"all" | TodoCategory>("all");
  const [todoTeamFilter, setTodoTeamFilter] = useState("all");
  const [createTodoOpen, setCreateTodoOpen] = useState(false);
  const [newTodoTitle, setNewTodoTitle] = useState("");
  const [newTodoDesc, setNewTodoDesc] = useState("");
  const [newTodoCategory, setNewTodoCategory] = useState<TodoCategory>("team-prep");
  const [newTodoPriority, setNewTodoPriority] = useState<TodoPriority>("medium");
  const [newTodoDueDate, setNewTodoDueDate] = useState(programme.date);
  const [newTodoLeadId, setNewTodoLeadId] = useState(presentingTeam?.leaderIds[0] ?? "admin");
  const [newTodoSubtasksText, setNewTodoSubtasksText] = useState("Confirm speaker shortlist\nPrint role cue cards\nNotify team channel");
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [newInlineSubtask, setNewInlineSubtask] = useState("");

  const scopedTodos = useMemo(() => todos.filter((t) => {
    if (todoTeamFilter !== "all" && t.teamId !== todoTeamFilter) return false;
    if (todoTeamFilter === "all") return true;
    return true;
  }), [todos, todoTeamFilter]);

  const filteredTodos = useMemo(() => scopedTodos.filter((t) => {
    const status = deriveTaskStatus(t.subtasks);
    if (todoStatusFilter !== "all" && status !== todoStatusFilter) return false;
    if (todoCategoryFilter !== "all" && t.category !== todoCategoryFilter) return false;
    return true;
  }), [scopedTodos, todoStatusFilter, todoCategoryFilter]);

  const openTodoCount = useMemo(
    () => todos.filter((t) => deriveTaskStatus(t.subtasks) !== "completed").length,
    [todos]
  );

  const detailTask = useMemo(() => todos.find((t) => t.id === detailTaskId) ?? null, [todos, detailTaskId]);

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const task = todos.find((t) => t.id === taskId);
    const sub = task?.subtasks.find((s) => s.id === subtaskId);
    if (!sub) return;
    try {
      await toggleSubtaskMutation.mutateAsync({ todoId: taskId, subtaskId, done: !sub.done });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update subtask");
    }
  };

  const handleCreateTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoTitle.trim()) return;
    const lines = newTodoSubtasksText.split("\n").map((l) => l.trim()).filter(Boolean);
    try {
      const { todo } = await createTodoMutation.mutateAsync({
        title: newTodoTitle.trim(),
        description: newTodoDesc.trim() || `Coordinator checklist for ${programme.title} (#${programme.sequenceNo}).`,
        category: newTodoCategory,
        teamId: programme.teamId ?? "general",
        priority: newTodoPriority,
        dueDate: newTodoDueDate || programme.date,
        leadAssigneeId: newTodoLeadId,
        subtasks: lines,
      });
      setNewTodoTitle(""); setNewTodoDesc(""); setCreateTodoOpen(false);
      showToast(`Created task "${todo.title}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create task");
    }
  };

  const handleAddInlineSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailTask || !newInlineSubtask.trim()) return;
    const text = newInlineSubtask.trim();
    try {
      await addSubtaskMutation.mutateAsync({
        todoId: detailTask.id,
        title: text,
        assigneeId: detailTask.leadAssigneeId,
      });
      setNewInlineSubtask("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add subtask");
    }
  };

  const handleDeleteSubtask = async (taskId: string, subtaskId: string) => {
    try {
      await deleteSubtaskMutation.mutateAsync({ todoId: taskId, subtaskId });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete subtask");
    }
  };

  // ── Settings ───────────────────────────────────────────────────
  const [draftTitle, setDraftTitle] = useState(programme.title);
  const [draftTopic, setDraftTopic] = useState(programme.topic);
  const [draftType, setDraftType] = useState(programme.type);
  const [draftTeamId, setDraftTeamId] = useState(programme.teamId ?? "team-haritha");
  const [draftDate, setDraftDate] = useState(programme.date);
  const [draftVenue, setDraftVenue] = useState(programme.venue);
  const [draftNotes, setDraftNotes] = useState(programme.notes);
  const [draftMeetingTime, setDraftMeetingTime] = useState(programme.meetingTime);

  const hasSettingsChanges = useMemo(() =>
    draftTitle.trim() !== programme.title || draftTopic.trim() !== programme.topic ||
    draftType !== programme.type || (draftType === "team" ? draftTeamId : programme.teamId ?? "") !== (programme.teamId ?? "") ||
    draftDate !== programme.date || draftVenue.trim() !== programme.venue ||
    draftNotes.trim() !== programme.notes || draftMeetingTime.trim() !== programme.meetingTime,
  [draftTitle, draftTopic, draftType, draftTeamId, draftDate, draftVenue, draftNotes, draftMeetingTime, programme]);

  const handleSaveSettings = async () => {
    const cleanedTitle = draftTitle.trim() || programme.title;
    try {
      await updateProgrammeMutation.mutateAsync({
        id: programme.id,
        title: cleanedTitle,
        topic: draftTopic.trim() || programme.topic,
        type: draftType,
        teamId: draftType === "team" ? draftTeamId : undefined,
        date: draftDate || programme.date,
        venue: draftVenue.trim() || "Main Samajam Hall",
      });
      showToast(`Saved settings for "${cleanedTitle}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save settings");
    }
  };

  // ── Derived ────────────────────────────────────────────────────
  const currentRolesCount = programme.roles.length;
  const readinessPct = Math.min(100, Math.round((currentRolesCount / ROLE_TARGET) * 100));

  const tabItems: { id: ProgrammeDetailTab; label: string; badge?: string | number; icon: React.ReactNode }[] = [
    { id: "overview",   label: "Overview",   icon: <Sparkles        className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "teams",      label: "Lists",      badge: programme.roles.length, icon: <Users className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "attendance", label: "Attendance", icon: <ClipboardCheck  className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "todos",      label: "Todos",      badge: openTodoCount,  icon: <ListTodo        className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: "settings",   label: "Settings",   icon: <Settings        className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  return (
    <AdminShell
      activeNavId="programmes"
      selectedProgrammeId={programme.id}
      activeProgrammeTab={activeTab}
      onSelectProgramme={(id) => openProgramme(id, "overview")}
      onSelectProgrammeTab={(targetId, tab) => targetId === programme.id ? selectTab(tab) : openProgramme(targetId, tab)}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Hero */}
      <section className="mt-8 flex flex-col gap-5 pt-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2.5">
          <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
            {programme.title}
          </h1>
          <p className="max-w-2xl text-sm text-white/80">
            {programme.topic} · {programme.meetingTime} · {programme.venue}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => setCreateTodoOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50">
            <ListTodo className="h-3.5 w-3.5 text-[#234B84]" aria-hidden="true" />
            New Task
          </button>
          <Link href="/admin/posters"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            Poster Studio
          </Link>
          <button type="button" onClick={handleExportAttendanceCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </section>

      {/* Tab strip */}
      <div className="mt-6 flex flex-col gap-3 rounded-[24px] border border-white/80 bg-white/95 p-3 shadow-xl shadow-blue-950/10 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:group-data-[sidebar-open=true]/shell:hidden">
        <div role="tablist" aria-label={`${programme.title} sections`} className="flex flex-wrap items-center gap-1.5">
          {tabItems.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button key={tab.id} type="button" role="tab" aria-selected={isActive} onClick={() => selectTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${isActive ? "bg-[#12161E] text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}>
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
            {programme.attendanceLabel}
          </span>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${programme.posterReady ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
            {programme.posterReady ? "Poster ready" : "Poster draft"}
          </span>
        </div>
      </div>

      {/* ═══ OVERVIEW ════════════════════════════════════════════════ */}
      {activeTab === "overview" && (
        <div className="mt-6">
          <section className="overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
            <div>
              <div className="min-w-0 p-5 sm:p-7">
                {/* Programme header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                        Slot #{programme.sequenceNo}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {programme.dateDisplay} · {programme.meetingTime}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {programme.venue}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{programme.title}</h2>
                      <BadgeCheck className="h-5 w-5 fill-[#2563EB] text-white" aria-label="Programme record" />
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#234B84]">{programme.topic}</p>
                    {programme.notes && <p className="mt-1 text-xs text-slate-500">{programme.notes}</p>}
                  </div>
                </div>

                {/* 3 KPI tiles */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500">Role Readiness</span>
                      <span className="font-semibold tabular-nums text-slate-900">{currentRolesCount}/{ROLE_TARGET}</span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#234B84] to-[#4BA5E2] transition-all" style={{ width: `${Math.max(8, readinessPct)}%` }} />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                    <p className="text-xs font-medium text-slate-500">Attendance</p>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900">
                      {attendanceSession ? `${sessionStats.pct.toFixed(1)}% · ${sessionStats.attended}/${sessionStats.total}` : programme.attendanceLabel}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                    <p className="text-xs font-medium text-slate-500">Teams Involved</p>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900">
                      {presentingTeam ? presentingTeam.name : `${involvedTeams.length} team(s) · General`}
                    </p>
                  </div>
                </div>

                {/* Programme Snapshot cards */}
                <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
                  {/* Attendance Snapshot */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Attendance Snapshot</h3>
                      <button type="button" onClick={() => selectTab("attendance")} className="text-[11px] font-semibold text-[#234B84] hover:underline">
                        Open Attendance →
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                      {(["present", "late", "excused", "absent"] as const).map((k) => (
                        <div key={k} className="rounded-xl border border-slate-200/70 bg-white px-2 py-2">
                          <p className="text-base font-semibold tabular-nums text-slate-900">{sessionStats[k]}</p>
                          <p className="text-[10px] font-medium text-slate-500">{ATT_META[k].label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Todos Snapshot */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Open Todos ({openTodoCount})
                      </h3>
                      <button type="button" onClick={() => selectTab("todos")} className="text-[11px] font-semibold text-[#234B84] hover:underline">
                        Open Todos →
                      </button>
                    </div>
                    <div className="mt-3 space-y-2">
                      {todos.filter((t) => deriveTaskStatus(t.subtasks) !== "completed").slice(0, 3).map((t) => (
                        <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-white px-3 py-1.5 text-xs">
                          <span className="truncate font-medium text-slate-800">{t.title}</span>
                          <span className="shrink-0 text-[11px] text-slate-400">{formatDueLabel(t.dueDate)}</span>
                        </div>
                      ))}
                      {openTodoCount === 0 && (
                        <p className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-xs text-slate-500">All programme todos completed.</p>
                      )}
                    </div>
                  </div>

                  {/* Teams & Roles Snapshot */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Stage Roles ({currentRolesCount})
                      </h3>
                      <button type="button" onClick={() => selectTab("teams")} className="text-[11px] font-semibold text-[#234B84] hover:underline">
                        Open Lists →
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {involvedTeams.map((t) => {
                        const count = programme.roles.filter((r) => r.teamId === t.id).length;
                        return (
                          <span key={t.id} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                            <span className={`h-2 w-2 rounded-full ${teamMetaMap[t.id]?.dotClass ?? "bg-slate-400"}`} aria-hidden="true" />
                            {t.shortName} · {count}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Roles */}
                <div className="mt-6">
                  {/* Roles */}
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">Role Assignments ({currentRolesCount})</h3>
                      <button type="button" onClick={() => selectTab("teams")} className="text-[11px] font-semibold text-[#234B84] hover:underline">
                        Lists breakdown →
                      </button>
                    </div>

                    {/* Assign bar */}
                    <form onSubmit={handleAssignRole} className="mb-3 grid grid-cols-1 gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <CustomSelect ariaLabel="Select role" size="sm" value={assignRole} onChange={setAssignRole}
                          options={INITIAL_SETTINGS_STATE.rolePresets.map((r) => ({ value: r, label: r }))} />
                      </div>
                      <div className="sm:col-span-5">
                        <CustomSelect ariaLabel="Select student" size="sm" value={assignStudentId} onChange={setAssignStudentId}
                          options={activeStudents.map((st) => ({ value: st.id, label: `${st.name.split(" (")[0]} (${st.className})`, dotClass: teamMetaMap[st.teamId]?.dotClass }))} />
                      </div>
                      <input type="text" value={assignSpeechTopic} onChange={(e) => setAssignSpeechTopic(e.target.value)}
                        placeholder="Speech title (optional)" aria-label="Speech title or cue"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none sm:col-span-2" />
                      <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#12161E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:col-span-2">
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Assign
                      </button>
                    </form>

                    {/* Roles table */}
                    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white">
                      <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                        <thead className="border-b border-slate-200/80 bg-slate-50/90 text-xs font-medium text-slate-500">
                          <tr>
                            <th scope="col" className="border-b border-slate-200/80 px-4 py-3">Role</th>
                            <th scope="col" className="border-b border-slate-200/80 px-4 py-3">Student</th>
                            <th scope="col" className="border-b border-slate-200/80 px-4 py-3">Team</th>
                            <th scope="col" className="border-b border-slate-200/80 px-4 py-3">Class</th>
                            <th scope="col" className="border-b border-slate-200/80 px-4 py-3">Speech / Cue</th>
                            <th scope="col" className="border-b border-slate-200/80 px-4 py-3 text-right">Remove</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                          {programme.roles.length === 0 ? (
                            <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">No roles assigned yet.</td></tr>
                          ) : programme.roles.map((r) => {
                            const meta = teamMetaMap[r.teamId];
                            const st = students.find((s) => s.id === r.studentId);
                            return (
                              <tr key={r.id} className="hover:bg-slate-50/70">
                                <td className="border-r border-slate-100 px-4 py-3">
                                  <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-[#234B84] ring-1 ring-inset ring-sky-200/80">{r.role}</span>
                                </td>
                                <td className="border-r border-slate-100 px-4 py-3">
                                  <div className="flex items-center gap-2.5">
                                    <Avatar name={r.studentName} src={st?.avatarUrl} size="sm" fallbackGradient={meta?.avatarGradient ?? "from-sky-500 to-blue-600"} />
                                    <Link href={`/admin/students/${r.studentId}`} className="font-medium text-slate-900 transition hover:text-[#234B84] hover:underline">
                                      {r.studentName.split(" (")[0]}
                                    </Link>
                                  </div>
                                </td>
                                <td className="border-r border-slate-100 px-4 py-3">
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                                    <span className={`h-2 w-2 rounded-full ${meta?.dotClass ?? "bg-slate-400"}`} aria-hidden="true" />
                                    {meta?.shortName ?? "Team"}
                                  </span>
                                </td>
                                <td className="border-r border-slate-100 px-4 py-3 text-slate-600">{r.className}</td>
                                <td className="border-r border-slate-100 px-4 py-3 text-slate-600">{r.speechTitle ?? "—"}</td>
                                <td className="px-4 py-3 text-right">
                                  <button type="button" onClick={() => handleRemoveRole(r.id)} aria-label={`Remove ${r.role}`}
                                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ═══ TEAMS (ROLES & STUDENTS LIST WITH TEAM FILTER) ══════════ */}
      {activeTab === "teams" && (() => {
        const q = teamsRoleSearch.trim().toLowerCase();
        const filteredRoles = programme.roles.filter((r) => {
          if (teamsRoleFilter !== "all" && r.teamId !== teamsRoleFilter) return false;
          if (
            q &&
            !r.studentName.toLowerCase().includes(q) &&
            !r.role.toLowerCase().includes(q) &&
            !(r.speechTitle ?? "").toLowerCase().includes(q)
          ) {
            return false;
          }
          return true;
        });

        return (
          <div className="mt-6 space-y-6">
            <section className="overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
              <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Programme Roles &amp; Assigned Students ({filteredRoles.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Filter by house team to inspect every role and assigned student for slot #{programme.sequenceNo}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      type="search"
                      value={teamsRoleSearch}
                      onChange={(e) => setTeamsRoleSearch(e.target.value)}
                      placeholder="Search role, student, topic..."
                      aria-label="Search programme roles and students"
                      className="w-52 rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="w-40">
                    <CustomSelect
                      ariaLabel="Filter roles by team"
                      value={teamsRoleFilter}
                      onChange={setTeamsRoleFilter}
                      size="sm"
                      options={[
                        { value: "all", label: "All Teams" },
                        ...TEAM_META_LIST.map((t) => ({
                          value: t.id,
                          label: t.name,
                          dotClass: t.dotClass,
                        })),
                      ]}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => selectTab("overview")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    Assign Role
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead className="border-b border-slate-200/80 bg-slate-50/90 text-xs font-medium text-slate-500">
                    <tr>
                      <th scope="col" className="border-r border-slate-100 px-5 py-3 sm:px-7">Role</th>
                      <th scope="col" className="border-r border-slate-100 px-4 py-3">Student</th>
                      <th scope="col" className="border-r border-slate-100 px-4 py-3">Team</th>
                      <th scope="col" className="border-r border-slate-100 px-4 py-3">Class</th>
                      <th scope="col" className="border-r border-slate-100 px-4 py-3">Speech / Cue</th>
                      <th scope="col" className="py-3 pl-4 pr-5 text-right sm:pr-7">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                    {filteredRoles.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-10 text-center text-xs text-slate-500">
                          No roles or students match the current team filter.
                        </td>
                      </tr>
                    ) : (
                      filteredRoles.map((r) => {
                        const st = students.find((s) => s.id === r.studentId);
                        const meta = teamMetaMap[r.teamId];
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="border-r border-slate-100 px-5 py-3.5 sm:px-7">
                              <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-[#234B84] ring-1 ring-inset ring-sky-200/80">
                                {r.role}
                              </span>
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <Avatar
                                  name={r.studentName}
                                  src={st?.avatarUrl}
                                  size="sm"
                                  fallbackGradient={meta?.avatarGradient ?? "from-sky-500 to-blue-600"}
                                />
                                <Link
                                  href={`/admin/students/${r.studentId}`}
                                  className="font-medium text-slate-900 transition hover:text-[#234B84] hover:underline"
                                >
                                  {r.studentName.split(" (")[0]}
                                </Link>
                              </div>
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3.5">
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                                <span className={`h-2 w-2 rounded-full ${meta?.dotClass ?? "bg-slate-400"}`} aria-hidden="true" />
                                {meta?.shortName ?? r.teamId}
                              </span>
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3.5 text-slate-600">
                              {r.className}
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3.5 text-slate-600">
                              {r.speechTitle ?? "—"}
                            </td>
                            <td className="py-3.5 pl-4 pr-5 text-right sm:pr-7">
                              <button
                                type="button"
                                onClick={() => handleRemoveRole(r.id)}
                                aria-label={`Remove ${r.role}`}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        );
      })()}

      {/* ═══ ATTENDANCE ══════════════════════════════════════════════ */}
      {activeTab === "attendance" && (
        <div className="mt-6 space-y-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(["present", "late", "excused", "absent"] as const).map((key) => {
              const cls = key === "present" ? "bg-emerald-50 text-emerald-700" : key === "late" ? "bg-amber-50 text-amber-800" : key === "excused" ? "bg-sky-50 text-[#234B84]" : "bg-rose-50 text-rose-700";
              return (
                <article key={key} className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{ATT_META[key].label}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>
                      {Math.round((sessionStats[key] / Math.max(1, sessionStats.total)) * 100)}%
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">{sessionStats[key]}</p>
                  <p className="mt-0.5 text-xs text-slate-500">of {sessionStats.total} active students</p>
                </article>
              );
            })}
          </section>

          <section className="overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">Latest Samajam Attendance Sheet</h2>
                  <BadgeCheck className="h-5 w-5 fill-[#2563EB] text-white" aria-label="Verified session" />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {attendanceSession.dateDisplay} · {attendanceSession.title} — {attendanceSession.topic}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input type="search" value={attSearch} onChange={(e) => setAttSearch(e.target.value)} placeholder="Search student or KS-..." aria-label="Search attendance"
                    className="w-48 rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none" />
                </div>
                <div className="w-40">
                  <CustomSelect ariaLabel="Filter by team" value={attTeamFilter} onChange={setAttTeamFilter} size="sm"
                    options={[{ value: "all", label: "All Teams" }, ...TEAM_META_LIST.map((t) => ({ value: t.id, label: t.name, dotClass: t.dotClass }))]} />
                </div>
                <div className="w-40">
                  <CustomSelect ariaLabel="Filter by status" value={attStatusFilter} onChange={setAttStatusFilter} size="sm"
                    options={[{ value: "all", label: "All Statuses" }, { value: "present", label: "Present", dotClass: "bg-emerald-500" }, { value: "late", label: "Late", dotClass: "bg-amber-500" }, { value: "excused", label: "Excused", dotClass: "bg-sky-500" }, { value: "absent", label: "Absent", dotClass: "bg-rose-500" }]} />
                </div>
                <button type="button" onClick={handleExportAttendanceCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                  <Download className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  Export CSV
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/90 text-xs font-medium text-slate-500">
                  <tr>
                    <th scope="col" className="border-r border-slate-100 px-5 py-3 sm:px-7">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-3.5 w-3.5 rounded-full border border-slate-300 bg-white" aria-hidden="true" />
                        Admission No
                      </span>
                    </th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Student</th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Team</th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Class</th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Session Status</th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Term Rate</th>
                    <th scope="col" className="py-3 pl-4 pr-5 text-right sm:pr-7">Quick Override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                  {attendanceRows.length === 0 ? (
                    <tr><td colSpan={7} className="px-6 py-10 text-center text-xs text-slate-500">No rows match the current filters.</td></tr>
                  ) : attendanceRows.map(({ record, student }) => {
                    const meta = ATT_META[record.status];
                    const tmeta = teamMetaMap[student.teamId];
                    const ratePct = student.attendancePct;
                    const rateTone = ratePct >= 85 ? "text-emerald-600" : ratePct >= 75 ? "text-amber-600" : "text-rose-600";
                    return (
                      <tr key={record.studentId} className="hover:bg-slate-50/70">
                        <td className="border-r border-slate-100 px-5 py-3.5 font-mono text-xs text-slate-600 sm:px-7">
                          <span className="inline-flex items-center gap-2.5">
                            <span className="h-3.5 w-3.5 rounded-full border border-slate-300 bg-white" aria-hidden="true" />
                            {student.admissionNo}
                          </span>
                        </td>
                        <td className="border-r border-slate-100 px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={student.name} src={student.avatarUrl} size="sm" fallbackGradient={tmeta?.avatarGradient ?? "from-sky-500 to-blue-600"} />
                            <Link href={`/admin/students/${student.id}`} className="font-medium text-slate-900 transition hover:text-[#234B84] hover:underline">{student.name}</Link>
                          </div>
                        </td>
                        <td className="border-r border-slate-100 px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                            <span className={`h-2 w-2 rounded-full ${tmeta?.dotClass ?? "bg-slate-400"}`} aria-hidden="true" />{tmeta?.shortName ?? student.teamId}
                          </span>
                        </td>
                        <td className="border-r border-slate-100 px-4 py-3.5 text-slate-600">{student.className}</td>
                        <td className="border-r border-slate-100 px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.pillClass}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />{meta.label}
                            </span>
                            {record.note && <span className="text-xs text-slate-400">{record.note}</span>}
                          </div>
                        </td>
                        <td className="border-r border-slate-100 px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs">
                            <CheckCircle2 className={`h-3.5 w-3.5 ${rateTone}`} aria-hidden="true" />
                            <span className="font-semibold tabular-nums text-slate-900">{ratePct}%</span>
                            <span className="text-slate-400">({Math.round((ratePct / 100) * 24)}/24)</span>
                          </span>
                        </td>
                        <td className="py-3.5 pl-4 pr-5 text-right sm:pr-7">
                          <div className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50 p-0.5">
                            {(["present", "late", "excused", "absent"] as const).map((st) => {
                              const active = record.status === st;
                              const activeCls =
                                st === "present" ? "bg-emerald-600 text-white" :
                                st === "late" ? "bg-amber-500 text-white" :
                                st === "excused" ? "bg-sky-600 text-white" :
                                "bg-rose-600 text-white";
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => handleOverrideAttendanceStatus(student.id, st)}
                                  className={`h-6 w-6 rounded-full text-[11px] font-semibold transition ${active ? `${activeCls} shadow-2xs` : "text-slate-500 hover:bg-white"}`}
                                >
                                  {st[0].toUpperCase()}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ═══ TODOS ════════════════════════════════════════════════════ */}
      {activeTab === "todos" && (
        <div className="mt-6 space-y-5">
          {/* Filter bar */}
          <div className="flex flex-col gap-3 rounded-[24px] border border-white/80 bg-white p-4 shadow-xl shadow-blue-950/10 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {/* Status filter */}
              <div role="group" aria-label="Filter by status" className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                {([{ id: "all", label: "All" }, { id: "in-progress", label: "In Progress" }, { id: "upcoming", label: "Upcoming" }, { id: "completed", label: "Completed" }] as const).map((item) => {
                  const active = todoStatusFilter === item.id;
                  return (
                    <button key={item.id} type="button" aria-pressed={active} onClick={() => setTodoStatusFilter(item.id)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${active ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}>
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Category filter */}
              <div className="w-44">
                <CustomSelect ariaLabel="Filter by category" value={todoCategoryFilter}
                  onChange={(v) => setTodoCategoryFilter(v as "all" | TodoCategory)} size="sm"
                  options={[{ value: "all", label: "All Categories" }, ...Object.entries(TODO_CATEGORY_META).map(([k, m]) => ({ value: k, label: m.label, dotClass: m.dotClass }))]} />
              </div>

              {/* Team filter */}
              <div className="w-44">
                <CustomSelect ariaLabel="Filter by team" value={todoTeamFilter} onChange={setTodoTeamFilter} size="sm"
                  options={[{ value: "all", label: "All Teams" }, ...Object.entries(TODO_TEAM_META).map(([k, m]) => ({ value: k, label: m.name, dotClass: m.dotClass }))]} />
              </div>

              {/* Programme filter badge: show only the active programme's team tasks */}
              <button type="button"
                aria-pressed={todoTeamFilter === (programme.teamId ?? "general")}
                onClick={() => setTodoTeamFilter(todoTeamFilter === (programme.teamId ?? "general") ? "all" : (programme.teamId ?? "general"))}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                  todoTeamFilter === (programme.teamId ?? "general")
                    ? "border-sky-300 bg-sky-50 text-[#234B84]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}>
                <span className={`h-1.5 w-1.5 rounded-full ${programme.teamId ? teamMetaMap[programme.teamId]?.dotClass ?? "bg-slate-400" : "bg-slate-400"}`} aria-hidden="true" />
                #{programme.sequenceNo} · {programme.type === "general" ? "General" : presentingTeam?.shortName ?? "Team"}
              </button>
            </div>

            <button type="button" onClick={() => setCreateTodoOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800">
              <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              New Programme Task
            </button>
          </div>

          {filteredTodos.length === 0 ? (
            <div className="rounded-[24px] border border-white/80 bg-white p-10 text-center shadow-xl shadow-blue-950/10">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" aria-hidden="true" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">No tasks match this filter</h3>
              <p className="mt-1 text-xs text-slate-500">Create a new checklist card or adjust your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredTodos.map((task) => (
                <TodoChecklistCard key={task.id} task={task} onToggleSubtask={handleToggleSubtask}
                  onOpenTask={(t) => { setDetailTaskId(t.id); setNewInlineSubtask(""); }} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══ SETTINGS ════════════════════════════════════════════════ */}
      {activeTab === "settings" && (
        <div className="mt-6 overflow-hidden rounded-[24px] border border-white/80 bg-white pb-6 shadow-xl shadow-blue-950/10">
          <div className="p-4 pb-0 sm:p-5 sm:pb-0">
            <div className="h-28 w-full rounded-[20px] bg-gradient-to-r from-[#234B84] via-[#4BA5E2] to-[#E6F4FE] sm:h-32" />
          </div>
          <div className="px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <div className="flex -mt-9 rounded-2xl bg-white p-1 shadow-lg ring-1 ring-slate-200/80 sm:-mt-10">
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-[#234B84] to-[#4BA5E2] text-lg font-semibold text-white">
                    #{programme.sequenceNo}
                  </div>
                </div>
                <div className="pb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg font-semibold text-slate-900 sm:text-xl">{draftTitle || programme.title}</span>
                    <BadgeCheck className="h-5 w-5 fill-[#2563EB] text-white" aria-label="Programme record" />
                  </div>
                  <p className="text-xs text-slate-500">
                    Slot #{programme.sequenceNo} · {programme.roles.length} role(s) · {programme.attendanceLabel}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button type="button" onClick={() => { setDraftTitle(programme.title); setDraftTopic(programme.topic); setDraftType(programme.type); setDraftTeamId(programme.teamId ?? "team-haritha"); setDraftDate(programme.date); setDraftVenue(programme.venue); setDraftNotes(programme.notes); setDraftMeetingTime(programme.meetingTime); showToast("Reverted unsaved settings"); }}
                  disabled={!hasSettingsChanges}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">
                  Cancel
                </button>
                <button type="button" onClick={handleSaveSettings}
                  className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800">
                  {hasSettingsChanges ? "Save changes *" : "Save changes"}
                </button>
              </div>
            </div>

            <div className="mt-6 divide-y divide-slate-100 border-t border-slate-100">
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">Programme identity &amp; theme</h2>
                  <p className="mt-1 text-xs text-slate-500">Shown on programme lists, posters, and team detail programme rails.</p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  <div>
                    <label htmlFor="prog-title" className="mb-1 block text-xs font-medium text-slate-600">Programme Title</label>
                    <input id="prog-title" type="text" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none" />
                  </div>
                  <div>
                    <label htmlFor="prog-topic" className="mb-1 block text-xs font-medium text-slate-600">Topic / Theme</label>
                    <input id="prog-topic" type="text" value={draftTopic} onChange={(e) => setDraftTopic(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none" />
                  </div>
                  <div>
                    <label htmlFor="prog-notes" className="mb-1 block text-xs font-medium text-slate-600">Coordinator Notes</label>
                    <textarea id="prog-notes" rows={2} value={draftNotes} onChange={(e) => setDraftNotes(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">Type, team &amp; schedule</h2>
                  <p className="mt-1 text-xs text-slate-500">Controls the Tuesday slot owner and the poster template default.</p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <span className="mb-1 block text-xs font-medium text-slate-600">Programme Type</span>
                      <CustomSelect ariaLabel="Programme type" value={draftType} onChange={(v) => setDraftType(v as ProgrammeDetailRecord["type"])}
                        options={[{ value: "team", label: "Team Main Programme" }, { value: "general", label: "General Samajam" }, { value: "special", label: "Special Programme" }]} />
                    </div>
                    {draftType === "team" && (
                      <div>
                        <span className="mb-1 block text-xs font-medium text-slate-600">Presenting Team</span>
                        <CustomSelect ariaLabel="Presenting team" value={draftTeamId} onChange={setDraftTeamId}
                          options={TEAM_META_LIST.map((t) => ({ value: t.id, label: t.name, dotClass: t.dotClass }))} />
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <span className="mb-1 block text-xs font-medium text-slate-600">Tuesday Date</span>
                      <CustomDatePicker ariaLabel="Programme date" value={draftDate} onChange={setDraftDate} highlightTuesdays />
                    </div>
                    <div>
                      <label htmlFor="prog-time" className="mb-1 block text-xs font-medium text-slate-600">Meeting Time</label>
                      <input id="prog-time" type="text" value={draftMeetingTime} onChange={(e) => setDraftMeetingTime(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="prog-venue" className="mb-1 block text-xs font-medium text-slate-600">Venue / Hall</label>
                    <input id="prog-venue" type="text" value={draftVenue} onChange={(e) => setDraftVenue(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Todo */}
      <AdminModal open={createTodoOpen} onClose={() => setCreateTodoOpen(false)}
        title={`New Task · ${programme.title}`} subtitle="Creates a checklist card scoped to this programme." size="lg">
        <form onSubmit={handleCreateTodo} className="space-y-3.5">
          <div>
            <label htmlFor="pt-title" className="mb-1 block text-xs font-medium text-slate-600">Task Title</label>
            <input id="pt-title" type="text" required value={newTodoTitle} onChange={(e) => setNewTodoTitle(e.target.value)} placeholder={`e.g., Stage Cue Rehearsal #${programme.sequenceNo}`}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none" />
          </div>
          <div>
            <label htmlFor="pt-desc" className="mb-1 block text-xs font-medium text-slate-600">Description</label>
            <textarea id="pt-desc" rows={2} value={newTodoDesc} onChange={(e) => setNewTodoDesc(e.target.value)} placeholder="Short summary for coordinators..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">Category</span>
              <CustomSelect ariaLabel="Category" value={newTodoCategory} onChange={(v) => setNewTodoCategory(v as TodoCategory)}
                options={Object.entries(TODO_CATEGORY_META).map(([k, m]) => ({ value: k, label: m.label, dotClass: m.dotClass }))} />
            </div>
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">Priority</span>
              <CustomSelect ariaLabel="Priority" value={newTodoPriority} onChange={(v) => setNewTodoPriority(v as TodoPriority)}
                options={[{ value: "high", label: "High Priority" }, { value: "medium", label: "Medium Priority" }, { value: "low", label: "Low Priority" }]} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">Due Date</span>
              <CustomDatePicker ariaLabel="Due date" value={newTodoDueDate} onChange={setNewTodoDueDate} highlightTuesdays />
            </div>
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">Lead Coordinator</span>
              <CustomSelect ariaLabel="Lead coordinator" value={newTodoLeadId} onChange={setNewTodoLeadId}
                options={presentingTeam && presentingTeam.leaderIds.length > 0
                  ? presentingTeam.leaderIds.map((id) => { const ldr = allLeaders.find((l) => l.id === id); return { value: id, label: ldr?.name ?? id }; })
                  : [{ value: "admin", label: "Main Admin" }]} />
            </div>
          </div>
          <div>
            <label htmlFor="pt-subs" className="mb-1 block text-xs font-medium text-slate-600">Checklist Subtasks (one per line)</label>
            <textarea id="pt-subs" rows={3} value={newTodoSubtasksText} onChange={(e) => setNewTodoSubtasksText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateTodoOpen(false)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">Create Task Card</button>
          </div>
        </form>
      </AdminModal>

      {/* Modal: Task detail */}
      <AdminModal open={Boolean(detailTask)} onClose={() => setDetailTaskId(null)}
        title={detailTask?.title ?? "Task Details"}
        subtitle={detailTask ? `${detailTask.dueLabel} · ${detailTask.subtasks.filter((s) => s.done).length}/${detailTask.subtasks.length} completed` : undefined}>
        {detailTask && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600">{detailTask.description}</p>
            <div className="space-y-1.5">
              {detailTask.subtasks.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/75 bg-slate-50/70 px-3 py-2">
                  <button type="button" role="checkbox" aria-checked={sub.done} onClick={() => handleToggleSubtask(detailTask.id, sub.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                    <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition ${sub.done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white text-transparent"}`}>
                      <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                    </span>
                    <span className={`truncate text-xs font-medium ${sub.done ? "text-slate-400 line-through" : "text-slate-800"}`}>{sub.title}</span>
                  </button>
                  <button type="button" onClick={() => handleDeleteSubtask(detailTask.id, sub.id)} aria-label={`Delete ${sub.title}`}
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddInlineSubtask} className="flex gap-2">
              <input type="text" value={newInlineSubtask} onChange={(e) => setNewInlineSubtask(e.target.value)} placeholder="Add another checklist step..." aria-label="New subtask"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none" />
              <button type="submit" className="rounded-xl bg-[#12161E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800">Add</button>
            </form>
          </div>
        )}
      </AdminModal>
    </AdminShell>
  );
}
