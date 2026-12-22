"use client";

import React, { createContext, useContext, useMemo, useState } from "react";
import {
  INITIAL_ADMIN_TODOS,
  type AdminTodoTask,
  type TodoCategory,
  type TodoPriority,
} from "@/lib/admin-todos-mock-data";
import {
  INITIAL_PASSED_SESSIONS,
  type AttendanceStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import {
  INITIAL_CALENDAR_EVENTS,
  type CalendarEvent,
} from "@/lib/calendar-engine";
import {
  INITIAL_PROGRAMME_DETAILS,
  type ProgrammeDetailRecord,
} from "@/lib/programmes-posters-data";
import {
  INITIAL_STUDENTS,
  type StudentRecord,
} from "@/lib/students-mock-data";
import {
  INITIAL_LEADERS,
  INITIAL_MANAGED_TEAMS,
  type ManagedTeam,
  type TeamBadgeColor,
  type TeamLeaderProfile,
} from "@/lib/teams-mock-data";
import {
  INITIAL_MANAGED_USERS,
  type LoggedDeviceSession,
} from "@/lib/users-leaders-data";

export interface TeamHouseTheme {
  label: string;
  dotClass: string;
  barClass: string;
  bannerGradient: string;
  softPillClass: string;
  avatarGradient: string;
}

export const TEAM_HOUSE_THEMES: Record<TeamBadgeColor, TeamHouseTheme> = {
  emerald: {
    label: "Haritha Emerald",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
    bannerGradient: "from-[#065F46] via-[#10B981] to-[#A7F3D0]",
    softPillClass:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
    avatarGradient: "from-emerald-500 to-teal-600",
  },
  sky: {
    label: "Neela Sky",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-500",
    bannerGradient: "from-[#1E3A8A] via-[#0EA5E9] to-[#BAE6FD]",
    softPillClass:
      "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80",
    avatarGradient: "from-sky-500 to-blue-600",
  },
  amber: {
    label: "Surya Amber",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
    bannerGradient: "from-[#92400E] via-[#F59E0B] to-[#FDE68A]",
    softPillClass:
      "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
    avatarGradient: "from-amber-500 to-orange-500",
  },
  rose: {
    label: "Aruna Rose",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-500",
    bannerGradient: "from-[#881337] via-[#F43F5E] to-[#FECDD3]",
    softPillClass:
      "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80",
    avatarGradient: "from-rose-500 to-pink-600",
  },
};

export interface TeamExtraSettings {
  targetAttendancePct: number;
  defaultVenue: string;
  watchlistAlerts: boolean;
  autoPosterTheme: boolean;
  emailDigest: boolean;
  topicPresets: string[];
}

const DEFAULT_TOPIC_PRESETS = [
  "പ്രകൃതിയും മനുഷ്യനും (Nature & Us)",
  "Clean Campus, Bright Future",
  "വായനയുടെ ലോകം (The Joy of Reading)",
  "Digital Discipline for Students",
  "Kindness & Community Living",
];

function buildInitialUpcomingSession(): PassedSamajamSession {
  const activeStudents = INITIAL_STUDENTS.filter((s) => s.active);
  return {
    id: "cal-25",
    date: "2026-12-08",
    dateShort: "Dec 08",
    dateDisplay: "Tue, 8 Dec 2026",
    sequenceNo: 25,
    type: "team",
    teamId: "team-haritha",
    title: "Team Haritha Main Programme (#25)",
    topic: "പ്രകൃതിയും മനുഷ്യനും (Nature & Us)",
    submittedByCount: 3,
    records: activeStudents.map((s) => ({
      studentId: s.id,
      status: "present" as AttendanceStatus,
      markedBy: "Anjali Nair",
      markedAt: "Pending roll call",
    })),
  };
}

interface TeamAdminContextValue {
  activeLeaderId: string;
  activeLeader: TeamLeaderProfile;
  activeTeam: ManagedTeam;
  houseTheme: TeamHouseTheme;
  coLeaders: TeamLeaderProfile[];
  teamStudents: StudentRecord[];
  allStudents: StudentRecord[];
  teamTodos: AdminTodoTask[];
  allTodos: AdminTodoTask[];
  calendarEvents: CalendarEvent[];
  programmeDetails: ProgrammeDetailRecord[];
  attendanceSessions: PassedSamajamSession[];
  submittedSessionIds: string[];
  teamSettings: TeamExtraSettings;
  leaderDevices: LoggedDeviceSession[];
  toast: string | null;
  showToast: (msg: string) => void;
  switchLeaderOrTeam: (leaderOrTeamId: string) => void;
  addTeamStudent: (input: {
    name: string;
    admissionNo: string;
    className: string;
  }) => void;
  toggleStudentActive: (studentId: string) => void;
  markStudentAttendance: (
    sessionId: string,
    studentId: string,
    status: AttendanceStatus
  ) => void;
  markAllTeamPresent: (sessionId: string) => void;
  setAttendanceNote: (sessionId: string, studentId: string, note: string) => void;
  submitTeamSession: (sessionId: string) => void;
  assignProgrammeRole: (input: {
    programmeId: string;
    role: string;
    studentId: string;
    speechTitle?: string;
  }) => void;
  removeProgrammeRole: (programmeId: string, roleId: string) => void;
  updateProgrammeTopic: (programmeId: string, topic: string) => void;
  toggleTodoSubtask: (taskId: string, subtaskId: string) => void;
  addTodoSubtask: (taskId: string, title: string) => void;
  deleteTodoSubtask: (taskId: string, subtaskId: string) => void;
  createTeamTodo: (input: {
    title: string;
    description: string;
    category: TodoCategory;
    priority: TodoPriority;
    dueDate: string;
    leadAssigneeId: string;
    subtasks: string[];
  }) => void;
  saveTeamSettings: (input: {
    teamName: string;
    shortName: string;
    motto: string;
    leaderName: string;
    leaderAvailabilityPct: number;
    extra: TeamExtraSettings;
  }) => void;
  signOutDevice: (deviceId: string) => void;
  signOutAllOtherDevices: () => void;
  toggleTrustDevice: (deviceId: string) => void;
}

const TeamAdminContext = createContext<TeamAdminContextValue | null>(null);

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
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const mon = SHORT_MONTHS[Number(m[2]) - 1] ?? "Dec";
  return `${mon} ${m[3]}`;
}

