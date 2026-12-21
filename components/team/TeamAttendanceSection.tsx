"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  GraduationCap,
  Save,
  Search,
  TrendingDown,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { AttendanceSegmentsCard } from "@/components/admin/attendance/AttendanceSegmentsCard";
import { AttendanceTrendCard } from "@/components/admin/attendance/AttendanceTrendCard";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import {
  TEAM_ATTENDANCE_META,
  isAttendedStatus,
  type AttendanceStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import type { StudentRecord } from "@/lib/students-mock-data";
import { STUDENT_CLASSES } from "@/lib/students-mock-data";
import { getTeamPortalStyle } from "@/lib/team-portal-data";
import type { ManagedTeam, TeamLeaderProfile } from "@/lib/teams-mock-data";

type StatusFilter = "all" | AttendanceStatus | "exceptions";

const STATUS_ORDER: AttendanceStatus[] = [
  "present",
  "late",
  "excused",
  "absent",
];

const STATUS_META: Record<
  AttendanceStatus,
  {
    label: string;
    short: string;
    pillClass: string;
    dotClass: string;
    overrideActiveClass: string;
  }
> = {
  present: {
    label: "Present",
    short: "P",
    pillClass:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-500",
    overrideActiveClass: "bg-emerald-600 text-white shadow-2xs",
  },
  late: {
    label: "Late",
    short: "L",
    pillClass: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
    dotClass: "bg-amber-500",
    overrideActiveClass: "bg-amber-500 text-white shadow-2xs",
  },
  excused: {
    label: "Excused",
    short: "E",
    pillClass: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200",
    dotClass: "bg-sky-500",
    overrideActiveClass: "bg-sky-600 text-white shadow-2xs",
  },
  absent: {
    label: "Absent",
    short: "A",
    pillClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-500",
    overrideActiveClass: "bg-rose-600 text-white shadow-2xs",
  },
};

export function TeamAttendanceSection({
  team,
  leaders,
  students,
  sessions,
  statuses,
  onSetStatus,
  onSetManyStatuses,
  onSave,
  onShowToast,
}: {
  team: ManagedTeam;
  leaders: TeamLeaderProfile[];
  students: StudentRecord[];
  sessions: PassedSamajamSession[];
  statuses: Record<string, AttendanceStatus>;
  onSetStatus: (
    sessionId: string,
    studentId: string,
    status: AttendanceStatus
  ) => void;
  onSetManyStatuses: (
    sessionId: string,
    studentIds: string[],
    status: AttendanceStatus
  ) => void;
  onSave: (sessionId: string) => void;
  onShowToast: (message: string) => void;
}) {
  const style = getTeamPortalStyle(team.color);

  const teamStudents = useMemo(
    () => students.filter((s) => s.active && s.teamId === team.id),
    [students, team.id]
  );

  const teamLeaders = useMemo(
    () =>
      team.leaderIds
        .map((id) => leaders.find((leader) => leader.id === id))
        .filter((leader): leader is TeamLeaderProfile => Boolean(leader)),
    [team.leaderIds, leaders]
  );

  const orderedSessions = useMemo(
    () => [...sessions].sort((a, b) => b.sequenceNo - a.sequenceNo),
    [sessions]
  );

  const latestSessionId = orderedSessions[0]?.id ?? "";

  const [selectedSessionId, setSelectedSessionId] = useState(
    () => orderedSessions[0]?.id ?? ""
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [classFilter, setClassFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [copiedPath, setCopiedPath] = useState(false);

  const activeSessionIdx = Math.max(
    0,
    orderedSessions.findIndex((session) => session.id === selectedSessionId)
  );
  const activeSession =
    orderedSessions[activeSessionIdx] ?? orderedSessions[0];
  const previousSession = orderedSessions[activeSessionIdx + 1] ?? null;
  const isLatestSession = activeSession?.id === latestSessionId;

  const statusKey = (sessionId: string, studentId: string) =>
    `${sessionId}:${studentId}`;

  const getStatus = (
    session: PassedSamajamSession,
    studentId: string
  ): AttendanceStatus =>
    statuses[statusKey(session.id, studentId)] ??
    session.records.find((record) => record.studentId === studentId)?.status ??
    "present";

  const sessionPct = (session: PassedSamajamSession) => {
    if (teamStudents.length === 0) return 0;
    const attended = teamStudents.filter((student) =>
      isAttendedStatus(getStatus(session, student.id))
    ).length;
    return Math.round((attended / teamStudents.length) * 100);
  };

  const sessionStats = useMemo(() => {
    if (!activeSession) {
      return {
        present: 0,
        late: 0,
        excused: 0,
        absent: 0,
        attended: 0,
        total: 0,
        pct: 0,
        exceptions: 0,
      };
    }
    let present = 0;
    let late = 0;
    let excused = 0;
    let absent = 0;
    for (const student of teamStudents) {
      const status = getStatus(activeSession, student.id);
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
      exceptions: late + excused + absent,
    };
    // getStatus is derived from statuses and activeSession
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSession, teamStudents, statuses]);

  const previousPct = previousSession ? sessionPct(previousSession) : 0;
  const deltaPct = previousSession ? sessionStats.pct - previousPct : 0;

  const trendSessions = useMemo(
    () =>
      [...sessions]
        .sort((a, b) => a.sequenceNo - b.sequenceNo)
        .map((session) => ({
          ...session,
          records: teamStudents.map((student) => {
            const base = session.records.find(
              (record) => record.studentId === student.id
            );
            return {
              studentId: student.id,
              status: getStatus(session, student.id),
              note: base?.note,
              markedBy: base?.markedBy ?? team.name,
              markedAt: base?.markedAt ?? "Updated just now",
            };
          }),
        })),
    // getStatus is derived from statuses; teamStudents/sessions drive the data
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions, teamStudents, statuses, team.name]
  );

  const trendLatestSession = trendSessions[trendSessions.length - 1];
  const trendSelectedSession =
    trendSessions.find((session) => session.id === selectedSessionId) ??
    trendLatestSession;
  const trendSelectedAttended = (trendSelectedSession?.records ?? []).filter(
    (record) => isAttendedStatus(record.status)
  ).length;
  const trendSelectedTotal = trendSelectedSession?.records.length ?? 0;
  const trendSelectedPct =
    trendSelectedTotal > 0
      ? (trendSelectedAttended / trendSelectedTotal) * 100
      : 0;

  const teamSegments = useMemo(() => {
    const primaryLeader = leaders.find((l) => team.leaderIds.includes(l.id));
    const meta = TEAM_ATTENDANCE_META[team.id] ?? {
      name: team.name,
      shortName: team.shortName,
      dotClass: style.dotClass,
      barClass: style.barClass,
      leaderName: primaryLeader?.name ?? team.shortName,
    };
    return [
      {
        teamId: team.id,
        meta,
        total: teamStudents.length,
        attended: sessionStats.attended,
        pct:
          teamStudents.length > 0
            ? Math.round((sessionStats.attended / teamStudents.length) * 100)
            : 0,
      },
    ];
  }, [
    team.id,
    team.name,
    team.shortName,
    team.leaderIds,
    leaders,
    style.dotClass,
    style.barClass,
    teamStudents.length,
    sessionStats.attended,
  ]);

  const filteredStudents = useMemo(() => {
    if (!activeSession) return [];
    const query = search.trim().toLowerCase();
    return teamStudents.filter((student) => {
      const status = getStatus(activeSession, student.id);
      if (statusFilter === "exceptions" && status === "present") return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "exceptions" &&
        status !== statusFilter
      ) {
        return false;
      }
      if (classFilter !== "all" && student.className !== classFilter) {
        return false;
      }
      if (
        query &&
        !student.name.toLowerCase().includes(query) &&
        !student.admissionNo.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
    // getStatus is derived from statuses and activeSession
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSession, teamStudents, statusFilter, classFilter, search, statuses]);

  const allFilteredSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((student) =>
      selectedStudentIds.includes(student.id)
    );

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((student) => student.id));
    }
  };

  const toggleSelectOne = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleSessionChange = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setSelectedStudentIds([]);
  };

  const handleStatusTabChange = (status: StatusFilter) => {
    setStatusFilter(status);
    setSelectedStudentIds([]);
  };

  const handleOverrideStatus = (
    studentId: string,
    nextStatus: AttendanceStatus
  ) => {
    if (!activeSession) return;
    onSetStatus(activeSession.id, studentId, nextStatus);
    const student = teamStudents.find((item) => item.id === studentId);
    onShowToast(
      student
        ? `Marked ${student.name.split(" (")[0]} as ${STATUS_META[nextStatus].label}`
        : `Updated status to ${STATUS_META[nextStatus].label}`
    );
  };

  const handleBulkOverride = (nextStatus: AttendanceStatus) => {
    if (!activeSession || selectedStudentIds.length === 0) return;
    onSetManyStatuses(activeSession.id, selectedStudentIds, nextStatus);
    const count = selectedStudentIds.length;
    setSelectedStudentIds([]);
    onShowToast(
      `Marked ${count} student(s) as ${STATUS_META[nextStatus].label}`
    );
  };

  const handleMarkAllPresent = () => {
    if (!activeSession) return;
    onSetManyStatuses(
      activeSession.id,
      teamStudents.map((student) => student.id),
      "present"
    );
    onShowToast(`Marked all ${teamStudents.length} students present`);
  };

  const handleSave = () => {
    if (!activeSession) return;
    onSave(activeSession.id);
  };

  const handleExportCsv = () => {
    if (!activeSession) return;
    const header =
      "Session Date,Programme Title,Admission No,Student Name,Team,Class,Status,Term Rate";
    const rows = filteredStudents.map((student) => {
      const status = getStatus(activeSession, student.id);
      return [
        `"${activeSession.date}"`,
        `"${activeSession.title.replace(/"/g, '""')}"`,
        `"${student.admissionNo}"`,
        `"${student.name.replace(/"/g, '""')}"`,
        `"${team.shortName}"`,
        `"${student.className}"`,
        `"${STATUS_META[status].label}"`,
        `${student.attendancePct}%`,
      ].join(",");
    });
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${team.id}-attendance-${activeSession.date}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    onShowToast(
      `Exported ${filteredStudents.length} row(s) for ${activeSession.dateShort}`
    );
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/team/attendance");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
      onShowToast("Copied /team/attendance");
    } catch {
      onShowToast("Route: /team/attendance");
    }
  };

  const sessionSelectOptions = useMemo(
    () =>
      orderedSessions.map((session) => ({
        value: session.id,
        label: `${session.dateShort} · #${session.sequenceNo}${
          session.id === latestSessionId ? " (Latest)" : ""
        }`,
        dotClass: session.teamId
          ? TEAM_ATTENDANCE_META[session.teamId]?.dotClass
          : "bg-sky-500",
      })),
    [orderedSessions, latestSessionId]
  );

  if (!activeSession) {
    return (
      <div className="mt-6 rounded-[24px] border border-white/80 bg-white p-8 text-center text-sm text-slate-500 shadow-xl shadow-blue-950/10">
        No Tuesday sessions are available yet.
      </div>
    );
  }

  const teamMeta = TEAM_ATTENDANCE_META[team.id];

  return (
    <div className="mt-6 space-y-6">
      {/* Hero Strip */}
      <section className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Attendance Quick Review
          </h1>
          <p className="mt-2 max-w-xl text-sm text-sky-100/90">
            Inspect {team.name}&apos;s latest passed Tuesday Samajam, review
            exceptions, and export the team sheet. Leaders can update statuses
            and save the session directly.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <CustomSelect
              id="team-passed-session-select"
              ariaLabel="Select passed Samajam session"
              size="md"
              rounded="full"
              leftIcon={
                <CalendarDays
                  className="h-3.5 w-3.5 text-[#234B84]"
                  aria-hidden="true"
                />
              }
              value={activeSession.id}
              onChange={handleSessionChange}
              options={sessionSelectOptions}
              className="w-64"
            />

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
            >
              <Save className="h-4 w-4 text-sky-300" aria-hidden="true" />
              Save attendance
            </button>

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

        {/* Frosted Glass Session Card */}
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

            <div className="relative rounded-[24px] border border-white/30 bg-gradient-to-br from-sky-300/35 via-sky-400/25 to-blue-600/30 p-6 text-white shadow-xl shadow-blue-950/15 backdrop-blur-xl">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold uppercase tracking-wider text-white/95">
                  {isLatestSession ? "Latest passed" : "Passed session"} · Seq #
                  {activeSession.sequenceNo}
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white ring-1 ring-white/20">
                  {activeSession.dateDisplay}
                </span>
              </div>

              <div className="my-4 text-center">
                <p className="font-sans text-[34px] font-semibold tracking-tight tabular-nums text-white sm:text-[38px]">
                  {sessionStats.pct.toFixed(1)}%
                </p>
                <p className="mt-0.5 text-xs font-medium text-white/85 tabular-nums">
                  {sessionStats.attended} of {sessionStats.total} active students
                  attended
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {teamLeaders.length} team leader
                  {teamLeaders.length === 1 ? "" : "s"} verified
                </span>
                {previousSession && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {deltaPct >= 0 ? (
                      <TrendingUp className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="h-3 w-3" aria-hidden="true" />
                    )}
                    {deltaPct >= 0 ? "+" : ""}
                    {deltaPct.toFixed(1)}% vs prev Tue
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Top Bento Row: Step-Line Analytics + Attendance Segments */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {trendSelectedSession && (
          <AttendanceTrendCard
            activeSession={trendSelectedSession}
            allSessions={trendSessions}
            selectedSessionId={trendSelectedSession.id}
            latestSessionId={trendLatestSession?.id ?? trendSelectedSession.id}
            currentPct={trendSelectedPct}
            currentTotal={trendSelectedTotal}
            onSelectSession={handleSessionChange}
            contextLabel={`${team.name} · own team`}
            showRangeToggle={false}
          />
        )}

        <AttendanceSegmentsCard
          totalStudents={sessionStats.total}
          attendedCount={sessionStats.attended}
          counts={{
            present: sessionStats.present,
            late: sessionStats.late,
            excused: sessionStats.excused,
            absent: sessionStats.absent,
          }}
          teamBreakdown={teamSegments}
          statusFilter={statusFilter}
          teamFilter={team.id}
          onSelectStatus={handleStatusTabChange}
          onSelectTeam={() => undefined}
          onResetFilters={() => {
            setStatusFilter("all");
            setClassFilter("all");
            setSearch("");
            setSelectedStudentIds([]);
          }}
          allowTeamMode
          teamModeLabel="own team"
          detailHref="/team/students"
          detailLabel="Team Detail"
        />
      </section>

      {/* Main Card: Team Attendance Sheet */}
      <section className="min-h-[520px] overflow-visible rounded-[24px] border border-white/80 bg-white pb-6 shadow-xl shadow-blue-950/10">
        {/* Breadcrumb Strip */}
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
            <span>Attendance</span>
            <ChevronRight
              className="h-3.5 w-3.5 text-slate-300"
              aria-hidden="true"
            />
            <span className="font-mono font-medium text-slate-800">
              /team/attendance
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              aria-label="Copy attendance route path"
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
            <button
              type="button"
              aria-pressed={statusFilter === "exceptions"}
              onClick={() =>
                handleStatusTabChange(
                  statusFilter === "exceptions" ? "all" : "exceptions"
                )
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === "exceptions"
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <AlertCircle
                className="h-3.5 w-3.5 text-amber-500"
                aria-hidden="true"
              />
              Needs Review ({sessionStats.exceptions})
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Title, Subtitle & Stat Pills */}
        <div className="px-5 pb-5 pt-6 sm:px-7">
          <div className="flex items-center gap-2">
            <h2
              id="team-attendance-sheet-title"
              className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[26px]"
            >
              {isLatestSession
                ? "Latest Samajam Attendance Sheet"
                : "Past Session Attendance Sheet"}
            </h2>
            <BadgeCheck
              className="h-5 w-5 fill-[#2563EB] text-white"
              aria-label="Verified team submission"
            />
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            {activeSession.dateDisplay} · {activeSession.title} —{" "}
            {activeSession.topic}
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
              {teamLeaders.length} team leader
              {teamLeaders.length === 1 ? "" : "s"}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
              <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {filteredStudents.length} student records
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
              <CheckCircle2
                className="h-3.5 w-3.5 text-emerald-500"
                aria-hidden="true"
              />
              {sessionStats.attended}/{sessionStats.total} attended (
              {sessionStats.pct.toFixed(1)}%)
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
        </div>

        {/* Status Tabs & Filter Toolbar */}
        <div className="px-5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100/80 p-1">
              <button
                type="button"
                onClick={() => handleStatusTabChange("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  statusFilter === "all"
                    ? "bg-white font-semibold text-slate-950 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Students{" "}
                <span className="ml-1 text-[11px] text-slate-400">
                  {teamStudents.length}
                </span>
              </button>

              {STATUS_ORDER.map((status) => {
                const meta = STATUS_META[status];
                const count = sessionStats[status];
                const isActive = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleStatusTabChange(status)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? "bg-white font-semibold text-slate-950 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                      aria-hidden="true"
                    />
                    {meta.label}
                    <span className="text-[11px] text-slate-400">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search student or admission no..."
                  aria-label="Search team student attendance"
                  className="w-56 rounded-full border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>

              <CustomSelect
                ariaLabel="Filter by attendance status"
                size="sm"
                rounded="full"
                value={statusFilter}
                onChange={(value) =>
                  handleStatusTabChange(value as StatusFilter)
                }
                className="w-40"
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "exceptions", label: "Needs Review" },
                  {
                    value: "present",
                    label: "Present",
                    dotClass: "bg-emerald-500",
                  },
                  { value: "late", label: "Late", dotClass: "bg-amber-500" },
                  { value: "excused", label: "Excused", dotClass: "bg-sky-500" },
                  { value: "absent", label: "Absent", dotClass: "bg-rose-500" },
                ]}
              />

              <CustomSelect
                ariaLabel="Filter by class"
                size="sm"
                rounded="full"
                value={classFilter}
                onChange={setClassFilter}
                className="w-32"
                options={[
                  { value: "all", label: "All Classes" },
                  ...STUDENT_CLASSES.map((className) => ({
                    value: className,
                    label: className,
                  })),
                ]}
              />
            </div>
          </div>

          {/* Bulk Quick-Override Action Strip */}
          {selectedStudentIds.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-2 text-xs">
              <span className="font-semibold tabular-nums text-sky-900">
                {selectedStudentIds.length} student(s) selected
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {STATUS_ORDER.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleBulkOverride(status)}
                    className={`rounded-lg bg-white px-2.5 py-1 font-semibold ring-1 ${
                      status === "present"
                        ? "text-emerald-700 ring-emerald-200 hover:bg-emerald-50"
                        : status === "late"
                          ? "text-amber-700 ring-amber-200 hover:bg-amber-50"
                          : status === "excused"
                            ? "text-sky-700 ring-sky-200 hover:bg-sky-50"
                            : "text-rose-700 ring-rose-200 hover:bg-rose-50"
                    }`}
                  >
                    Mark {STATUS_META[status].label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedStudentIds([])}
                  className="px-2 py-1 font-medium text-slate-500 hover:text-slate-800"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Responsive Data Table */}
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="team-attendance-sheet-title"
            className="table-wrapper mt-4 rounded-2xl border border-slate-200/90"
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-medium text-slate-500">
                <tr>
                  <th
                    scope="col"
                    className="w-36 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                  >
                    <div className="flex items-center gap-3">
                      <RoundCheckbox
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        ariaLabel="Select all visible student records"
                      />
                      <span>Admission No</span>
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="min-w-48 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                  >
                    <div className="flex items-center gap-1.5">
                      <User
                        className="h-3.5 w-3.5 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>Student</span>
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="min-w-36 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                  >
                    <div className="flex items-center gap-1.5">
                      <Building2
                        className="h-3.5 w-3.5 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>Team</span>
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="min-w-28 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                  >
                    <div className="flex items-center gap-1.5">
                      <GraduationCap
                        className="h-3.5 w-3.5 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>Class</span>
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="min-w-44 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                  >
                    Session Status
                  </th>
                  <th
                    scope="col"
                    className="min-w-32 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                  >
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>Term Rate</span>
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="min-w-40 border-b border-slate-200/80 px-4 py-3 text-right font-medium"
                  >
                    Quick Override
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-sm text-slate-500"
                    >
                      {teamStudents.length === 0
                        ? "Add students to this team before marking attendance."
                        : "No attendance records match the current filters."}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => {
                    const checked = selectedStudentIds.includes(student.id);
                    const status = getStatus(activeSession, student.id);
                    const badge = STATUS_META[status];
                    const baseRecord = activeSession.records.find(
                      (record) => record.studentId === student.id
                    );

                    return (
                      <tr
                        key={student.id}
                        className={`transition hover:bg-slate-50/70 ${
                          checked ? "bg-sky-50/40" : ""
                        }`}
                      >
                        <td className="border-r border-slate-100 px-4 py-3 font-mono text-xs font-medium tabular-nums text-slate-600">
                          <div className="flex items-center gap-3">
                            <RoundCheckbox
                              checked={checked}
                              onChange={() => toggleSelectOne(student.id)}
                              ariaLabel={`Select ${student.name}`}
                            />
                            <span>{student.admissionNo}</span>
                          </div>
                        </td>

                        <td className="border-r border-slate-100 px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              name={student.name}
                              src={student.avatarUrl}
                              size="sm"
                              fallbackGradient={
                                teamMeta?.avatarGradient ??
                                style.avatarGradient
                              }
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/team/students/${student.id}`}
                                className="font-medium text-slate-900 transition hover:text-[#234B84] hover:underline"
                              >
                                {student.name.replace(/ \(.*\)$/, "")}
                              </Link>
                              <p className="text-[11px] text-slate-400">
                                {student.admissionNo}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="border-r border-slate-100 px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                teamMeta?.dotClass ?? style.dotClass
                              }`}
                              aria-hidden="true"
                            />
                            {teamMeta?.shortName ?? team.shortName}
                          </span>
                        </td>

                        <td className="border-r border-slate-100 px-4 py-3 text-slate-600">
                          {student.className}
                        </td>

                        <td className="border-r border-slate-100 px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.pillClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`}
                                aria-hidden="true"
                              />
                              {badge.label}
                            </span>
                            {baseRecord?.note && (
                              <span className="text-xs text-slate-400">
                                {baseRecord.note}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="border-r border-slate-100 px-4 py-3 tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2
                              className={`h-3.5 w-3.5 shrink-0 ${
                                student.attendancePct >= 80
                                  ? "text-emerald-500"
                                  : "text-amber-500"
                              }`}
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-slate-800">
                              {student.attendancePct}%
                            </span>
                            <span className="text-xs text-slate-400">
                              ({student.daysPresent}/{student.totalDays})
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div
                            role="group"
                            aria-label={`Quick override attendance for ${student.name}`}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-50/90 p-0.5"
                          >
                            {STATUS_ORDER.map((option) => {
                              const optionMeta = STATUS_META[option];
                              const isCurrent = status === option;
                              return (
                                <button
                                  key={option}
                                  type="button"
                                  aria-pressed={isCurrent}
                                  aria-label={`Mark ${student.name} as ${optionMeta.label}`}
                                  title={optionMeta.label}
                                  onClick={() =>
                                    handleOverrideStatus(student.id, option)
                                  }
                                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition ${
                                    isCurrent
                                      ? optionMeta.overrideActiveClass
                                      : "text-slate-500 hover:bg-white hover:text-slate-900"
                                  }`}
                                >
                                  {optionMeta.short}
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

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50/80 px-4 py-3 text-[11.5px] text-slate-500 ring-1 ring-slate-100">
            <span>
              Tap P / L / E / A to override a student. Save attendance when the
              team sheet is ready.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleMarkAllPresent}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80 transition hover:bg-emerald-100"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all present
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800"
              >
                <Save className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                Save attendance
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
