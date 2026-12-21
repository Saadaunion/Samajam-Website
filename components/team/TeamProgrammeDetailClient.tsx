"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ListTodo,
  Lock,
  Mail,
  MapPin,
  Mic2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import { TodoChecklistCard } from "@/components/admin/todos/TodoChecklistCard";
import { TeamPortalShell } from "@/components/team/TeamPortalShell";
import { useCalendarQuery } from "@/lib/hooks/useCalendar";
import {
  useAssignProgrammeRoleMutation,
  useProgrammesQuery,
  useRemoveProgrammeRoleMutation,
  useUpdateProgrammeMutation,
} from "@/lib/hooks/useProgrammes";
import { useStudentsQuery } from "@/lib/hooks/useStudents";
import { useTeamMeQuery } from "@/lib/hooks/useTeamMe";
import {
  useAddSubtaskMutation,
  useCreateTodoMutation,
  useDeleteSubtaskMutation,
  useDeleteTodoMutation,
  useTodosQuery,
  useToggleSubtaskMutation,
  useUpdateTodoMutation,
} from "@/lib/hooks/useTodos";
import {
  INITIAL_PROGRAMME_DETAILS,
  type ProgrammeDetailRecord,
} from "@/lib/programmes-posters-data";
import {
  TODO_CATEGORY_META,
  deriveTaskStatus,
  type AdminTodoTask,
  type TodoCategory,
  type TodoPriority,
  type TodoStatus,
} from "@/lib/admin-todos-mock-data";
import {
  INITIAL_PASSED_SESSIONS,
  type AttendanceStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import type { StudentRecord } from "@/lib/students-mock-data";
import {
  DEFAULT_TEAM_PROGRAMME_SETTINGS,
  getTeamPortalStyle,
  type TeamProgrammeSettings,
  type TeamProgrammeTab,
} from "@/lib/team-portal-data";
import {
  INITIAL_LEADERS,
  INITIAL_MANAGED_TEAMS,
  type TeamLeaderProfile,
} from "@/lib/teams-mock-data";

const SHORT_MONTHS = [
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

function formatDueLabel(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  return `${SHORT_MONTHS[Number(match[2]) - 1] ?? "Dec"} ${match[3]}`;
}

const ATT_META: Record<
  AttendanceStatus,
  { label: string; short: string; pillClass: string; activeClass: string }
> = {
  present: {
    label: "Present",
    short: "P",
    pillClass:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    activeClass: "bg-emerald-600 text-white shadow-2xs",
  },
  late: {
    label: "Late",
    short: "L",
    pillClass: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
    activeClass: "bg-amber-500 text-white shadow-2xs",
  },
  excused: {
    label: "Excused",
    short: "E",
    pillClass: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200",
    activeClass: "bg-sky-600 text-white shadow-2xs",
  },
  absent: {
    label: "Absent",
    short: "A",
    pillClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    activeClass: "bg-rose-600 text-white shadow-2xs",
  },
};

const ATT_ORDER: AttendanceStatus[] = ["present", "late", "excused", "absent"];

function DotProgressMeter({
  pct,
  barClass,
  dots = 28,
  ariaLabel,
}: {
  pct: number;
  barClass: string;
  dots?: number;
  ariaLabel: string;
}) {
  const filled = Math.round((Math.max(0, Math.min(100, pct)) / 100) * dots);
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className="flex w-full items-center justify-between gap-0.5"
    >
      {Array.from({ length: dots }).map((_, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300 ${
            idx < filled ? barClass : "bg-slate-200/85"
          }`}
        />
      ))}
    </div>
  );
}

export function TeamProgrammeDetailClient({
  programmeId,
  initialTab = "overview",
}: {
  programmeId: string;
  initialTab?: TeamProgrammeTab;
}) {
  const router = useRouter();
  const { data: meData, isLoading: isMeLoading } = useTeamMeQuery();
  const {
    data: programmesData,
    isLoading: isProgrammesLoading,
    isFetching: isProgrammesFetching,
  } = useProgrammesQuery();
  const { data: studentsData } = useStudentsQuery();
  const scopedTodoTeamId =
    meData?.role === "leader"
      ? meData.team?.id
      : programmesData?.find((p) => p.id === programmeId)?.teamId;

  const { data: todosData } = useTodosQuery(scopedTodoTeamId);
  const { data: calendarData } = useCalendarQuery(true);

  const updateProgrammeMutation = useUpdateProgrammeMutation();
  const assignRoleMutation = useAssignProgrammeRoleMutation();
  const removeRoleMutation = useRemoveProgrammeRoleMutation();
  const createTodoMutation = useCreateTodoMutation();
  const updateTodoMutation = useUpdateTodoMutation();
  const deleteTodoMutation = useDeleteTodoMutation();
  const toggleSubtaskMutation = useToggleSubtaskMutation(scopedTodoTeamId);
  const addSubtaskMutation = useAddSubtaskMutation();
  const deleteSubtaskMutation = useDeleteSubtaskMutation();

  const programmes = useMemo<ProgrammeDetailRecord[]>(
    () => programmesData ?? [],
    [programmesData]
  );

  const scopedTeams = useMemo(
    () =>
      meData?.teams && meData.teams.length > 0
        ? meData.teams
        : INITIAL_MANAGED_TEAMS,
    [meData?.teams]
  );

  const scopedLeaders = useMemo(
    () =>
      meData?.leaders && meData.leaders.length > 0
        ? meData.leaders
        : INITIAL_LEADERS,
    [meData?.leaders]
  );

  const students = useMemo<StudentRecord[]>(
    () => studentsData ?? meData?.students ?? [],
    [studentsData, meData?.students]
  );

  const [extraLeaders, setExtraLeaders] = useState<TeamLeaderProfile[]>([]);
  const leaders = useMemo(
    () => [...extraLeaders, ...scopedLeaders],
    [extraLeaders, scopedLeaders]
  );

  const todos = useMemo<AdminTodoTask[]>(() => todosData ?? [], [todosData]);
  const [sessions] = useState<PassedSamajamSession[]>(INITIAL_PASSED_SESSIONS);
  const [statuses, setStatuses] = useState<
    Record<string, AttendanceStatus>
  >({});

  const [activeTab, setActiveTab] = useState<TeamProgrammeTab>(initialTab);
  const [toast, setToast] = useState<string | null>(null);

  const programme = useMemo(() => {
    const direct = programmes.find((p) => p.id === programmeId);
    if (direct) return direct;

    const calMatch = (calendarData ?? []).find((c) => c.id === programmeId);
    if (calMatch) {
      const bySeq = programmes.find(
        (p) =>
          p.sequenceNo === calMatch.sequenceNo ||
          (p.date === calMatch.date && p.title === calMatch.title)
      );
      if (bySeq) return bySeq;

      return {
        id: calMatch.id,
        sequenceNo: calMatch.sequenceNo,
        date: calMatch.date,
        dateDisplay: calMatch.date,
        meetingTime: "Tuesday · 4:00 PM",
        venue: "Main Samajam Hall",
        type: calMatch.type === "special" ? "special" : calMatch.type === "general" ? "general" : "team",
        teamId: calMatch.teamId,
        title: calMatch.title,
        topic: calMatch.topic,
        status: calMatch.status === "done" ? "done" : "planned",
        posterReady: calMatch.posterReady,
        attendanceLabel:
          calMatch.status === "done"
            ? "Recorded · Completed"
            : "Scheduled · Upcoming",
        notes: calMatch.note ?? calMatch.topic,
        roles: [],
      } satisfies ProgrammeDetailRecord;
    }

    return (
      programmes[0] ??
      INITIAL_PROGRAMME_DETAILS.find((p) => p.id === programmeId) ??
      INITIAL_PROGRAMME_DETAILS[0]
    );
  }, [programmes, programmeId, calendarData]);

  const team = useMemo(() => {
    if (programme.teamId) {
      return (
        scopedTeams.find((t) => t.id === programme.teamId) ??
        meData?.team ??
        scopedTeams[0]
      );
    }
    return meData?.team ?? scopedTeams[0];
  }, [programme.teamId, scopedTeams, meData?.team]);

  const isMainAdmin = meData?.role === "admin";
  const userTeamId = meData?.team?.id;
  const canEditProgramme =
    isMainAdmin ||
    Boolean(userTeamId && programme.teamId && programme.teamId === userTeamId);

  const [extraLeaderIds, setExtraLeaderIds] = useState<string[]>([]);
  const [removedLeaderIds, setRemovedLeaderIds] = useState<string[]>([]);
  const teamLeaderIds = useMemo(
    () =>
      Array.from(new Set([...team.leaderIds, ...extraLeaderIds])).filter(
        (id) => !removedLeaderIds.includes(id)
      ),
    [team.leaderIds, extraLeaderIds, removedLeaderIds]
  );

  const style = getTeamPortalStyle(team.color);

  const teamLeaders = useMemo(
    () =>
      teamLeaderIds
        .map((id) => leaders.find((l) => l.id === id))
        .filter((l): l is TeamLeaderProfile => Boolean(l)),
    [teamLeaderIds, leaders]
  );

  const activeLeader =
    (meData?.role === "leader" ? meData.leader : null) ??
    teamLeaders[0] ??
    scopedLeaders[0];

  const teamStudents = useMemo(
    () => students.filter((s) => s.active && s.teamId === team.id),
    [students, team.id]
  );

  const attendanceSession = useMemo(
    () => sessions.find((s) => s.id === programme.id) ?? null,
    [sessions, programme.id]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const selectTab = (nextTab: TeamProgrammeTab) => {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const nextUrl =
        nextTab === "overview"
          ? `/team/programmes/${programme.id}`
          : `/team/programmes/${programme.id}/${nextTab}`;
      window.history.replaceState(null, "", nextUrl);
    }
  };

  // ---------- Attendance ----------
  const statusKey = (studentId: string) =>
    `${attendanceSession?.id ?? programme.id}:${studentId}`;

  const getStatus = (studentId: string): AttendanceStatus =>
    statuses[statusKey(studentId)] ??
    attendanceSession?.records.find((r) => r.studentId === studentId)?.status ??
    "present";

  const setStatus = (studentId: string, status: AttendanceStatus) => {
    setStatuses((prev) => ({
      ...prev,
      [statusKey(studentId)]: status,
    }));
  };

  const sessionStats = useMemo(() => {
    let present = 0;
    let late = 0;
    let excused = 0;
    let absent = 0;
    for (const student of teamStudents) {
      const status = getStatus(student.id);
      if (status === "present") present += 1;
      else if (status === "late") late += 1;
      else if (status === "excused") excused += 1;
      else absent += 1;
    }
    const total = teamStudents.length;
    const attended = present + late;
    return {
      present,
      late,
      excused,
      absent,
      attended,
      total,
      pct: total > 0 ? (attended / total) * 100 : 0,
    };
    // getStatus derives from statuses/session state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamStudents, statuses, attendanceSession]);

  const handleMarkAllPresent = () => {
    setStatuses((prev) => {
      const next = { ...prev };
      for (const student of teamStudents) {
        next[statusKey(student.id)] = "present";
      }
      return next;
    });
    showToast(`Marked all ${teamStudents.length} students present`);
  };

  const handleSaveAttendance = () => {
    showToast(
      `Attendance saved for ${programme.title} (#${programme.sequenceNo})`
    );
  };

  const handleExportCsv = () => {
    const headers = [
      "Admission No",
      "Name",
      "Class",
      "Status",
      "Programme",
    ];
    const rows = teamStudents.map((student) => [
      student.admissionNo,
      `"${student.name.replace(/"/g, '""')}"`,
      student.className,
      ATT_META[getStatus(student.id)].label,
      `"${programme.title.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${team.id}-${programme.id}-attendance.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${teamStudents.length} attendance row(s)`);
  };

  // ---------- Leads ----------
  const [addLeadOpen, setAddLeadOpen] = useState(false);
  const [newLeadName, setNewLeadName] = useState("");
  const [newLeadEmail, setNewLeadEmail] = useState("");

  const handleAddLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim() || !newLeadEmail.trim()) return;
    if (teamLeaderIds.length >= 3) {
      showToast("Each programme supports up to 3 leads");
      return;
    }
    const created: TeamLeaderProfile = {
      id: `ldr-${Date.now()}`,
      name: newLeadName.trim(),
      email: newLeadEmail.trim().toLowerCase(),
      teamId: team.id,
      availabilityPct: 88,
      tasksCount: 1,
      avatarGradient: style.avatarGradient,
    };
    setExtraLeaders((prev) => [created, ...prev]);
    setExtraLeaderIds((prev) => [...prev, created.id]);
    setNewLeadName("");
    setNewLeadEmail("");
    setAddLeadOpen(false);
    showToast(`Added programme lead ${created.name}`);
  };

  const handleRemoveLead = (leaderId: string) => {
    setRemovedLeaderIds((prev) => [...prev, leaderId]);
    const leader = leaders.find((l) => l.id === leaderId);
    showToast(`Removed ${leader?.name ?? "lead"} from this programme`);
  };

  // ---------- Todos ----------
  const [todoStatusFilter, setTodoStatusFilter] = useState<
    "all" | TodoStatus
  >("all");
  const [addTodoOpen, setAddTodoOpen] = useState(false);
  const [newTodoTitle, setNewTodoTitle] = useState("");
  const [newTodoDesc, setNewTodoDesc] = useState("");
  const [newTodoCategory, setNewTodoCategory] =
    useState<TodoCategory>("team-prep");
  const [newTodoPriority, setNewTodoPriority] = useState<TodoPriority>("medium");
  const [newTodoDueDate, setNewTodoDueDate] = useState(programme.date);
  const [newTodoSubtasksText, setNewTodoSubtasksText] = useState(
    "Confirm speaker list\nRehearse anchor transitions"
  );
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [newInlineSubtask, setNewInlineSubtask] = useState("");
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editTodoTitle, setEditTodoTitle] = useState("");
  const [editTodoDesc, setEditTodoDesc] = useState("");
  const [editTodoPriority, setEditTodoPriority] =
    useState<TodoPriority>("medium");
  const [editTodoDueDate, setEditTodoDueDate] = useState("");

  const scopedTodos = useMemo(
    () =>
      todos.filter(
        (t) => t.teamId === team.id || t.teamId === "general"
      ),
    [todos, team.id]
  );

  const filteredTodos = useMemo(
    () =>
      scopedTodos.filter((t) => {
        const status = deriveTaskStatus(t.subtasks);
        if (todoStatusFilter !== "all" && status !== todoStatusFilter) {
          return false;
        }
        return true;
      }),
    [scopedTodos, todoStatusFilter]
  );

  const openTodoCount = useMemo(
    () =>
      scopedTodos.filter((t) => deriveTaskStatus(t.subtasks) !== "completed")
        .length,
    [scopedTodos]
  );

  const detailTask = useMemo(
    () => todos.find((t) => t.id === detailTaskId) ?? null,
    [todos, detailTaskId]
  );

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    const task = todos.find((item) => item.id === taskId);
    const subtask = task?.subtasks.find((item) => item.id === subtaskId);
    if (!task || !subtask) return;
    if (!canEditProgramme) {
      showToast("View-only: only the assigned team can edit this task");
      return;
    }
    toggleSubtaskMutation.mutate(
      { todoId: taskId, subtaskId, done: !subtask.done },
      {
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to update subtask"
          );
        },
      }
    );
  };

  const handleAddProgrammeTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditProgramme) {
      showToast("View-only: only the assigned team can add tasks");
      return;
    }
    if (!newTodoTitle.trim()) return;
    const lines = newTodoSubtasksText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const title = newTodoTitle.trim();
    createTodoMutation.mutate(
      {
        title,
        description:
          newTodoDesc.trim() ||
          `Programme task for ${programme.title} (#${programme.sequenceNo}).`,
        category: newTodoCategory,
        teamId: team.id,
        priority: newTodoPriority,
        dueDate: newTodoDueDate || programme.date,
        leadAssigneeId: activeLeader?.id ?? "admin",
        subtasks: lines.length > 0 ? lines : ["Review programme checklist"],
      },
      {
        onSuccess: () => {
          setNewTodoTitle("");
          setNewTodoDesc("");
          setAddTodoOpen(false);
          showToast(`Created task "${title}"`);
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to create task"
          );
        },
      }
    );
  };

  const handleAddInlineSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailTask || !newInlineSubtask.trim()) return;
    if (!canEditProgramme || (!isMainAdmin && detailTask.teamId === "general")) {
      showToast("View-only: only the assigned team can add subtasks");
      return;
    }
    const text = newInlineSubtask.trim();
    addSubtaskMutation.mutate(
      {
        todoId: detailTask.id,
        title: text,
        assigneeId: detailTask.leadAssigneeId,
      },
      {
        onSuccess: () => {
          setNewInlineSubtask("");
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to add subtask"
          );
        },
      }
    );
  };

  const handleOpenEditTodo = (task: AdminTodoTask) => {
    if (!canEditProgramme || (!isMainAdmin && task.teamId === "general")) {
      showToast(
        task.teamId === "general"
          ? "General tasks can only be edited by Main Admin"
          : "View-only: only the assigned team can edit this task"
      );
      return;
    }
    setEditingTodoId(task.id);
    setEditTodoTitle(task.title);
    setEditTodoDesc(task.description);
    setEditTodoPriority(task.priority);
    setEditTodoDueDate(task.dueDate);
  };

  const handleSaveEditTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTodoId || !editTodoTitle.trim()) return;
    updateTodoMutation.mutate(
      {
        id: editingTodoId,
        title: editTodoTitle.trim(),
        description: editTodoDesc.trim(),
        priority: editTodoPriority,
        dueDate: editTodoDueDate,
      },
      {
        onSuccess: () => {
          setEditingTodoId(null);
          showToast(`Updated "${editTodoTitle.trim()}"`);
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to update task"
          );
        },
      }
    );
  };

  const handleDeleteTodo = (task: AdminTodoTask) => {
    if (!canEditProgramme || (!isMainAdmin && task.teamId === "general")) {
      showToast("View-only: only the assigned team can delete this task");
      return;
    }
    deleteTodoMutation.mutate(task.id, {
      onSuccess: () => {
        setDetailTaskId(null);
        showToast("Task deleted");
      },
      onError: (err) => {
        showToast(
          err instanceof Error ? err.message : "Failed to delete task"
        );
      },
    });
  };

  const handleDeleteInlineSubtask = (
    task: AdminTodoTask,
    subtaskId: string
  ) => {
    if (!canEditProgramme || (!isMainAdmin && task.teamId === "general")) {
      showToast("View-only: only the assigned team can edit subtasks");
      return;
    }
    deleteSubtaskMutation.mutate(
      { todoId: task.id, subtaskId },
      {
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to remove subtask"
          );
        },
      }
    );
  };

  // ---------- Settings ----------
  const [settings, setSettings] = useState<TeamProgrammeSettings>(() => ({
    ...DEFAULT_TEAM_PROGRAMME_SETTINGS,
    notes: programme.notes,
  }));
  const [draftSettings, setDraftSettings] =
    useState<TeamProgrammeSettings>(settings);

  useEffect(() => {
    const synced: TeamProgrammeSettings = {
      ...DEFAULT_TEAM_PROGRAMME_SETTINGS,
      notes: programme.notes,
    };
    setSettings(synced);
    setDraftSettings(synced);
  }, [programme.id, programme.notes]);

  const settingsDirty = useMemo(
    () =>
      draftSettings.notes.trim() !== settings.notes.trim() ||
      draftSettings.attendanceReminder !== settings.attendanceReminder ||
      draftSettings.posterReadyNotify !== settings.posterReadyNotify ||
      draftSettings.rosterSelfServe !== settings.rosterSelfServe,
    [draftSettings, settings]
  );

  const handleSaveSettings = () => {
    if (!canEditProgramme) {
      showToast("Only the assigned team can edit this programme");
      return;
    }
    const nextNotes = draftSettings.notes.trim();
    updateProgrammeMutation.mutate(
      {
        id: programme.id,
        topic: nextNotes || programme.topic,
      },
      {
        onSuccess: () => {
          setSettings({ ...draftSettings, notes: nextNotes });
          showToast("Programme details saved");
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to save programme"
          );
        },
      }
    );
  };

  const [assignRole, setAssignRole] = useState("Speaker");
  const [assignStudentId, setAssignStudentId] = useState(
    () => students[0]?.id ?? ""
  );
  const [assignSpeechTopic, setAssignSpeechTopic] = useState("");

  useEffect(() => {
    if (!assignStudentId && students.length > 0) {
      setAssignStudentId(students[0].id);
    }
  }, [assignStudentId, students]);

  const programmeRoles = programme.roles;

  const handleAssignRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditProgramme) {
      showToast("Only the assigned team can edit stage roles");
      return;
    }
    const st = students.find((s) => s.id === assignStudentId);
    if (!st) return;
    assignRoleMutation.mutate(
      {
        programmeId: programme.id,
        role: assignRole,
        studentId: st.id,
        studentName: st.name,
        className: st.className,
        teamId: st.teamId,
        speechTitle: assignSpeechTopic.trim() || undefined,
      },
      {
        onSuccess: () => {
          setAssignSpeechTopic("");
          showToast(`Assigned ${assignRole} to ${st.name.split(" (")[0]}`);
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to assign role"
          );
        },
      }
    );
  };

  const handleRemoveRole = (roleId: string) => {
    if (!canEditProgramme) {
      showToast("Only the assigned team can edit stage roles");
      return;
    }
    removeRoleMutation.mutate(
      { programmeId: programme.id, roleId },
      {
        onSuccess: () => {
          showToast("Role removed from programme");
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to remove role"
          );
        },
      }
    );
  };

  if ((isProgrammesLoading && !programmesData) || (isMeLoading && !meData)) {
    return (
      <div className="min-h-screen w-full bg-[#F2F3F6] p-4 lg:flex lg:h-screen lg:gap-4">
        <div className="hidden h-full w-[250px] shrink-0 animate-pulse rounded-2xl bg-white/80 lg:block" />
        <div className="flex-1 animate-pulse rounded-[28px] bg-white/80 p-8">
          <div className="h-7 w-64 rounded bg-slate-200" />
          <div className="mt-4 h-4 w-96 rounded bg-slate-100" />
          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="h-64 rounded-2xl bg-slate-100 lg:col-span-7" />
            <div className="h-64 rounded-2xl bg-slate-100 lg:col-span-5" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <TeamPortalShell
      team={team}
      teams={scopedTeams}
      activeLeader={activeLeader}
      activeSection="overview"
      activeProgrammeTab={activeTab}
      programmeTitle={programme.title}
      programmeSequenceNo={programme.sequenceNo}
      badges={{ todos: openTodoCount }}
      onSelectSection={(section) => router.push(`/team/${section}`)}
      onSelectProgrammeTab={selectTab}
      onSelectTeam={(nextTeamId) => {
        const nextTeam = scopedTeams.find((t) => t.id === nextTeamId);
        showToast(
          nextTeam
            ? `Programme workspaces stay scoped to ${team.name}`
            : "Team is fixed to the presenting team"
        );
      }}
      toastMessage={toast}
    >
      {/* TAB: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="mt-6 space-y-6">
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      Slot #{programme.sequenceNo}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${programme.status === "done"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-sky-50 text-[#234B84]"
                        }`}
                    >
                      {programme.status === "done" ? "Completed" : "Planned"}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${programme.posterReady
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-800"
                        }`}
                    >
                      {programme.posterReady ? "Poster ready" : "Poster draft"}
                    </span>
                    {!canEditProgramme && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        View-only
                      </span>
                    )}
                    {isProgrammesFetching && !isProgrammesLoading && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-[#234B84] ring-1 ring-sky-200/80">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
                        Syncing
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                      {programme.title}
                    </h2>
                    <BadgeCheck
                      className="h-5 w-5 fill-[#2563EB] text-white"
                      aria-label="Programme record"
                    />
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#234B84]">
                    {programme.topic}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${style.softPillClass}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${style.dotClass}`}
                    aria-hidden="true"
                  />
                  {team.name}
                </span>
              </div>

              <div className="mt-4 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  {programme.dateDisplay} · {programme.meetingTime}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  {programme.venue}
                </p>
                <p className="flex items-center gap-1.5">
                  <ClipboardCheck className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  {programme.attendanceLabel}
                </p>
                <p className="flex items-center gap-1.5">
                  <Mic2 className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  {programmeRoles.length} stage role(s)
                </p>
              </div>

              <p className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-600">
                {programme.notes || "No coordinator notes recorded yet."}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => selectTab("attendance")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <ClipboardCheck className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Open Attendance
                </button>
                <button
                  type="button"
                  onClick={() => selectTab("todos")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <ListTodo className="h-3.5 w-3.5 text-[#234B84]" aria-hidden="true" />
                  Programme Checklist
                </button>
                <Link
                  href="/team/calendar"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Rotation Calendar
                </Link>
              </div>
            </article>

            <div className="space-y-6 lg:col-span-5">
              <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6">
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Stage Role Lineup
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Roles published for slot #{programme.sequenceNo}
                </p>
                <div className="mt-4 space-y-2">
                  {programmeRoles.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                      No roles assigned yet. Coordinators are preparing the
                      lineup.
                    </p>
                  ) : (
                    programmeRoles.map((role) => {
                      const student = students.find(
                        (s) => s.id === role.studentId
                      );
                      return (
                        <div
                          key={role.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar
                              name={role.studentName}
                              src={student?.avatarUrl}
                              size="sm"
                              fallbackGradient={style.avatarGradient}
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-900">
                                {role.studentName.split(" (")[0]}
                              </p>
                              <p className="truncate text-[11px] text-slate-500">
                                {role.className} · {role.speechTitle ?? role.role}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                            {role.role}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </article>

              <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-slate-900">
                      {team.name} Snapshot
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Presenting team readiness for this programme
                    </p>
                  </div>
                  <Link
                    href="/team/students"
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-[#234B84]"
                  >
                    Roster
                  </Link>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-2 py-2.5">
                    <p className="text-[10px] font-medium text-slate-400">Attendance</p>
                    <p className="text-sm font-semibold tabular-nums text-slate-900">
                      {team.attendancePct}%
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-2 py-2.5">
                    <p className="text-[10px] font-medium text-slate-400">Members</p>
                    <p className="text-sm font-semibold tabular-nums text-slate-900">
                      {teamStudents.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-2 py-2.5">
                    <p className="text-[10px] font-medium text-slate-400">Leads</p>
                    <p className="text-sm font-semibold tabular-nums text-slate-900">
                      {teamLeaders.length}/3
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <DotProgressMeter
                    pct={team.attendancePct}
                    barClass={style.barClass}
                    dots={28}
                    ariaLabel={`${team.name} attendance`}
                  />
                </div>
              </article>
            </div>
          </section>
        </div>
      )}

      {/* TAB: ATTENDANCE */}
      {activeTab === "attendance" && (
        <div className="mt-6 space-y-6">
          <section className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {programme.title} Attendance
              </h1>
              <p className="mt-2 max-w-xl text-sm text-sky-100/90">
                Mark {team.name} turnout for slot #{programme.sequenceNo} (
                {programme.dateDisplay}), review exceptions, and save the sheet
                for the main admin.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {canEditProgramme ? (
                  <>
                    <button
                      type="button"
                      onClick={handleMarkAllPresent}
                      className="inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-2 text-sm font-medium text-white ring-1 ring-white/30 backdrop-blur-md transition hover:bg-white/25"
                    >
                      <CheckCircle2 className="h-4 w-4 text-sky-100" aria-hidden="true" />
                      Mark all present
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveAttendance}
                      className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
                    >
                      <Save className="h-4 w-4 text-sky-300" aria-hidden="true" />
                      Save attendance
                    </button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-medium text-white ring-1 ring-white/30 backdrop-blur-md">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    View-only · Only {programme.teamId ? team.name : "Main Admin"} can edit
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-2 rounded-full bg-white/15 px-5 py-2 text-sm font-medium text-white ring-1 ring-white/30 backdrop-blur-md transition hover:bg-white/25"
                >
                  <Download className="h-4 w-4 text-sky-100" aria-hidden="true" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="flex lg:col-span-5 lg:justify-end">
              <div className="relative w-full max-w-[500px] pt-4 lg:ml-auto">
                <div
                  aria-hidden="true"
                  className="absolute inset-x-7 top-0 h-10 rounded-[22px] border border-white/15 bg-white/10"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-3.5 top-2 h-10 rounded-[23px] border border-white/20 bg-white/15"
                />
                <div className="relative rounded-[24px] border border-white/30 bg-gradient-to-br from-sky-300/35 via-sky-400/25 to-blue-600/30 p-6 text-center text-white shadow-xl shadow-blue-950/15 backdrop-blur-xl">
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/95">
                    Slot #{programme.sequenceNo} ·{" "}
                    {attendanceSession ? "Recorded session" : "Upcoming session"}
                  </p>
                  <p className="mt-3 font-sans text-[34px] font-semibold tracking-tight tabular-nums text-white sm:text-[38px]">
                    {sessionStats.total > 0
                      ? `${sessionStats.pct.toFixed(1)}%`
                      : "—"}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-white/85 tabular-nums">
                    {sessionStats.attended} of {sessionStats.total} active{" "}
                    {team.shortName} students attended
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-2 text-[11px] font-semibold text-white">
                    {ATT_ORDER.map((status) => (
                      <span
                        key={status}
                        className="rounded-full bg-white/20 px-2 py-0.5"
                      >
                        {ATT_META[status].short}: {sessionStats[status]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span className="font-medium text-slate-700">Leader</span>
                <span className="mx-1">/</span>
                <span>{team.shortName}</span>
                <span className="mx-1">/</span>
                <span className="font-mono font-medium text-slate-800">
                  /team/programmes/{programme.id}/attendance
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${style.softPillClass}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${style.dotClass}`}
                  aria-hidden="true"
                />
                {team.name} · own team only
              </span>
            </div>

            <div className="px-5 pb-6 pt-6 sm:px-7">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                  Programme Attendance Sheet
                </h2>
                <BadgeCheck
                  className="h-5 w-5 fill-[#2563EB] text-white"
                  aria-label="Programme attendance sheet"
                />
              </div>
              <p className="mt-1.5 text-sm text-slate-500">
                {programme.dateDisplay} · {programme.title} — {programme.topic}
              </p>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th scope="col" className="w-32 px-4 py-3">
                        Admission No
                      </th>
                      <th scope="col" className="min-w-48 px-4 py-3">
                        Student
                      </th>
                      <th scope="col" className="min-w-32 px-4 py-3">
                        Team
                      </th>
                      <th scope="col" className="min-w-24 px-4 py-3">
                        Class
                      </th>
                      <th scope="col" className="min-w-36 px-4 py-3">
                        Session Status
                      </th>
                      <th scope="col" className="min-w-40 px-4 py-3 text-right">
                        Quick Override
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                    {teamStudents.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-10 text-center text-xs text-slate-500"
                        >
                          No active students in {team.name} yet.
                        </td>
                      </tr>
                    ) : (
                      teamStudents.map((student) => {
                        const current = getStatus(student.id);
                        const badge = ATT_META[current];
                        return (
                          <tr
                            key={student.id}
                            className="transition hover:bg-slate-50/70"
                          >
                            <td className="border-r border-slate-100 px-4 py-3 font-mono text-xs font-medium tabular-nums text-slate-600">
                              {student.admissionNo}
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <Avatar
                                  name={student.name}
                                  src={student.avatarUrl}
                                  size="sm"
                                  fallbackGradient={style.avatarGradient}
                                />
                                <Link
                                  href={`/team/students/${student.id}`}
                                  className="font-medium text-slate-900 transition hover:text-[#234B84] hover:underline"
                                >
                                  {student.name.replace(/ \(.*\)$/, "")}
                                </Link>
                              </div>
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3">
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                                <span
                                  className={`h-2 w-2 rounded-full ${style.dotClass}`}
                                  aria-hidden="true"
                                />
                                {team.shortName}
                              </span>
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3 text-slate-600">
                              {student.className}
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.pillClass}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${badge.activeClass.split(" ")[0]}`}
                                  aria-hidden="true"
                                />
                                {badge.label}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div
                                role="group"
                                aria-label={`Quick override attendance for ${student.name}`}
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-50/90 p-0.5"
                              >
                                {ATT_ORDER.map((status) => {
                                  const active = current === status;
                                  return (
                                    <button
                                      key={status}
                                      type="button"
                                      aria-pressed={active}
                                      aria-label={`Mark ${student.name} as ${ATT_META[status].label}`}
                                      title={ATT_META[status].label}
                                      onClick={() => {
                                        if (!canEditProgramme) {
                                          showToast("View-only: only the assigned team can edit");
                                          return;
                                        }
                                        setStatus(student.id, status);
                                        showToast(
                                          `Marked ${student.name.split(" (")[0]} as ${ATT_META[status].label}`
                                        );
                                      }}
                                      disabled={!canEditProgramme}
                                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition ${
                                        active
                                          ? ATT_META[status].activeClass
                                          : "text-slate-500 hover:bg-white hover:text-slate-900"
                                      }`}
                                    >
                                      {ATT_META[status].short}
                                    </button>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 rounded-2xl bg-slate-50/80 px-4 py-3 text-[11.5px] text-slate-500 ring-1 ring-slate-100">
                {attendanceSession
                  ? `Submitted by ${attendanceSession.submittedByCount} leader(s) · last marked ${attendanceSession.records[0]?.markedAt ?? "—"}.`
                  : "Attendance opens once this Tuesday session starts. Marks stay in this preview session until saved."}
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB: LEADS */}
      {activeTab === "leads" && (
        <div className="mt-6 space-y-6">
          <section className="overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Programme Roles &amp; Assigned Students ({programmeRoles.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Stage roles, speakers, and cues assigned for {programme.title}.
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                {programmeRoles.length} assigned
              </span>
            </div>

            {canEditProgramme ? (
              <form
                onSubmit={handleAssignRole}
                className="grid grid-cols-1 gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3 sm:grid-cols-12 sm:px-6"
              >
                <div className="sm:col-span-3">
                  <CustomSelect
                    ariaLabel="Select role"
                    size="sm"
                    value={assignRole}
                    onChange={setAssignRole}
                    options={[
                      { value: "Inaugurator", label: "Inaugurator" },
                      { value: "Chair", label: "Chair" },
                      { value: "Anchor", label: "Anchor" },
                      { value: "Speaker", label: "Speaker" },
                      { value: "Vote of Thanks", label: "Vote of Thanks" },
                      { value: "Setup", label: "Setup" },
                    ]}
                  />
                </div>
                <div className="sm:col-span-4">
                  <CustomSelect
                    ariaLabel="Select student"
                    size="sm"
                    value={assignStudentId}
                    onChange={setAssignStudentId}
                    options={students.map((st) => ({
                      value: st.id,
                      label: `${st.name.split(" (")[0]} (${st.className})`,
                    }))}
                  />
                </div>
                <input
                  type="text"
                  value={assignSpeechTopic}
                  onChange={(e) => setAssignSpeechTopic(e.target.value)}
                  placeholder="Speech title / cue (optional)"
                  aria-label="Speech title or cue"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none sm:col-span-3"
                />
                <button
                  type="submit"
                  disabled={assignRoleMutation.isPending}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#12161E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60 sm:col-span-2"
                >
                  <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Assign Role
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500 sm:px-6">
                <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>
                  View-only · Only{" "}
                  {programme.teamId ? team.name : "Main Admin"} can edit stage
                  roles for this programme.
                </span>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200/80 bg-slate-50/90 text-xs font-medium text-slate-500">
                  <tr>
                    <th scope="col" className="border-r border-slate-100 px-5 py-3 sm:px-6">Role</th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Student</th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Team</th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Class</th>
                    <th scope="col" className="border-r border-slate-100 px-4 py-3">Speech / Cue</th>
                    <th scope="col" className="py-3 pl-4 pr-5 text-right sm:pr-6">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                  {programmeRoles.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-xs text-slate-500">
                        No roles assigned yet for this programme.
                      </td>
                    </tr>
                  ) : (
                    programmeRoles.map((r) => {
                      const st = students.find((s) => s.id === r.studentId);
                      const rMeta = r.teamId === team.id ? { avatarGradient: "from-emerald-500 to-teal-600", dotClass: "bg-emerald-500", shortName: team.name.replace("Team ", "") } : undefined;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/70">
                          <td className="border-r border-slate-100 px-5 py-3.5 sm:px-6">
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
                                fallbackGradient={rMeta?.avatarGradient ?? "from-sky-500 to-blue-600"}
                              />
                              <Link
                                href={`/team/students/${r.studentId}`}
                                className="font-medium text-slate-900 transition hover:text-[#234B84] hover:underline"
                              >
                                {r.studentName.split(" (")[0]}
                              </Link>
                            </div>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                              <span className={`h-2 w-2 rounded-full ${rMeta?.dotClass ?? "bg-slate-400"}`} aria-hidden="true" />
                              {rMeta?.shortName ?? r.teamId}
                            </span>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3.5 text-slate-600">
                            {r.className}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3.5 text-slate-600">
                            {r.speechTitle ?? "—"}
                          </td>
                          <td className="py-3.5 pl-4 pr-5 text-right sm:pr-6">
                            {canEditProgramme ? (
                              <button
                                type="button"
                                onClick={() => handleRemoveRole(r.id)}
                                aria-label={`Remove ${r.role}`}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Programme Leads ({teamLeaders.length}/3)
                  </h2>
                  <BadgeCheck
                    className="h-5 w-5 fill-[#2563EB] text-white"
                    aria-label="Programme lead roster"
                  />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Leads coordinate {programme.title} for {team.name} — roles,
                  attendance and stage cues.
                </p>
              </div>
              {canEditProgramme && (
                <button
                  type="button"
                  onClick={() => setAddLeadOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Add Lead
                </button>
              )}
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {teamLeaders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 md:col-span-3">
                  No leads assigned yet. Use “Add Lead” to appoint up to 3
                  coordinators.
                </div>
              ) : (
                teamLeaders.map((ldr, idx) => (
                  <article
                    key={ldr.id}
                    className="flex flex-col justify-between rounded-[20px] border border-slate-200/85 bg-slate-50/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          name={ldr.name}
                          src={ldr.avatarUrl}
                          size="lg"
                          fallbackGradient={ldr.avatarGradient}
                        />
                        <div className="min-w-0">
                          <span className="inline-flex rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                            Lead #{idx + 1}
                          </span>
                          <h3 className="mt-1 truncate text-sm font-semibold text-slate-950">
                            {ldr.name}
                          </h3>
                          <p className="flex items-center gap-1 truncate font-mono text-[11px] text-slate-500">
                            <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                            {ldr.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLead(ldr.id)}
                        aria-label={`Remove lead ${ldr.name}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-slate-200/70 pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          Weekly Availability
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900">
                          {ldr.availabilityPct}% · {ldr.tasksCount} tasks
                        </span>
                      </div>
                      <DotProgressMeter
                        pct={ldr.availabilityPct}
                        barClass={style.barClass}
                        dots={20}
                        ariaLabel={`${ldr.name} availability`}
                      />
                    </div>
                  </article>
                ))
              )}
            </div>

            <p className="mt-4 rounded-2xl bg-slate-50/80 px-4 py-3 text-[11.5px] text-slate-500 ring-1 ring-slate-100">
              Leads added here receive programme reminders and can mark this
              programme’s attendance sheet.
            </p>
          </section>
        </div>
      )}

      {/* TAB: TODOS */}
      {activeTab === "todos" && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 rounded-[24px] border border-white/80 bg-white p-4 shadow-xl shadow-blue-950/10 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Filter programme tasks by status"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
              >
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "in-progress", label: "In Progress" },
                    { id: "upcoming", label: "Upcoming" },
                    { id: "completed", label: "Completed" },
                  ] as const
                ).map((item) => {
                  const active = todoStatusFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTodoStatusFilter(item.id)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${active
                        ? "bg-white text-slate-950 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {openTodoCount} open task(s)
              </span>
            </div>

            {canEditProgramme && (
              <button
                type="button"
                onClick={() => setAddTodoOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                New Programme Task
              </button>
            )}
          </div>

          {filteredTodos.length === 0 ? (
            <div className="rounded-[24px] border border-white/80 bg-white p-10 text-center shadow-xl shadow-blue-950/10">
              <CheckCircle2
                className="mx-auto h-9 w-9 text-emerald-500"
                aria-hidden="true"
              />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No tasks match this filter for {programme.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Create a new checklist card scoped to this programme.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredTodos.map((task) => (
                <TodoChecklistCard
                  key={task.id}
                  task={task}
                  readOnly={!canEditProgramme}
                  onToggleSubtask={handleToggleSubtask}
                  onOpenTask={(t) => {
                    setDetailTaskId(t.id);
                    setNewInlineSubtask("");
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SETTINGS */}
      {activeTab === "settings" && (
        <div className="mt-6 overflow-hidden rounded-[24px] border border-white/80 bg-white pb-8 shadow-xl shadow-blue-950/10">
          <div className="p-4 pb-0 sm:p-5 sm:pb-0">
            <div
              className={`h-32 w-full rounded-[20px] bg-gradient-to-r ${style.bannerGradient} sm:h-36`}
            />
          </div>

          <div className="px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <div className="flex -mt-10 rounded-2xl bg-white p-0.5 shadow-lg ring-1 ring-slate-200/70 sm:-mt-12">
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${style.avatarGradient} text-lg font-semibold text-white sm:h-20 sm:w-20`}
                  >
                    #{programme.sequenceNo}
                  </div>
                </div>
                <div className="pb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg font-semibold text-slate-900 sm:text-xl">
                      {programme.title}
                    </span>
                    <BadgeCheck
                      className="h-5 w-5 fill-[#2563EB] text-white"
                      aria-label="Programme workspace"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Slot #{programme.sequenceNo} · {team.name} ·{" "}
                    {programme.dateDisplay}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {!canEditProgramme && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    View-only
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setDraftSettings(settings)}
                  disabled={!settingsDirty || !canEditProgramme}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={
                    !canEditProgramme || updateProgrammeMutation.isPending
                  }
                  className="rounded-xl bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {updateProgrammeMutation.isPending
                    ? "Saving..."
                    : settingsDirty
                      ? "Save changes *"
                      : "Save changes"}
                </button>
              </div>
            </div>

            <div className="mt-7 divide-y divide-slate-100 py-2">
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Programme details
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Read-only slot information managed by the main admin.
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:col-span-7 lg:max-w-lg">
                  {[
                    { label: "Programme", value: programme.title },
                    { label: "Topic", value: programme.topic },
                    { label: "Tuesday", value: programme.dateDisplay },
                    { label: "Time", value: programme.meetingTime },
                    { label: "Venue", value: programme.venue },
                    {
                      label: "Status",
                      value:
                        programme.status === "done" ? "Completed" : "Planned",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <p className="text-[11px] font-medium text-slate-400">
                        {item.label}
                      </p>
                      <p className="mt-0.5 truncate text-[12.5px] font-semibold text-slate-900">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Leader notes
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Shared notes for co-leaders preparing this programme.
                  </p>
                </div>
                <div className="lg:col-span-7 lg:max-w-lg">
                  <label
                    htmlFor="prog-notes"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Programme notes
                  </label>
                  <textarea
                    id="prog-notes"
                    rows={3}
                    value={draftSettings.notes}
                    disabled={!canEditProgramme}
                    readOnly={!canEditProgramme}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Reminders &amp; access
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Control which programme updates reach the leads on file.
                  </p>
                </div>
                <div className="space-y-2.5 lg:col-span-7 lg:max-w-lg">
                  {(
                    [
                      {
                        key: "attendanceReminder",
                        label: "Attendance lock reminder",
                        description:
                          "Remind leads to lock this programme’s sheet after the session.",
                      },
                      {
                        key: "posterReadyNotify",
                        label: "Poster ready notification",
                        description:
                          "Notify leads when the weekly poster is distributed.",
                      },
                      {
                        key: "rosterSelfServe",
                        label: "Co-leader roster edits",
                        description:
                          "Allow co-leaders to add students to the programme roster.",
                      },
                    ] as const
                  ).map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {row.label}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draftSettings[row.key]}
                        aria-label={`Toggle ${row.label}`}
                        disabled={!canEditProgramme}
                        onClick={() =>
                          setDraftSettings((prev) => ({
                            ...prev,
                            [row.key]: !prev[row.key],
                          }))
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-50 ${draftSettings[row.key]
                          ? "bg-[#12161E]"
                          : "bg-slate-300"
                          }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${draftSettings[row.key]
                            ? "translate-x-6"
                            : "translate-x-1"
                            }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Team &amp; global settings
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Programme settings stay scoped to this slot. Team-wide
                    options live in the team workspace.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/team/settings"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Team settings
                  </Link>
                  <Link
                    href="/admin/settings"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                  >
                    Global settings
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD PROGRAMME LEAD */}
      <AdminModal
        open={addLeadOpen}
        onClose={() => setAddLeadOpen(false)}
        title={`Add Lead · ${programme.title}`}
        subtitle={`Appoint a coordinator (up to 3) for ${team.name}.`}
      >
        <form onSubmit={handleAddLead} className="space-y-4">
          <div>
            <label
              htmlFor="new-lead-name"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Lead Full Name
            </label>
            <input
              id="new-lead-name"
              type="text"
              required
              value={newLeadName}
              onChange={(e) => setNewLeadName(e.target.value)}
              placeholder="e.g., Anand Krishnan"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="new-lead-email"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Google Email
            </label>
            <input
              id="new-lead-email"
              type="email"
              required
              value={newLeadEmail}
              onChange={(e) => setNewLeadEmail(e.target.value)}
              placeholder="leader.name@samajam.org"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAddLeadOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Add Lead
            </button>
          </div>
        </form>
      </AdminModal>

      {/* MODAL: ADD PROGRAMME TODO */}
      <AdminModal
        open={addTodoOpen}
        onClose={() => setAddTodoOpen(false)}
        title={`New Task · ${programme.title}`}
        subtitle="Creates a checklist card scoped to this programme."
        size="lg"
      >
        <form onSubmit={handleAddProgrammeTodo} className="space-y-3.5">
          <div>
            <label
              htmlFor="team-prog-todo-title"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Task Title
            </label>
            <input
              id="team-prog-todo-title"
              type="text"
              required
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
              placeholder="e.g., Confirm anchor cue cards"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="team-prog-todo-desc"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Description
            </label>
            <textarea
              id="team-prog-todo-desc"
              rows={2}
              value={newTodoDesc}
              onChange={(e) => setNewTodoDesc(e.target.value)}
              placeholder="Short note for co-leaders..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Category
              </span>
              <CustomSelect
                ariaLabel="Programme task category"
                value={newTodoCategory}
                onChange={(v) => setNewTodoCategory(v as TodoCategory)}
                options={Object.entries(TODO_CATEGORY_META).map(([k, m]) => ({
                  value: k,
                  label: m.label,
                  dotClass: m.dotClass,
                }))}
              />
            </div>
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Priority
              </span>
              <CustomSelect
                ariaLabel="Programme task priority"
                value={newTodoPriority}
                onChange={(v) => setNewTodoPriority(v as TodoPriority)}
                options={[
                  { value: "high", label: "High Priority" },
                  { value: "medium", label: "Medium Priority" },
                  { value: "low", label: "Low Priority" },
                ]}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="team-prog-todo-due"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Due Date
              </label>
              <input
                id="team-prog-todo-due"
                type="date"
                value={newTodoDueDate}
                onChange={(e) => setNewTodoDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              />
            </div>
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Lead Coordinator
              </span>
              <CustomSelect
                ariaLabel="Lead coordinator"
                value={activeLeader?.id ?? "admin"}
                onChange={() => undefined}
                options={teamLeaders.map((l) => ({
                  value: l.id,
                  label: l.name,
                }))}
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="team-prog-todo-subs"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Checklist Subtasks (one per line)
            </label>
            <textarea
              id="team-prog-todo-subs"
              rows={3}
              value={newTodoSubtasksText}
              onChange={(e) => setNewTodoSubtasksText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddTodoOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Create Task Card
            </button>
          </div>
        </form>
      </AdminModal>

      {/* MODAL: TASK DETAIL */}
      <AdminModal
        open={Boolean(detailTask)}
        onClose={() => setDetailTaskId(null)}
        title={detailTask?.title ?? "Task Details"}
        subtitle={
          detailTask
            ? `${detailTask.dueLabel} · ${detailTask.subtasks.filter((s) => s.done).length}/${detailTask.subtasks.length} completed`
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
                    onClick={() => handleToggleSubtask(detailTask.id, sub.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <RoundCheckbox
                      checked={sub.done}
                      onChange={() =>
                        handleToggleSubtask(detailTask.id, sub.id)
                      }
                      ariaLabel={`Toggle ${sub.title}`}
                    />
                    <span
                      className={`truncate text-xs font-medium ${sub.done
                        ? "text-slate-400 line-through"
                        : "text-slate-800"
                        }`}
                    >
                      {sub.title}
                    </span>
                  </button>
                  {canEditProgramme &&
                    (isMainAdmin || detailTask.teamId !== "general") && (
                      <button
                        type="button"
                        aria-label={`Remove ${sub.title}`}
                        onClick={() =>
                          handleDeleteInlineSubtask(detailTask, sub.id)
                        }
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                </div>
              ))}
            </div>
            {canEditProgramme &&
              (isMainAdmin || detailTask.teamId !== "general") && (
                <>
                  <form onSubmit={handleAddInlineSubtask} className="flex gap-2">
                    <input
                      type="text"
                      value={newInlineSubtask}
                      onChange={(e) => setNewInlineSubtask(e.target.value)}
                      placeholder="Add another checklist step..."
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
                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => handleOpenEditTodo(detailTask)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit task
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTodo(detailTask)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </>
              )}
          </div>
        )}
      </AdminModal>

      {/* MODAL: EDIT PROGRAMME TASK */}
      <AdminModal
        open={Boolean(editingTodoId)}
        onClose={() => setEditingTodoId(null)}
        title="Edit Programme Task"
        subtitle={`Update checklist card for ${programme.title}`}
        size="md"
      >
        <form onSubmit={handleSaveEditTodo} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Task title
            </label>
            <input
              type="text"
              required
              value={editTodoTitle}
              onChange={(e) => setEditTodoTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Description
            </label>
            <textarea
              rows={2}
              value={editTodoDesc}
              onChange={(e) => setEditTodoDesc(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Priority
              </label>
              <CustomSelect
                ariaLabel="Edit task priority"
                value={editTodoPriority}
                onChange={(v) => setEditTodoPriority(v as TodoPriority)}
                options={[
                  { value: "high", label: "High" },
                  { value: "medium", label: "Medium" },
                  { value: "low", label: "Low" },
                ]}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Due date
              </label>
              <input
                type="date"
                value={editTodoDueDate}
                onChange={(e) => setEditTodoDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingTodoId(null)}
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
    </TeamPortalShell>
  );
}