export function TeamAdminProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeLeaderId, setActiveLeaderId] = useState<string>("ldr-1");
  const [teams, setTeams] = useState<ManagedTeam[]>(INITIAL_MANAGED_TEAMS);
  const [leaders, setLeaders] = useState<TeamLeaderProfile[]>(INITIAL_LEADERS);
  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [todos, setTodos] = useState<AdminTodoTask[]>(INITIAL_ADMIN_TODOS);
  const [calendarEvents] = useState<CalendarEvent[]>(INITIAL_CALENDAR_EVENTS);
  const [programmeDetails, setProgrammeDetails] = useState<
    ProgrammeDetailRecord[]
  >(INITIAL_PROGRAMME_DETAILS);
  const [attendanceSessions, setAttendanceSessions] = useState<
    PassedSamajamSession[]
  >(() => [...INITIAL_PASSED_SESSIONS, buildInitialUpcomingSession()]);
  const [submittedSessionIds, setSubmittedSessionIds] = useState<string[]>([
    "cal-21",
    "cal-22",
    "cal-23",
    "cal-24",
  ]);

  const [settingsByTeam, setSettingsByTeam] = useState<
    Record<string, TeamExtraSettings>
  >(() => {
    const map: Record<string, TeamExtraSettings> = {};
    for (const t of INITIAL_MANAGED_TEAMS) {
      map[t.id] = {
        targetAttendancePct: 85,
        defaultVenue: "Main Samajam Hall",
        watchlistAlerts: true,
        autoPosterTheme: true,
        emailDigest: true,
        topicPresets: DEFAULT_TOPIC_PRESETS,
      };
    }
    return map;
  });

  const [devicesByLeader, setDevicesByLeader] = useState<
    Record<string, LoggedDeviceSession[]>
  >(() => {
    const map: Record<string, LoggedDeviceSession[]> = {};
    for (const u of INITIAL_MANAGED_USERS) {
      map[u.id] = u.devices;
    }
    return map;
  });

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const activeLeader = useMemo(
    () => leaders.find((l) => l.id === activeLeaderId) ?? leaders[0],
    [leaders, activeLeaderId]
  );

  const activeTeam = useMemo(
    () =>
      teams.find((t) => t.id === activeLeader.teamId) ??
      teams[0],
    [teams, activeLeader.teamId]
  );

  const houseTheme = TEAM_HOUSE_THEMES[activeTeam.color] ?? TEAM_HOUSE_THEMES.sky;

  const coLeaders = useMemo(
    () => leaders.filter((l) => l.teamId === activeTeam.id),
    [leaders, activeTeam.id]
  );

  const teamStudents = useMemo(
    () => students.filter((s) => s.teamId === activeTeam.id),
    [students, activeTeam.id]
  );

  const teamTodos = useMemo(
    () => todos.filter((t) => t.teamId === activeTeam.id),
    [todos, activeTeam.id]
  );

  const teamSettings = settingsByTeam[activeTeam.id] ?? {
    targetAttendancePct: 85,
    defaultVenue: "Main Samajam Hall",
    watchlistAlerts: true,
    autoPosterTheme: true,
    emailDigest: true,
    topicPresets: DEFAULT_TOPIC_PRESETS,
  };

  const leaderDevices = devicesByLeader[activeLeader.id] ?? [];

  const switchLeaderOrTeam = (leaderOrTeamId: string) => {
    const byLeader = leaders.find((l) => l.id === leaderOrTeamId);
    if (byLeader) {
      setActiveLeaderId(byLeader.id);
      const t = teams.find((item) => item.id === byLeader.teamId);
      showToast(`Switched to ${byLeader.name} (${t?.name ?? "Team"})`);
      return;
    }
    const byTeam = teams.find((t) => t.id === leaderOrTeamId);
    if (byTeam) {
      const firstLeader = leaders.find((l) => l.teamId === byTeam.id);
      if (firstLeader) {
        setActiveLeaderId(firstLeader.id);
        showToast(`Switched to ${byTeam.name} (${firstLeader.name})`);
      }
    }
  };

  const addTeamStudent = (input: {
    name: string;
    admissionNo: string;
    className: string;
  }) => {
    const cleanName = input.name.trim();
    if (!cleanName) return;
    const adno =
      input.admissionNo.trim().toUpperCase() ||
      `KS-${120 + students.length + 1}`;
    const created: StudentRecord = {
      id: `st-${Date.now()}`,
      admissionNo: adno,
      name: cleanName,
      className: input.className,
      teamId: activeTeam.id,
      active: true,
      attendancePct: 100,
      daysPresent: 1,
      totalDays: 1,
      rolesCount: 0,
    };
    setStudents((prev) => [created, ...prev]);
    setAttendanceSessions((prev) =>
      prev.map((sess) =>
        sess.id === "cal-25"
          ? {
              ...sess,
              records: [
                ...sess.records,
                {
                  studentId: created.id,
                  status: "present",
                  markedBy: activeLeader.name,
                  markedAt: "Just added",
                },
              ],
            }
          : sess
      )
    );
    showToast(`Added ${created.name} (${created.admissionNo}) to ${activeTeam.name}`);
  };

  const toggleStudentActive = (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, active: !s.active } : s))
    );
    if (target) {
      showToast(
        `${target.name} marked ${target.active ? "Inactive" : "Active"}`
      );
    }
  };

  const markStudentAttendance = (
    sessionId: string,
    studentId: string,
    status: AttendanceStatus
  ) => {
    setAttendanceSessions((prev) =>
      prev.map((sess) => {
        if (sess.id !== sessionId) return sess;
        const exists = sess.records.some((r) => r.studentId === studentId);
        const updatedRecords = exists
          ? sess.records.map((r) =>
              r.studentId === studentId
                ? {
                    ...r,
                    status,
                    markedBy: activeLeader.name,
                    markedAt: "Updated now",
                  }
                : r
            )
          : [
              ...sess.records,
              {
                studentId,
                status,
                markedBy: activeLeader.name,
                markedAt: "Updated now",
              },
            ];
        return { ...sess, records: updatedRecords };
      })
    );
  };

  const markAllTeamPresent = (sessionId: string) => {
    const activeTeamStudentIds = new Set(
      teamStudents.filter((s) => s.active).map((s) => s.id)
    );
    setAttendanceSessions((prev) =>
      prev.map((sess) => {
        if (sess.id !== sessionId) return sess;
        return {
          ...sess,
          records: sess.records.map((r) =>
            activeTeamStudentIds.has(r.studentId)
              ? {
                  ...r,
                  status: "present",
                  markedBy: activeLeader.name,
                  markedAt: "Bulk marked",
                }
              : r
          ),
        };
      })
    );
    showToast(`Marked all active ${activeTeam.shortName} students Present`);
  };

  const setAttendanceNote = (
    sessionId: string,
    studentId: string,
    note: string
  ) => {
    setAttendanceSessions((prev) =>
      prev.map((sess) =>
        sess.id !== sessionId
          ? sess
          : {
              ...sess,
              records: sess.records.map((r) =>
                r.studentId === studentId
                  ? { ...r, note: note.trim() || undefined }
                  : r
              ),
            }
      )
    );
  };

  const submitTeamSession = (sessionId: string) => {
    setSubmittedSessionIds((prev) =>
      prev.includes(sessionId) ? prev : [...prev, sessionId]
    );
    showToast(
      `Submitted ${activeTeam.name} roll call · Verified by ${activeLeader.name}`
    );
  };

  const assignProgrammeRole = (input: {
    programmeId: string;
    role: string;
    studentId: string;
    speechTitle?: string;
  }) => {
    const st = students.find((s) => s.id === input.studentId);
    if (!st) return;
    const roleId = `role-${Date.now()}`;
    setProgrammeDetails((prev) =>
      prev.map((prog) =>
        prog.id === input.programmeId
          ? {
              ...prog,
              roles: [
                ...prog.roles,
                {
                  id: roleId,
                  role: input.role,
                  studentId: st.id,
                  studentName: st.name,
                  className: st.className,
                  teamId: st.teamId,
                  speechTitle: input.speechTitle?.trim() || undefined,
                },
              ],
            }
          : prog
      )
    );
    setStudents((prev) =>
      prev.map((s) =>
        s.id === st.id ? { ...s, rolesCount: s.rolesCount + 1 } : s
      )
    );
    showToast(`Assigned ${st.name} as ${input.role}`);
  };

  const removeProgrammeRole = (programmeId: string, roleId: string) => {
    setProgrammeDetails((prev) =>
      prev.map((prog) =>
        prog.id === programmeId
          ? { ...prog, roles: prog.roles.filter((r) => r.id !== roleId) }
          : prog
      )
    );
    showToast("Removed role assignment");
  };

  const updateProgrammeTopic = (programmeId: string, topic: string) => {
    setProgrammeDetails((prev) =>
      prev.map((prog) =>
        prog.id === programmeId ? { ...prog, topic } : prog
      )
    );
    showToast("Updated programme theme topic");
  };

  const toggleTodoSubtask = (taskId: string, subtaskId: string) => {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, done: !s.done } : s
              ),
            }
          : t
      )
    );
  };

  const addTodoSubtask = (taskId: string, title: string) => {
    if (!title.trim()) return;
    setTodos((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [
                ...t.subtasks,
                {
                  id: `sub-${Date.now()}`,
                  title: title.trim(),
                  done: false,
                  assigneeId: activeLeader.id,
                },
              ],
            }
          : t
      )
    );
  };

  const deleteTodoSubtask = (taskId: string, subtaskId: string) => {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
          : t
      )
    );
  };

  const createTeamTodo = (input: {
    title: string;
    description: string;
    category: TodoCategory;
    priority: TodoPriority;
    dueDate: string;
    leadAssigneeId: string;
    subtasks: string[];
  }) => {
    const idSeed = Date.now();
    const created: AdminTodoTask = {
      id: `todo-${idSeed}`,
      title: input.title.trim(),
      description:
        input.description.trim() ||
        `${activeTeam.name} checklist created by ${activeLeader.name}.`,
      category: input.category,
      teamId: activeTeam.id,
      priority: input.priority,
      dueDate: input.dueDate || "2026-12-15",
      dueLabel: formatDueLabel(input.dueDate || "2026-12-15"),
      leadAssigneeId: input.leadAssigneeId,
      assigneeIds: Array.from(
        new Set([input.leadAssigneeId, ...coLeaders.map((c) => c.id)])
      ),
      timelineGroup: "week",
      timelineTimeLabel: `Due ${formatDueLabel(input.dueDate || "2026-12-15")}`,
      subtasks: input.subtasks.map((line, i) => ({
        id: `sub-${idSeed}-${i}`,
        title: line,
        done: false,
        assigneeId: input.leadAssigneeId,
      })),
    };
    setTodos((prev) => [created, ...prev]);
    showToast(`Created task "${created.title}"`);
  };

  const saveTeamSettings = (input: {
    teamName: string;
    shortName: string;
    motto: string;
    leaderName: string;
    leaderAvailabilityPct: number;
    extra: TeamExtraSettings;
  }) => {
    setTeams((prev) =>
      prev.map((t) =>
        t.id === activeTeam.id
          ? {
              ...t,
              name: input.teamName.trim() || t.name,
              shortName: input.shortName.trim() || t.shortName,
              motto: input.motto.trim() || t.motto,
            }
          : t
      )
    );
    setLeaders((prev) =>
      prev.map((l) =>
        l.id === activeLeader.id
          ? {
              ...l,
              name: input.leaderName.trim() || l.name,
              availabilityPct: Math.max(
                10,
                Math.min(100, input.leaderAvailabilityPct)
              ),
            }
          : l
      )
    );
    setSettingsByTeam((prev) => ({
      ...prev,
      [activeTeam.id]: input.extra,
    }));
    showToast(`Saved ${input.teamName} & leader preferences`);
  };

  const signOutDevice = (deviceId: string) => {
    setDevicesByLeader((prev) => ({
      ...prev,
      [activeLeader.id]: (prev[activeLeader.id] ?? []).filter(
        (d) => d.id !== deviceId
      ),
    }));
    showToast("Signed out device session");
  };

  const signOutAllOtherDevices = () => {
    setDevicesByLeader((prev) => ({
      ...prev,
      [activeLeader.id]: (prev[activeLeader.id] ?? []).filter(
        (d) => d.isCurrent
      ),
    }));
    showToast("Signed out all other device sessions");
  };

  const toggleTrustDevice = (deviceId: string) => {
    setDevicesByLeader((prev) => ({
      ...prev,
      [activeLeader.id]: (prev[activeLeader.id] ?? []).map((d) =>
        d.id === deviceId ? { ...d, trusted: !d.trusted } : d
      ),
    }));
    showToast("Updated device trust status");
  };

  return (
    <TeamAdminContext.Provider
      value={{
        activeLeaderId,
        activeLeader,
        activeTeam,
        houseTheme,
        coLeaders,
        teamStudents,
        allStudents: students,
        teamTodos,
        allTodos: todos,
        calendarEvents,
        programmeDetails,
        attendanceSessions,
        submittedSessionIds,
        teamSettings,
        leaderDevices,
        toast,
        showToast,
        switchLeaderOrTeam,
        addTeamStudent,
        toggleStudentActive,
        markStudentAttendance,
        markAllTeamPresent,
        setAttendanceNote,
        submitTeamSession,
        assignProgrammeRole,
        removeProgrammeRole,
        updateProgrammeTopic,
        toggleTodoSubtask,
        addTodoSubtask,
        deleteTodoSubtask,
        createTeamTodo,
        saveTeamSettings,
        signOutDevice,
        signOutAllOtherDevices,
        toggleTrustDevice,
      }}
    >
      {children}
    </TeamAdminContext.Provider>
  );
}

export function useTeamAdmin(): TeamAdminContextValue {
  const ctx = useContext(TeamAdminContext);
  if (!ctx) {
    throw new Error("useTeamAdmin must be used inside TeamAdminProvider");
  }
  return ctx;
}
