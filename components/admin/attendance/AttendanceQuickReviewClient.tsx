"use client";

import React, { useMemo, useState } from "react";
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
  Search,
  TrendingDown,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { AttendanceSegmentsCard } from "@/components/admin/attendance/AttendanceSegmentsCard";
import { AttendanceTrendCard } from "@/components/admin/attendance/AttendanceTrendCard";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import {
  TEAM_ATTENDANCE_META,
  isAttendedStatus,
  type AttendanceRecord,
  type AttendanceStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import {
  useAttendanceQuery,
  useUpdateAttendanceMutation,
} from "@/lib/hooks/useAttendance";
import { useStudentsQuery } from "@/lib/hooks/useStudents";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import {
  STUDENT_CLASSES,
  type StudentRecord,
} from "@/lib/students-mock-data";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";

type StatusFilter = "all" | AttendanceStatus | "exceptions";

const STATUS_BADGE: Record<
  AttendanceStatus,
  { label: string; short: string; pillClass: string; dotClass: string }
> = {
  present: {
    label: "Present",
    short: "P",
    pillClass: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    dotClass: "bg-emerald-500",
  },
  late: {
    label: "Late",
    short: "L",
    pillClass: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
    dotClass: "bg-amber-500",
  },
  excused: {
    label: "Excused",
    short: "E",
    pillClass: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200",
    dotClass: "bg-sky-500",
  },
  absent: {
    label: "Absent",
    short: "A",
    pillClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    dotClass: "bg-rose-500",
  },
};

const OVERRIDE_OPTIONS: {
  status: AttendanceStatus;
  short: string;
  label: string;
  activeClass: string;
}[] = [
  {
    status: "present",
    short: "P",
    label: "Present",
    activeClass: "bg-emerald-600 text-white shadow-2xs",
  },
  {
    status: "late",
    short: "L",
    label: "Late",
    activeClass: "bg-amber-500 text-white shadow-2xs",
  },
  {
    status: "excused",
    short: "E",
    label: "Excused",
    activeClass: "bg-sky-600 text-white shadow-2xs",
  },
  {
    status: "absent",
    short: "A",
    label: "Absent",
    activeClass: "bg-rose-600 text-white shadow-2xs",
  },
];

interface AttendanceJoinedRow {
  student: StudentRecord;
  record: AttendanceRecord;
}

export function AttendanceQuickReviewClient() {
  const {
    data: sessionsData,
    isLoading: isAttendanceLoading,
    isFetching: isAttendanceFetching,
  } = useAttendanceQuery();
  const { data: studentsData, isLoading: isStudentsLoading } =
    useStudentsQuery();
  const { data: teamsData } = useTeamsQuery();
  const updateAttendanceMutation = useUpdateAttendanceMutation();

  const sessions = useMemo(() => sessionsData ?? [], [sessionsData]);
  const students = useMemo(() => studentsData ?? [], [studentsData]);
  const dynamicTeams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);
  const dynamicLeaders = useMemo(
    () => teamsData?.leaders ?? [],
    [teamsData?.leaders]
  );

  const teamMetaMap = useMemo(() => {
    const map: Record<
      string,
      {
        name: string;
        shortName: string;
        dotClass: string;
        barClass: string;
        colorHex?: string;
        leaderName: string;
        avatarGradient?: string;
      }
    > = { ...TEAM_ATTENDANCE_META };
    for (const t of dynamicTeams) {
      const lead = dynamicLeaders.find((l) => t.leaderIds.includes(l.id));
      map[t.id] = {
        name: t.name,
        shortName: t.shortName,
        dotClass: getTeamDotClass(t.color),
        barClass: getTeamDotClass(t.color),
        colorHex: getTeamColorHex(t.color),
        leaderName: lead?.name ?? t.shortName,
        avatarGradient: "from-sky-500 to-blue-600",
      };
    }
    return map;
  }, [dynamicTeams, dynamicLeaders]);

  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [classFilter, setClassFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    mode: "single" | "bulk";
    studentIds: string[];
    studentName?: string;
    admissionNo?: string;
    previousStatus?: AttendanceStatus;
    nextStatus: AttendanceStatus;
    note: string;
  } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const latestSessionId = sessions[sessions.length - 1]?.id ?? "";

  const activeSessionIdx = useMemo(() => {
    if (sessions.length === 0) return -1;
    const idx = sessions.findIndex((s) => s.id === selectedSessionId);
    return idx >= 0 ? idx : sessions.length - 1;
  }, [sessions, selectedSessionId]);

  const activeSession: PassedSamajamSession =
    sessions[activeSessionIdx] ?? {
      id: "",
      date: "",
      dateShort: "—",
      dateDisplay: "Loading session...",
      sequenceNo: 0,
      type: "general",
      title: "Loading...",
      topic: "",
      submittedByCount: 0,
      records: [],
    };
  const prevSession =
    activeSessionIdx > 0 ? sessions[activeSessionIdx - 1] : null;
  const isLatestSession =
    Boolean(activeSession.id) && activeSession.id === latestSessionId;

  const studentById = useMemo(() => {
    const map = new Map<string, StudentRecord>();
    for (const st of students) {
      map.set(st.id, st);
    }
    return map;
  }, [students]);

  const sessionStats = useMemo(() => {
    const compute = (session: PassedSamajamSession) => {
      let present = 0;
      let late = 0;
      let excused = 0;
      let absent = 0;
      for (const r of session.records) {
        if (r.status === "present") present += 1;
        else if (r.status === "late") late += 1;
        else if (r.status === "excused") excused += 1;
        else absent += 1;
      }
      const total = session.records.length;
      const attended = present + late;
      const pct = total > 0 ? (attended / total) * 100 : 0;
      const exceptions = late + excused + absent;
      return { present, late, excused, absent, total, attended, pct, exceptions };
    };

    const current = compute(activeSession);
    const prev = prevSession ? compute(prevSession) : null;
    const deltaPct = prev !== null ? current.pct - prev.pct : 0;

    return { current, deltaPct, hasPrev: prev !== null };
  }, [activeSession, prevSession]);

  const joinedRows = useMemo<AttendanceJoinedRow[]>(() => {
    const list: AttendanceJoinedRow[] = [];
    for (const rec of activeSession.records) {
      const student = studentById.get(rec.studentId);
      if (student) {
        list.push({ student, record: rec });
      }
    }
    return list;
  }, [activeSession.records, studentById]);

  const teamBreakdown = useMemo(() => {
    const orderedIds =
      dynamicTeams.length > 0
        ? [...dynamicTeams]
            .sort((a, b) => a.rotationOrder - b.rotationOrder)
            .map((t) => t.id)
        : Object.keys(TEAM_ATTENDANCE_META);

    return orderedIds.map((teamId) => {
      const meta = teamMetaMap[teamId] ?? {
        name: "Team",
        shortName: "Team",
        dotClass: "bg-slate-400",
        barClass: "bg-slate-400",
        leaderName: "Leader",
      };
      const rows = joinedRows.filter((row) => row.student.teamId === teamId);
      const total = rows.length;
      const attended = rows.filter((r) =>
        isAttendedStatus(r.record.status)
      ).length;
      const pct = total > 0 ? Math.round((attended / total) * 100) : 0;
      return {
        teamId,
        meta,
        total,
        attended,
        pct,
      };
    });
  }, [dynamicTeams, teamMetaMap, joinedRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return joinedRows.filter(({ student, record }) => {
      if (teamFilter !== "all" && student.teamId !== teamFilter) return false;
      if (classFilter !== "all" && student.className !== classFilter)
        return false;
      if (statusFilter === "exceptions" && record.status === "present")
        return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "exceptions" &&
        record.status !== statusFilter
      ) {
        return false;
      }
      if (
        q &&
        !student.name.toLowerCase().includes(q) &&
        !student.admissionNo.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [joinedRows, teamFilter, classFilter, statusFilter, search]);

  const allFilteredSelected =
    filteredRows.length > 0 &&
    filteredRows.every((r) => selectedStudentIds.includes(r.student.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredRows.map((r) => r.student.id));
    }
  };

  const toggleSelectOne = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleSessionChange = (nextSessionId: string) => {
    setSelectedSessionId(nextSessionId);
    setSelectedStudentIds([]);
  };

  const handleTeamFilterChange = (nextTeamId: string) => {
    setTeamFilter(nextTeamId);
    setSelectedStudentIds([]);
  };

  const handleOverrideStatus = (
    studentId: string,
    nextStatus: AttendanceStatus,
    studentName?: string
  ) => {
    const currentRow = joinedRows.find((r) => r.student.id === studentId);
    if (currentRow?.record.status === nextStatus) return;
    setPendingConfirm({
      mode: "single",
      studentIds: [studentId],
      studentName: studentName ?? currentRow?.student.name,
      admissionNo: currentRow?.student.admissionNo,
      previousStatus: currentRow?.record.status,
      nextStatus,
      note:
        nextStatus === "present"
          ? ""
          : currentRow?.record.note ?? "Updated by Admin",
    });
  };

  const handleBulkOverride = (nextStatus: AttendanceStatus) => {
    if (selectedStudentIds.length === 0) return;
    setPendingConfirm({
      mode: "bulk",
      studentIds: selectedStudentIds,
      nextStatus,
      note: nextStatus === "present" ? "" : "Bulk reviewed by Admin",
    });
  };

  const handleConfirmAttendanceUpdate = async () => {
    if (!pendingConfirm || !activeSession.id) return;
    const { mode, studentIds, studentName, nextStatus, note } = pendingConfirm;
    try {
      await updateAttendanceMutation.mutateAsync({
        sessionId: activeSession.id,
        studentIds,
        status: nextStatus,
        note: note.trim() || undefined,
      });
      const label = STATUS_BADGE[nextStatus].label;
      if (mode === "bulk") {
        setSelectedStudentIds([]);
        showToast(`Marked ${studentIds.length} student(s) as ${label}`);
      } else {
        showToast(
          studentName
            ? `Marked ${studentName.split(" (")[0]} as ${label}`
            : `Updated status to ${label}`
        );
      }
      setPendingConfirm(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update attendance"
      );
    }
  };

  const handleExportCsv = () => {
    const header =
      "Session Date,Programme Title,Admission No,Student Name,Team,Class,Status,Leader Note,Term Rate";
    const rows = filteredRows.map(({ student, record }) => {
      const teamName = teamMetaMap[student.teamId]?.shortName ?? "Team";
      const safeName = student.name.replace(/"/g, '""');
      const safeTitle = activeSession.title.replace(/"/g, '""');
      const safeNote = (record.note ?? "").replace(/"/g, '""');
      return `"${activeSession.date}","${safeTitle}","${student.admissionNo}","${safeName}","${teamName}","${student.className}","${STATUS_BADGE[record.status].label}","${safeNote}",${student.attendancePct}%`;
    });
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `samajam-attendance-${activeSession.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      `Exported ${filteredRows.length} row(s) for ${activeSession.dateShort}`
    );
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/admin/attendance");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
      showToast("Copied /admin/attendance");
    } catch {
      showToast("Route: /admin/attendance");
    }
  };

  const sessionSelectOptions = useMemo(() => {
    return [...sessions]
      .reverse()
      .map((s) => ({
        value: s.id,
        label: `${s.dateShort} · #${s.sequenceNo}${s.id === latestSessionId ? " (Latest)" : ""
          }`,
        dotClass: s.teamId
          ? teamMetaMap[s.teamId]?.dotClass ?? "bg-sky-500"
          : "bg-sky-500",
      }));
  }, [sessions, latestSessionId, teamMetaMap]);

  const { current, deltaPct, hasPrev } = sessionStats;

  return (
    <AdminShell
      activeNavId="attendance"
      selectedTeamId={teamFilter}
      onSelectTeam={handleTeamFilterChange}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Hero Strip */}
      <section className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {/* <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-md ring-1 ring-white/20">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            {isLatestSession
              ? "LATEST PASSED SAMAJAM · QUICK REVIEW"
              : "PASSED SAMAJAM · ARCHIVE REVIEW"}
          </div> */}

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Attendance Quick Review
          </h1>
          <p className="mt-2 max-w-xl text-sm text-sky-100/90">
            Inspect the latest passed Tuesday Samajam&apos;s attendance, review
            exceptions, and export filtered sheets. Deeper per-team logs will
            live in Team Detail.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <CustomSelect
              id="passed-session-select"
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
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
            >
              <Download className="h-4 w-4 text-sky-300" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Right 3-Layer Stacked Frosted Glass Hero Card */}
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
                  {isLatestSession ? "LATEST PASSED" : "PASSED SESSION"} · SEQ #
                  {activeSession.sequenceNo}
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white ring-1 ring-white/20">
                  {activeSession.dateDisplay}
                </span>
              </div>

              <div className="my-4 text-center">
                <p className="font-sans text-[34px] font-semibold tracking-tight tabular-nums text-white sm:text-[38px]">
                  {current.pct.toFixed(1)}%
                </p>
                <p className="mt-0.5 text-xs font-medium text-white/85 tabular-nums">
                  {current.attended} of {current.total} active students attended
                </p>
                {/* <p className="mt-2 truncate text-xs font-medium text-sky-50/90">
                  {activeSession.title} · {activeSession.topic}
                </p> */}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {activeSession.submittedByCount}/4 team leaders verified
                </span>
                {hasPrev && (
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

      {/* Top 2-Card Bento Row: Step-Line Analytics + Attendance Segments */}
      <section className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <AttendanceTrendCard
          activeSession={activeSession}
          allSessions={sessions}
          selectedSessionId={activeSession.id}
          latestSessionId={latestSessionId}
          currentPct={current.pct}
          currentTotal={current.total}
          onSelectSession={handleSessionChange}
        />

        <AttendanceSegmentsCard
          totalStudents={current.total}
          attendedCount={current.attended}
          counts={{
            present: current.present,
            late: current.late,
            excused: current.excused,
            absent: current.absent,
          }}
          teamBreakdown={teamBreakdown}
          statusFilter={statusFilter}
          teamFilter={teamFilter}
          onSelectStatus={setStatusFilter}
          onSelectTeam={handleTeamFilterChange}
          onResetFilters={() => {
            setStatusFilter("all");
            setTeamFilter("all");
            setClassFilter("all");
            setSearch("");
            setSelectedStudentIds([]);
          }}
        />
      </section>

      {/* Main Card: Quick Review Attendance Sheet */}
      <section className="mt-6 min-h-[520px] overflow-visible rounded-[24px] border border-white/80 bg-white pb-6 shadow-xl shadow-blue-950/10">
        {/* Breadcrumb Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Admin</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>Attendance</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span className="font-mono font-medium text-slate-800">
              /quick-review
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              aria-label="Copy attendance quick review route path"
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={statusFilter === "exceptions"}
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "exceptions" ? "all" : "exceptions"
                )
              }
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${statusFilter === "exceptions"
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
            >
              <AlertCircle
                className="h-3.5 w-3.5 text-amber-500"
                aria-hidden="true"
              />
              Needs Review ({current.exceptions})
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

        {/* Title, Subtitle & 3 Stat Pills */}
        <div className="px-5 pt-6 pb-5 sm:px-7">
          <div className="flex items-center gap-2">
            <h2
              id="attendance-sheet-title"
              className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[26px]"
            >
              Latest Samajam Attendance Sheet
            </h2>
            <BadgeCheck
              className="h-5 w-5 fill-[#2563EB] text-white"
              aria-label="Verified Submission"
            />
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            {activeSession.dateDisplay} · {activeSession.title} —{" "}
            {activeSession.topic}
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
              {activeSession.submittedByCount} team leaders submitted
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
              <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {filteredRows.length} student records
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
              <CheckCircle2
                className="h-3.5 w-3.5 text-emerald-500"
                aria-hidden="true"
              />
              {current.attended}/{current.total} attended ({current.pct.toFixed(1)}
              %)
            </span>
          </div>
        </div>

        {/* Team Tabs & Filter Toolbar */}
        <div className="px-5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Team Pill Tabs */}
            <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100/80 p-1">
              <button
                type="button"
                onClick={() => handleTeamFilterChange("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${teamFilter === "all"
                  ? "bg-white font-semibold text-slate-950 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                All Teams{" "}
                <span className="ml-1 text-[11px] text-slate-400">
                  {joinedRows.length}
                </span>
              </button>

              {teamBreakdown.map(({ teamId, meta, total }) => {
                const active = teamFilter === teamId;
                return (
                  <button
                    key={teamId}
                    type="button"
                    onClick={() => handleTeamFilterChange(teamId)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${active
                      ? "bg-white font-semibold text-slate-950 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                      style={
                        meta.colorHex
                          ? { backgroundColor: meta.colorHex }
                          : undefined
                      }
                      aria-hidden="true"
                    />
                    {meta.shortName}
                    <span className="text-[11px] text-slate-400">{total}</span>
                  </button>
                );
              })}
            </div>

            {/* Right Search + Status & Class Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student or admission no..."
                  aria-label="Search student attendance"
                  className="w-56 rounded-full border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>

              <CustomSelect
                ariaLabel="Filter by attendance status"
                size="sm"
                rounded="full"
                value={statusFilter}
                onChange={(val) => setStatusFilter(val as StatusFilter)}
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
                  ...STUDENT_CLASSES.map((c) => ({ value: c, label: c })),
                ]}
              />
            </div>
          </div>

          {/* Bulk Quick-Override Action Strip */}
          {selectedStudentIds.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-2 text-xs">
              <span className="font-semibold text-sky-900 tabular-nums">
                {selectedStudentIds.length} student(s) selected
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleBulkOverride("present")}
                  className="rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                >
                  Mark Present
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkOverride("late")}
                  className="rounded-lg bg-white px-2.5 py-1 font-semibold text-amber-700 ring-1 ring-amber-200 hover:bg-amber-50"
                >
                  Mark Late
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkOverride("excused")}
                  className="rounded-lg bg-white px-2.5 py-1 font-semibold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50"
                >
                  Mark Excused
                </button>
                <button
                  type="button"
                  onClick={() => handleBulkOverride("absent")}
                  className="rounded-lg bg-white px-2.5 py-1 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
                >
                  Mark Absent
                </button>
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
            aria-labelledby="attendance-sheet-title"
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
                      <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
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
                    className="min-w-48 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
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
                {(isAttendanceLoading || isStudentsLoading) &&
                sessions.length === 0 ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="border-r border-slate-100 px-4 py-3">
                        <div className="h-3.5 w-16 rounded bg-slate-200" />
                      </td>
                      <td className="border-r border-slate-100 px-4 py-3">
                        <div className="h-3.5 w-32 rounded bg-slate-200" />
                      </td>
                      <td className="border-r border-slate-100 px-4 py-3">
                        <div className="h-5 w-16 rounded-full bg-slate-100" />
                      </td>
                      <td className="border-r border-slate-100 px-4 py-3">
                        <div className="h-3.5 w-12 rounded bg-slate-100" />
                      </td>
                      <td className="border-r border-slate-100 px-4 py-3">
                        <div className="h-5 w-20 rounded-full bg-slate-100" />
                      </td>
                      <td className="border-r border-slate-100 px-4 py-3">
                        <div className="h-3.5 w-24 rounded bg-slate-100" />
                      </td>
                      <td className="border-r border-slate-100 px-4 py-3">
                        <div className="h-3.5 w-16 rounded bg-slate-100" />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="ml-auto h-6 w-28 rounded-full bg-slate-100" />
                      </td>
                    </tr>
                  ))
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-12 text-center text-sm text-slate-500"
                    >
                      No attendance records match the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map(({ student, record }) => {
                    const checked = selectedStudentIds.includes(student.id);
                    const teamMeta = teamMetaMap[student.teamId];
                    const badge = STATUS_BADGE[record.status];

                    return (
                      <tr
                        key={student.id}
                        className={`transition hover:bg-slate-50/70 ${checked ? "bg-sky-50/40" : ""
                          }`}
                      >
                        <td className="border-r border-slate-100 px-4 py-3 font-mono text-xs font-medium text-slate-600 tabular-nums">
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
                                "from-sky-500 to-blue-600"
                              }
                            />
                            <span className="font-medium text-slate-900">
                              {student.name}
                            </span>
                          </div>
                        </td>

                        <td className="border-r border-slate-100 px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                            <span
                              className={`h-2 w-2 rounded-full ${teamMeta?.dotClass ?? "bg-slate-400"
                                }`}
                              style={
                                teamMeta?.colorHex
                                  ? { backgroundColor: teamMeta.colorHex }
                                  : undefined
                              }
                              aria-hidden="true"
                            />
                            {teamMeta?.shortName ?? "Team"}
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
                            {record.note && (
                              <span className="text-xs text-slate-400">
                                {record.note}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="border-r border-slate-100 px-4 py-3 tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2
                              className={`h-3.5 w-3.5 shrink-0 ${student.attendancePct >= 80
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
                            {OVERRIDE_OPTIONS.map((opt) => {
                              const isCurrent = record.status === opt.status;
                              return (
                                <button
                                  key={opt.status}
                                  type="button"
                                  aria-pressed={isCurrent}
                                  aria-label={`Mark ${student.name} as ${opt.label}`}
                                  title={opt.label}
                                  onClick={() =>
                                    handleOverrideStatus(
                                      student.id,
                                      opt.status,
                                      student.name
                                    )
                                  }
                                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition ${isCurrent
                                    ? opt.activeClass
                                    : "text-slate-500 hover:bg-white hover:text-slate-900"
                                    }`}
                                >
                                  {opt.short}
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
        </div>
      </section>

      {/* Attendance Override Confirmation Dialog */}
      <AdminModal
        open={Boolean(pendingConfirm)}
        onClose={() => {
          if (!updateAttendanceMutation.isPending) setPendingConfirm(null);
        }}
        title="Confirm Attendance Change"
        subtitle={
          pendingConfirm?.mode === "bulk"
            ? `Update ${pendingConfirm.studentIds.length} selected student(s) for ${activeSession.dateShort}`
            : `Update attendance for ${pendingConfirm?.studentName?.split(" (")[0] ?? "student"} (${pendingConfirm?.admissionNo ?? ""})`
        }
        size="md"
      >
        {pendingConfirm && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs">
              <div>
                <p className="text-[11px] text-slate-400">New status</p>
                <span
                  className={`mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[pendingConfirm.nextStatus].pillClass}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${STATUS_BADGE[pendingConfirm.nextStatus].dotClass}`}
                  />
                  {STATUS_BADGE[pendingConfirm.nextStatus].label}
                </span>
              </div>
              {pendingConfirm.previousStatus && (
                <div className="text-right">
                  <p className="text-[11px] text-slate-400">Previous</p>
                  <span className="mt-1 inline-block text-xs font-medium text-slate-600">
                    {STATUS_BADGE[pendingConfirm.previousStatus].label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Coordinator note (optional)
              </label>
              <input
                type="text"
                value={pendingConfirm.note}
                onChange={(e) =>
                  setPendingConfirm((prev) =>
                    prev ? { ...prev, note: e.target.value } : null
                  )
                }
                placeholder="Reason or note for this attendance change..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={updateAttendanceMutation.isPending}
                onClick={() => setPendingConfirm(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updateAttendanceMutation.isPending}
                onClick={handleConfirmAttendanceUpdate}
                className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {updateAttendanceMutation.isPending
                  ? "Saving..."
                  : "Confirm Change"}
              </button>
            </div>
          </div>
        )}
      </AdminModal>
    </AdminShell>
  );
}
