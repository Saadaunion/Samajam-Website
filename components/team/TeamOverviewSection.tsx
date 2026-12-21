"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Download,
  ListTodo,
  PlusCircle,
  Users,
} from "lucide-react";
import {
  AttendanceForecastSection,
  type AttendanceForecastConfig,
} from "@/components/admin/attendance/AttendanceForecastSection";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { formatIsoShort } from "@/components/team/portal-ui";
import {
  deriveTaskStatus,
  type AdminTodoTask,
} from "@/lib/admin-todos-mock-data";
import { CYCLE_CURVE_POINTS } from "@/lib/admin-mock-data";
import {
  isAttendedStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import type { CalendarEvent } from "@/lib/calendar-engine";
import type { StudentRecord } from "@/lib/students-mock-data";
import type { TeamPortalSection } from "@/lib/team-portal-data";
import type {
  ManagedTeam,
  TeamLeaderProfile,
} from "@/lib/teams-mock-data";

type OverviewTimeframe = "cycle" | "recent";
const CYCLE_TOTAL = 36;

function StatCard({
  icon,
  titleLine1,
  titleLine2,
  value,
  valueSuffix,
  total,
  note,
  noteTone,
  foot,
}: {
  icon: React.ReactNode;
  titleLine1: string;
  titleLine2: string;
  value: string;
  valueSuffix?: string;
  total?: string;
  note: string;
  noteTone: "good" | "warn" | "neutral";
  foot: string;
}) {
  const toneClass =
    noteTone === "good"
      ? "text-emerald-600"
      : noteTone === "warn"
        ? "text-rose-500"
        : "text-slate-600";

  return (
    <article className="flex flex-col justify-between rounded-[24px] bg-white p-5 shadow-sm shadow-blue-950/5">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-[15px] font-medium leading-snug text-slate-800">
          {titleLine1}
          <br />
          {titleLine2}
        </h2>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
          {icon}
        </span>
      </div>

      <div className="mt-6">
        <p className="text-[24px] font-semibold tracking-tight tabular-nums text-slate-900">
          {value}
          {valueSuffix && (
            <span className="text-lg font-medium text-slate-400">
              {valueSuffix}
            </span>
          )}
          {total !== undefined && (
            <span className="text-lg font-medium text-slate-400"> / {total}</span>
          )}
        </p>
        <p className="mt-1 text-xs">
          <span className={`font-semibold ${toneClass}`}>{note}</span>{" "}
          <span className="text-slate-400">· {foot}</span>
        </p>
      </div>
    </article>
  );
}

function buildForecastHeights(pcts: number[]): number[] {
  if (pcts.length === 0) {
    return Array.from({ length: 41 }, () => 6);
  }
  return Array.from({ length: 41 }, (_, idx) => {
    const ratio = idx / 40;
    const source =
      pcts[Math.min(pcts.length - 1, Math.floor(ratio * pcts.length))] ?? 70;
    return Math.max(2, Math.min(11, Math.round((source / 100) * 11)));
  });
}

export function TeamOverviewSection({
  team,
  leaders,
  students,
  todos,
  sessions,
  events,
  targetAttendancePct,
  onNavigate,
  onShowToast,
}: {
  team: ManagedTeam;
  leaders: TeamLeaderProfile[];
  students: StudentRecord[];
  todos: AdminTodoTask[];
  sessions: PassedSamajamSession[];
  events: CalendarEvent[];
  targetAttendancePct: number;
  onNavigate: (section: TeamPortalSection) => void;
  onShowToast: (message: string) => void;
}) {
  const [timeframe, setTimeframe] = useState<OverviewTimeframe>("cycle");
  const [selectedBarIdx, setSelectedBarIdx] = useState<number>(9999);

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

  const avgAttendance = useMemo(() => {
    if (teamStudents.length === 0) return team.attendancePct;
    return Math.round(
      teamStudents.reduce((sum, s) => sum + s.attendancePct, 0) /
        teamStudents.length
    );
  }, [teamStudents, team.attendancePct]);

  const watchlist = useMemo(
    () => teamStudents.filter((s) => s.attendancePct < 75),
    [teamStudents]
  );

  const classDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const student of teamStudents) {
      counts.set(student.className, (counts.get(student.className) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [teamStudents]);

  const teamTodos = useMemo(
    () => todos.filter((t) => t.teamId === team.id || t.teamId === "general"),
    [todos, team.id]
  );
  const openTodos = useMemo(
    () =>
      teamTodos.filter((t) => deriveTaskStatus(t.subtasks) !== "completed"),
    [teamTodos]
  );

  const sortedSessions = useMemo(
    () => [...sessions].sort((a, b) => a.sequenceNo - b.sequenceNo),
    [sessions]
  );

  const teamSessions = useMemo(() => {
    const teamStudentSet = new Set(teamStudents.map((s) => s.id));
    return sortedSessions.map((session) => ({
      ...session,
      records: session.records.filter((record) =>
        teamStudentSet.has(record.studentId)
      ),
    }));
  }, [sortedSessions, teamStudents]);

  const sessionBars = useMemo(
    () =>
      teamSessions.map((session) => {
        const total = session.records.length;
        const attended = session.records.filter((record) =>
          isAttendedStatus(record.status)
        ).length;
        return {
          id: session.id,
          dateLabel: session.dateShort,
          programme: session.title,
          present: attended,
          total,
          pct: total > 0 ? Math.round((attended / total) * 100) : 0,
        };
      }),
    [teamSessions]
  );

  const bars = useMemo(
    () =>
      timeframe === "recent" ? sessionBars.slice(-6) : sessionBars,
    [timeframe, sessionBars]
  );

  const safeSelectedIdx = Math.min(selectedBarIdx, bars.length - 1);
  const activeBar = bars[safeSelectedIdx];

  const avgPct = useMemo(() => {
    if (bars.length === 0) return 0;
    return Math.round(
      bars.reduce((sum, bar) => sum + bar.pct, 0) / bars.length
    );
  }, [bars]);

  const chartMax = Math.max(
    teamStudents.length,
    ...bars.map((bar) => bar.total),
    1
  );
  const yTicks = [
    chartMax,
    Math.round(chartMax * 0.75),
    Math.round(chartMax * 0.5),
    Math.round(chartMax * 0.25),
    0,
  ];

  const xLabels = useMemo(() => {
    if (bars.length === 0) return [];
    if (bars.length <= 5) return bars.map((bar) => bar.dateLabel);
    const last = bars.length - 1;
    return [
      0,
      Math.round(last * 0.25),
      Math.round(last * 0.5),
      Math.round(last * 0.75),
      last,
    ].map((idx) => bars[idx].dateLabel);
  }, [bars]);

  const cycleCompleted = useMemo(
    () =>
      Math.min(
        CYCLE_TOTAL,
        sessions.reduce((max, session) => Math.max(max, session.sequenceNo), 0)
      ),
    [sessions]
  );

  const upcomingEvents = useMemo(
    () =>
      [...events]
        .filter((event) => event.status === "planned")
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4),
    [events]
  );

  const recentActivity = useMemo(() => {
    const sessionItems = [...teamSessions]
      .sort((a, b) => b.sequenceNo - a.sequenceNo)
      .slice(0, 2)
      .map((session) => {
        const total = session.records.length;
        const attended = session.records.filter((record) =>
          isAttendedStatus(record.status)
        ).length;
        return {
          id: `session-${session.id}`,
          actor: team.name,
          action: "Attendance submitted",
          detail: `${attended}/${total} attended · ${session.title}`,
          timeAgo: session.dateShort,
        };
      });

    const taskItems = [...teamTodos]
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
      .slice(0, 2)
      .map((task) => ({
        id: `task-${task.id}`,
        actor: teamLeaders[0]?.name ?? "Team leader",
        action:
          deriveTaskStatus(task.subtasks) === "completed"
            ? "Task completed"
            : "Task in progress",
        detail: task.title,
        timeAgo: task.dueLabel,
      }));

    return [...sessionItems, ...taskItems].slice(0, 4);
  }, [teamSessions, teamTodos, team.name, teamLeaders]);

  const latestSession = teamSessions[teamSessions.length - 1];
  const previousSession = teamSessions[teamSessions.length - 2];
  const latestAttended = latestSession
    ? latestSession.records.filter((record) => isAttendedStatus(record.status))
        .length
    : 0;
  const latestPct = latestSession?.records.length
    ? Math.round(
        (latestAttended / latestSession.records.length) * 100
      )
    : avgAttendance;
  const previousAttended = previousSession
    ? previousSession.records.filter((record) =>
        isAttendedStatus(record.status)
      ).length
    : 0;
  const previousPct = previousSession?.records.length
    ? Math.round((previousAttended / previousSession.records.length) * 100)
    : latestPct - 2;
  const sessionDelta = latestPct - previousPct;

  const forecastConfig = useMemo<AttendanceForecastConfig>(() => {
    const totalCount = Math.max(teamStudents.length, 1);
    const heights = buildForecastHeights(
      sessionBars.length > 0
        ? sessionBars.map((bar) => bar.pct)
        : [avgAttendance]
    );
    const nextEvent = upcomingEvents[0];

    const base = {
      headline: String(latestAttended),
      denominator: `/ ${totalCount} active student${totalCount === 1 ? "" : "s"}`,
      deltaText: `${sessionDelta >= 0 ? "+" : ""}${sessionDelta}% vs previous Tuesday`,
      targetPill:
        avgAttendance >= targetAttendancePct
          ? `Target ${targetAttendancePct}% achieved`
          : `Target ${targetAttendancePct}%`,
      projectedPill: "Projected participation next Tuesday",
      splitCol: 38,
      columnHeights: heights,
      midLabel: `${latestSession?.dateShort ?? "Today"} · Today`,
      endLabel: nextEvent ? formatIsoShort(nextEvent.date) : "Jan 26",
      startLabel: teamSessions[0]?.dateShort ?? "Nov 10",
      monthStartLabel: "Dec 01",
      monthEndLabel: "Dec 29",
      quarterStartLabel: "Oct 06",
      quarterEndLabel: "Feb 16",
    };

    return {
      totalCount,
      data: {
        term: {
          label: "Term",
          ...base,
        },
        month: {
          ...base,
          label: "Month",
          startLabel: base.monthStartLabel,
          endLabel: base.monthEndLabel,
        },
        quarter: {
          ...base,
          label: "Quarter",
          startLabel: base.quarterStartLabel,
          endLabel: base.quarterEndLabel,
        },
      },
    };
  }, [
    teamStudents.length,
    sessionBars,
    avgAttendance,
    upcomingEvents,
    latestAttended,
    sessionDelta,
    targetAttendancePct,
    latestSession?.dateShort,
    teamSessions,
  ]);

  const handleExportCsv = () => {
    const header = "Date,Programme,Present,Total,Percentage";
    const rows = bars.map(
      (bar) =>
        `"${bar.dateLabel}","${bar.programme}",${bar.present},${bar.total},${bar.pct}%`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${team.id}-attendance-overview.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    onShowToast("Exported team attendance overview CSV");
  };

  const rawPct =
    bars.length > 1 ? (safeSelectedIdx / (bars.length - 1)) * 100 : 50;
  const clampedLeftPct = Math.min(84, Math.max(16, rawPct));

  return (
    <div className="mt-6 space-y-5">
      {/* Quick actions strip */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200/80">
            <CalendarDays className="h-3.5 w-3.5 text-[#234B84]" aria-hidden="true" />
            Cycle {cycleCompleted}/{CYCLE_TOTAL}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200/80">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            Target {targetAttendancePct}%
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate("attendance")}
            className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-4 py-2 text-xs font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
          >
            <CalendarDays className="h-4 w-4 text-sky-300" aria-hidden="true" />
            Mark attendance
          </button>
          <button
            type="button"
            onClick={() => onNavigate("students")}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
          >
            <PlusCircle className="h-4 w-4 text-slate-700" aria-hidden="true" />
            Review roster
          </button>
        </div>
      </section>

      {/* Row 1 — Team stat cards + weekly attendance chart */}
      <section
        aria-label="Team attendance and weekly overview"
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
          <StatCard
            icon={<CheckCircle2 className="h-4 w-4 text-slate-600" aria-hidden="true" />}
            titleLine1="Team"
            titleLine2="Attendance"
            value={String(avgAttendance)}
            valueSuffix="%"
            note={avgAttendance >= targetAttendancePct ? "On track" : "Needs a nudge"}
            noteTone={avgAttendance >= targetAttendancePct ? "good" : "warn"}
            foot={`target ${targetAttendancePct}%`}
          />
          <StatCard
            icon={<Users className="h-4 w-4 text-slate-600" aria-hidden="true" />}
            titleLine1="Active"
            titleLine2="Students"
            value={String(teamStudents.length)}
            note={`${classDistribution.length} classes`}
            noteTone="neutral"
            foot="in this team"
          />
          <StatCard
            icon={<AlertTriangle className="h-4 w-4 text-slate-600" aria-hidden="true" />}
            titleLine1="Attendance"
            titleLine2="Watchlist"
            value={String(watchlist.length)}
            note={watchlist.length > 0 ? "Follow up" : "All clear"}
            noteTone={watchlist.length > 0 ? "warn" : "good"}
            foot="under 75%"
          />
          <StatCard
            icon={<ListTodo className="h-4 w-4 text-slate-600" aria-hidden="true" />}
            titleLine1="Open"
            titleLine2="Tasks"
            value={String(openTodos.length)}
            total={String(teamTodos.length)}
            note={openTodos.length > 0 ? "In progress" : "Complete"}
            noteTone={openTodos.length > 0 ? "neutral" : "good"}
            foot="checklist"
          />
        </div>

        <article className="flex flex-col justify-between rounded-[24px] bg-white p-6 shadow-sm shadow-blue-950/5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-600">
                Weekly Attendance Overview
              </p>
              <p className="mt-1 text-[30px] font-semibold tracking-tight tabular-nums text-slate-900">
                {avgPct}% avg{" "}
                <span className="text-lg font-normal text-slate-400">
                  {timeframe === "cycle" ? "this cycle" : "last 6 sessions"}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <CustomSelect
                ariaLabel="Select attendance timeframe"
                size="sm"
                rounded="full"
                value={timeframe}
                onChange={(val) => {
                  setTimeframe(val as OverviewTimeframe);
                  setSelectedBarIdx(9999);
                }}
                className="w-28"
                options={[
                  { value: "cycle", label: "Cycle" },
                  { value: "recent", label: "Recent" },
                ]}
              />

              <button
                type="button"
                onClick={handleExportCsv}
                aria-label="Export attendance overview CSV"
                title="Download CSV"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Thin vertical bar chart with floating tooltip */}
          <div className="relative mt-16 pt-6">
            {activeBar && (
              <div
                className="pointer-events-none absolute -top-10 z-10 -translate-x-1/2 transition-all duration-200"
                style={{ left: `${clampedLeftPct}%` }}
              >
                <div className="relative rounded-2xl bg-[#11151C] px-4 py-2.5 text-center text-white shadow-xl">
                  <span className="inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-900 tabular-nums">
                    {activeBar.pct}% Present
                  </span>
                  <p className="mt-1 whitespace-nowrap text-sm font-semibold tabular-nums">
                    {activeBar.present} students
                  </p>
                  <p className="whitespace-nowrap text-[10px] text-slate-400">
                    {activeBar.dateLabel} · {activeBar.programme}
                  </p>
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-[#11151C]"
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <div className="flex h-40 flex-col justify-between pb-1 text-right font-mono text-[10px] text-slate-400 tabular-nums">
                {yTicks.map((tick, idx) => (
                  <span key={`${tick}-${idx}`}>{tick}</span>
                ))}
              </div>

              <div className="relative flex-1">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-1"
                >
                  {[0, 1, 2, 3, 4].map((line) => (
                    <div
                      key={line}
                      className="w-full border-b border-dashed border-slate-100"
                    />
                  ))}
                </div>

                <div className="relative flex h-40 items-end justify-between gap-[2px] px-1">
                  {bars.map((bar, idx) => {
                    const isCenter = idx === safeSelectedIdx;
                    const isFlank = Math.abs(idx - safeSelectedIdx) === 1;
                    const heightPct = Math.max(
                      10,
                      Math.min(
                        100,
                        Math.round((bar.present / chartMax) * 100)
                      )
                    );

                    return (
                      <button
                        key={bar.id}
                        type="button"
                        onMouseEnter={() => setSelectedBarIdx(idx)}
                        onFocus={() => setSelectedBarIdx(idx)}
                        onClick={() => setSelectedBarIdx(idx)}
                        aria-label={`${bar.dateLabel}: ${bar.present} of ${bar.total} students (${bar.pct}%)`}
                        className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                      >
                        {isCenter && (
                          <span
                            aria-hidden="true"
                            className="mb-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#11151C]"
                          />
                        )}
                        <span
                          className={`w-[3px] rounded-full transition-colors ${
                            isCenter || isFlank
                              ? "bg-[#11151C]"
                              : "bg-slate-200 group-hover:bg-slate-400"
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex justify-between pl-8 pr-1 text-[10px] font-medium text-slate-400">
              {xLabels.map((label) => (
                <span key={label}>{label}</span>
              ))}
            </div>
          </div>
        </article>
      </section>

      {/* Row 2 — Cycle goal progress + upcoming programmes */}
      <section
        aria-label="Cycle progress and upcoming programmes"
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <article className="flex flex-col justify-between rounded-[24px] bg-white p-6 shadow-sm shadow-blue-950/5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-medium text-slate-700">
              Cycle Goal Progress
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("settings")}
              className="text-xs font-medium text-slate-400 transition hover:text-slate-700"
            >
              Manage Cycle
            </button>
          </div>

          <div className="mt-4 grid grid-cols-12 items-end gap-3">
            <div className="col-span-5">
              <p className="text-[28px] font-semibold tracking-tight tabular-nums text-slate-900">
                {cycleCompleted}{" "}
                <span className="text-lg font-medium text-slate-400">
                  / {CYCLE_TOTAL}
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Tuesday sessions completed
              </p>
            </div>

            <div className="col-span-7">
              <svg
                viewBox="0 0 220 90"
                className="h-24 w-full overflow-visible"
                role="img"
                aria-label={`${cycleCompleted} of ${CYCLE_TOTAL} Tuesday sessions completed curve`}
              >
                <defs>
                  <linearGradient
                    id="teamCycleFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#94a3b8" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 10 72 C 30 62, 40 42, 55 44 C 72 46, 82 60, 98 56 C 115 52, 125 32, 142 36 C 158 40, 168 18, 185 16 C 198 14, 206 18, 212 20 L 212 88 L 10 88 Z"
                  fill="url(#teamCycleFill)"
                />
                <path
                  d="M 10 72 C 30 62, 40 42, 55 44 C 72 46, 82 60, 98 56 C 115 52, 125 32, 142 36 C 158 40, 168 18, 185 16 C 198 14, 206 18, 212 20"
                  fill="none"
                  stroke="#cbd5e1"
                  strokeWidth="2"
                />
                {[
                  { cx: 10, cy: 72 },
                  { cx: 55, cy: 44 },
                  { cx: 98, cy: 56 },
                  { cx: 142, cy: 36 },
                  { cx: 185, cy: 16 },
                  { cx: 212, cy: 20 },
                ].map((point, idx) => (
                  <circle
                    key={CYCLE_CURVE_POINTS[idx]?.label ?? idx}
                    cx={point.cx}
                    cy={point.cy}
                    r="3.2"
                    fill="#11151C"
                  />
                ))}
              </svg>
            </div>
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-[24px] bg-white p-6 shadow-sm shadow-blue-950/5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[15px] font-medium text-slate-700">
              Upcoming Programmes
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("calendar")}
              className="text-xs font-medium text-slate-400 transition hover:text-slate-700"
            >
              View Calendar
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {upcomingEvents.map((event) => {
              const isOwnTeam = event.teamId === team.id;
              const badge = isOwnTeam
                ? "Your team"
                : event.type === "special"
                  ? "Special"
                  : event.type === "general"
                    ? "General"
                    : "Team Rotation";
              const badgeClass =
                event.type === "special"
                  ? "bg-amber-100 text-amber-800"
                  : isOwnTeam
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-sky-100 text-sky-700";
              const rightPrimary = isOwnTeam
                ? `${event.rolesCount} roles ready`
                : event.type === "general"
                  ? "All teams"
                  : `${event.rolesCount} roles`;

              return (
                <div
                  key={event.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                      {event.teamId ? (
                        <Users className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {event.title}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatIsoShort(event.date)} · Slot #{event.sequenceNo}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badgeClass}`}
                    >
                      {badge}
                    </span>
                    <span className="min-w-24 text-right text-sm font-semibold tabular-nums text-slate-900">
                      {rightPrimary}
                    </span>
                  </div>
                </div>
              );
            })}

            {upcomingEvents.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500">
                No upcoming programmes in the cycle.
              </p>
            )}
          </div>
        </article>
      </section>

      {/* Full-width team forecast */}
      <AttendanceForecastSection
        title="Team Attendance & Participation Forecast"
        config={forecastConfig}
      />

      {/* Recent activity */}
      <section
        aria-labelledby="team-activity-heading"
        className="rounded-[24px] bg-white/90 p-6 shadow-sm shadow-blue-950/5 backdrop-blur-md"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="team-activity-heading"
            className="flex items-center gap-2 text-[15px] font-medium text-slate-700"
          >
            <Activity className="h-4 w-4 text-sky-600" aria-hidden="true" />
            Recent Team Activity
          </h2>
          <span className="text-xs text-slate-400">
            Latest updates for {team.shortName}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {recentActivity.map((activity) => (
            <div
              key={activity.id}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="truncate font-medium text-slate-600">
                  {activity.actor}
                </span>
                <span className="shrink-0">{activity.timeAgo}</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {activity.action}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                {activity.detail}
              </p>
            </div>
          ))}

          {recentActivity.length === 0 && (
            <p className="col-span-full py-4 text-center text-xs text-slate-500">
              No team activity yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
