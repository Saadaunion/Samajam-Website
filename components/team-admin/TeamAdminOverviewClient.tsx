"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ListTodo,
  Mail,
  Mic2,
  Radio,
  UsersRound,
} from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import { useTeamAdmin } from "@/components/team-admin/TeamAdminProvider";
import { TeamAdminShell } from "@/components/team-admin/TeamAdminShell";
import { deriveTaskStatus } from "@/lib/admin-todos-mock-data";
import { HISTORICAL_ATTENDANCE_POINTS } from "@/lib/attendance-mock-data";

const MIN_Y = 60;
const MAX_Y = 100;
const STEP_W = 600;
const STEP_H = 148;
const PAD_TOP = 10;
const PAD_BOTTOM = 10;

function clampPct(p: number): number {
  return Math.max(MIN_Y, Math.min(MAX_Y, p));
}

function yCoord(p: number): number {
  const ratio = (MAX_Y - clampPct(p)) / (MAX_Y - MIN_Y);
  return PAD_TOP + ratio * (STEP_H - PAD_TOP - PAD_BOTTOM);
}

function yPercent(p: number): number {
  return (yCoord(p) / STEP_H) * 100;
}

function DotProgress({
  pct,
  barClass,
  dots = 26,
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
      className="flex w-full items-center gap-[3px]"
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

export function TeamAdminOverviewClient() {
  const {
    activeLeader,
    activeTeam,
    houseTheme,
    coLeaders,
    teamStudents,
    teamTodos,
    programmeDetails,
    attendanceSessions,
    submittedSessionIds,
    teamSettings,
    toggleTodoSubtask,
  } = useTeamAdmin();

  const [range, setRange] = useState<"4w" | "8w">("4w");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState("cal-24");
  const chartRef = useRef<HTMLDivElement>(null);

  const activeStudents = useMemo(
    () => teamStudents.filter((s) => s.active),
    [teamStudents]
  );

  const watchlistStudents = useMemo(
    () => activeStudents.filter((s) => s.attendancePct < 75),
    [activeStudents]
  );

  const avgAttendancePct = useMemo(() => {
    if (activeStudents.length === 0) return activeTeam.attendancePct;
    const sum = activeStudents.reduce((acc, s) => acc + s.attendancePct, 0);
    return Math.round(sum / activeStudents.length);
  }, [activeStudents, activeTeam.attendancePct]);

  const nextTeamProgramme = useMemo(() => {
    return (
      programmeDetails.find(
        (p) => p.teamId === activeTeam.id && p.status === "planned"
      ) ??
      programmeDetails.find((p) => p.status === "planned") ??
      programmeDetails[0]
    );
  }, [programmeDetails, activeTeam.id]);

  const openTodos = useMemo(
    () =>
      teamTodos.filter((t) => deriveTaskStatus(t.subtasks) !== "completed"),
    [teamTodos]
  );

  // Chronological 4 passed sessions for trajectory card
  const passedSessions = useMemo(
    () =>
      attendanceSessions
        .filter((s) => s.sequenceNo <= 24)
        .sort((a, b) => a.sequenceNo - b.sequenceNo),
    [attendanceSessions]
  );

  const chronologicalSummaries = useMemo(() => {
    const deltas = [-10.8, -4.5, -2.0, 0];
    return passedSessions.map((s, i) => {
      const pct = Math.max(
        62,
        Math.min(99, Number((avgAttendancePct + (deltas[i] ?? 0)).toFixed(1)))
      );
      return {
        id: s.id,
        dateShort: s.dateShort,
        sequenceNo: s.sequenceNo,
        pct,
      };
    });
  }, [passedSessions, avgAttendancePct]);

  const historicalBaseline = useMemo(
    () =>
      HISTORICAL_ATTENDANCE_POINTS.map((h, i) => ({
        id: h.id,
        dateShort: h.dateShort,
        sequenceNo: h.sequenceNo,
        pct: Math.max(
          62,
          Math.min(98, Number((avgAttendancePct - 14 + i * 1.4).toFixed(1)))
        ),
        clickable: false,
      })),
    [avgAttendancePct]
  );

  const { steps, markerBucketIdx, xLabels } = useMemo(() => {
    const out: {
      index: number;
      pct: number;
      sessionId?: string;
      dateShort: string;
      sequenceNo: number;
      label: string;
    }[] = [];

    if (range === "4w") {
      const perSession = 8;
      const offsets = [0, 0.7, 0, -0.6, 0];
      chronologicalSummaries.forEach((sess, sIdx) => {
        const prevPct =
          sIdx === 0
            ? historicalBaseline[historicalBaseline.length - 1]?.pct ??
              sess.pct - 2
            : chronologicalSummaries[sIdx - 1].pct;
        for (let sub = 0; sub < perSession; sub++) {
          const pct =
            sub < 3
              ? prevPct + ((sess.pct - prevPct) * (sub + 1)) / 3
              : sess.pct + offsets[sub - 3];
          out.push({
            index: out.length,
            pct: clampPct(pct),
            sessionId: sess.id,
            dateShort: sess.dateShort,
            sequenceNo: sess.sequenceNo,
            label: `${sess.dateShort} (#${sess.sequenceNo}): ${sess.pct.toFixed(
              1
            )}%`,
          });
        }
      });
      const selIdx = Math.max(
        0,
        chronologicalSummaries.findIndex((s) => s.id === selectedSessionId)
      );
      return {
        steps: out,
        markerBucketIdx: selIdx * perSession + 1,
        xLabels: chronologicalSummaries.map((s) => ({
          id: s.id,
          dateShort: s.dateShort,
          clickable: true,
        })),
      };
    }

    const combined = [
      ...historicalBaseline,
      ...chronologicalSummaries.map((s) => ({ ...s, clickable: true })),
    ];
    const perSession = 4;
    combined.forEach((pt, idx) => {
      const prevPct = idx === 0 ? pt.pct - 2 : combined[idx - 1].pct;
      for (let sub = 0; sub < perSession; sub++) {
        const pct =
          sub === 0
            ? prevPct + (pt.pct - prevPct) * 0.45
            : sub === 1
            ? pt.pct - 0.5
            : pt.pct + (sub === 2 ? 0.4 : 0);
        out.push({
          index: out.length,
          pct: clampPct(pct),
          sessionId: pt.clickable ? pt.id : undefined,
          dateShort: pt.dateShort,
          sequenceNo: pt.sequenceNo,
          label: `${pt.dateShort} (#${pt.sequenceNo}): ${pt.pct.toFixed(1)}%`,
        });
      }
    });
    const selIdx = Math.max(
      0,
      combined.findIndex((c) => c.id === selectedSessionId)
    );
    return {
      steps: out,
      markerBucketIdx: selIdx * perSession + 1,
      xLabels: [combined[0], combined[2], combined[4], combined[6], combined[7]],
    };
  }, [range, chronologicalSummaries, historicalBaseline, selectedSessionId]);

  const { steppedPath, endYPercent } = useMemo(() => {
    if (steps.length === 0) return { steppedPath: "", endYPercent: 50 };
    const colW = STEP_W / steps.length;
    let d = "";
    steps.forEach((st, i) => {
      const x1 = i * colW;
      const x2 = (i + 1) * colW;
      const y = yCoord(st.pct);
      d +=
        i === 0
          ? `M ${x1.toFixed(2)} ${y.toFixed(2)} L ${x2.toFixed(2)} ${y.toFixed(
              2
            )}`
          : ` L ${x1.toFixed(2)} ${y.toFixed(2)} L ${x2.toFixed(2)} ${y.toFixed(
              2
            )}`;
    });
    return {
      steppedPath: d,
      endYPercent: yPercent(steps[steps.length - 1].pct),
    };
  }, [steps]);

  const targetPct = teamSettings.targetAttendancePct;
  const activeSummary =
    chronologicalSummaries.find((s) => s.id === selectedSessionId) ??
    chronologicalSummaries[chronologicalSummaries.length - 1];
  const displayPct = activeSummary?.pct ?? avgAttendancePct;
  const deltaVsTarget = displayPct - targetPct;
  const activeIdx =
    hoveredIdx !== null && hoveredIdx < steps.length
      ? hoveredIdx
      : markerBucketIdx;
  const activeStep = steps[activeIdx];
  const activeLeftPct =
    steps.length > 0 ? ((activeIdx + 0.5) / steps.length) * 100 : 0;
  const pillLeftPct = Math.min(80, Math.max(20, activeLeftPct));
  const hoverDotY = activeStep ? yPercent(activeStep.pct) : endYPercent;
  const latestSessionId =
    chronologicalSummaries[chronologicalSummaries.length - 1]?.id ?? "";

  const isRollCallSubmitted = submittedSessionIds.includes("cal-25");

  return (
    <TeamAdminShell activeNavId="overview">
      {/* Hero Band */}
      <section className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
              <span
                className={`h-2 w-2 rounded-full ${houseTheme.dotClass} ring-2 ring-white/50`}
              />
              {activeLeader.name} · Team Leader
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
              Rotation #{activeTeam.rotationOrder}
            </span>
          </div>
          <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
            {activeTeam.name} Overview
          </h1>
          <p className="max-w-2xl text-sm text-white/80">{activeTeam.motto}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/team-admin/attendance"
            className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
          >
            <ClipboardCheck
              className="h-4 w-4 text-sky-300"
              aria-hidden="true"
            />
            {isRollCallSubmitted ? "Review Roll Call #25" : "Mark Roll Call #25"}
          </Link>
          <Link
            href="/team-admin/calendar"
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
          >
            <Mic2 className="h-4 w-4 text-[#234B84]" aria-hidden="true" />
            Assign Stage Roles
          </Link>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section
        aria-label={`${activeTeam.name} overview metrics`}
        className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Team Attendance
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  avgAttendancePct >= targetPct
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {avgAttendancePct >= targetPct ? "On Target" : "Needs Focus"}
              </span>
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
              {avgAttendancePct}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Target {targetPct}% · {watchlistStudents.length} below 75%
            </p>
          </div>
          <div className="mt-4">
            <DotProgress
              pct={avgAttendancePct}
              barClass={houseTheme.barClass}
              ariaLabel={`${activeTeam.name} attendance ${avgAttendancePct}%`}
            />
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Team Students
              </span>
              <UsersRound className="h-4 w-4 text-sky-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
              {activeStudents.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Active members in {activeTeam.shortName}
            </p>
          </div>
          <Link
            href="/team-admin/students"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] hover:text-sky-600"
          >
            Open Team Roster
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </article>

        <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Next Programme
              </span>
              <CalendarDays
                className="h-4 w-4 text-emerald-600"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              #{nextTeamProgramme.sequenceNo} · {nextTeamProgramme.dateDisplay}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {nextTeamProgramme.roles.length} stage role(s) assigned
            </p>
          </div>
          <Link
            href="/team-admin/calendar"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] hover:text-sky-600"
          >
            Manage Roles &amp; Topics
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </article>

        <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Open Team Todos
              </span>
              <ListTodo className="h-4 w-4 text-amber-600" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
                {openTodos.length}
              </p>
              <div className="flex -space-x-2">
                {coLeaders.map((ldr) => (
                  <Avatar
                    key={ldr.id}
                    name={ldr.name}
                    src={ldr.avatarUrl}
                    size="sm"
                    fallbackGradient={ldr.avatarGradient}
                    className="ring-2 ring-white"
                  />
                ))}
              </div>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {teamTodos.length} total tasks across 3 co-leaders
            </p>
          </div>
          <Link
            href="/team-admin/todos"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] hover:text-sky-600"
          >
            Open Team Todos
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </article>
      </section>

      {/* Row 2: Stepped Trajectory Card + Upcoming Programme Roles */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Stepped Attendance Trajectory */}
        <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#234B84] to-[#4BA5E2] text-white shadow-sm">
                  <Radio className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                    {activeTeam.name} Attendance at {displayPct.toFixed(1)}%
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {activeTeam.shortName} · {coLeaders.length}/3 leaders ·{" "}
                    {activeStudents.length} active students
                  </p>
                </div>
              </div>

              <div
                role="group"
                aria-label="Chart timeframe"
                className="inline-flex items-center rounded-full bg-slate-100 p-1"
              >
                {(["4w", "8w"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={range === opt}
                    onClick={() => setRange(opt)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      range === opt
                        ? "bg-white text-slate-950 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-[40px] font-semibold leading-none tracking-tight tabular-nums text-slate-950">
                  {displayPct.toFixed(1)}%
                </span>
                <span className="text-sm font-medium text-slate-500">
                  of team members attended
                </span>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs font-medium text-slate-500 tabular-nums">
                  Target rate{" "}
                  <span className="font-semibold text-slate-900">
                    {targetPct.toFixed(1)}%
                  </span>
                </p>
                <span
                  className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                    deltaVsTarget >= 0
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                      : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200"
                  }`}
                >
                  {deltaVsTarget >= 0 ? "+" : ""}
                  {deltaVsTarget.toFixed(1)}%{" "}
                  {deltaVsTarget >= 0 ? "above target" : "below target"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div
              ref={chartRef}
              onPointerMove={(e) => {
                const rect = chartRef.current?.getBoundingClientRect();
                if (!rect || steps.length === 0) return;
                const ratio = (e.clientX - rect.left) / rect.width;
                setHoveredIdx(
                  Math.max(
                    0,
                    Math.min(steps.length - 1, Math.floor(ratio * steps.length))
                  )
                );
              }}
              onPointerLeave={() => setHoveredIdx(null)}
              className="relative pt-8"
            >
              <div
                className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 transition-[left] duration-75 ease-out"
                style={{ left: `${pillLeftPct}%` }}
              >
                <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#12161E] px-3 py-1 text-xs font-medium text-white shadow-md">
                  <span className="h-2 w-2 rounded-full bg-sky-300" />
                  <span>
                    Seq #{activeStep?.sequenceNo} · {activeStep?.dateShort}
                  </span>
                  {activeStep && (
                    <span className="font-semibold text-sky-300 tabular-nums">
                      · {activeStep.pct.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>

              <div
                onClick={() => {
                  if (activeStep?.sessionId) {
                    setSelectedSessionId(activeStep.sessionId);
                  }
                }}
                className="relative h-[148px] w-full cursor-pointer"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 border-t border-slate-100"
                  style={{ top: `${yPercent(95)}%` }}
                >
                  <span className="-translate-y-4 inline-block text-[11px] font-medium tabular-nums text-slate-400">
                    95%
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 border-t border-slate-100"
                  style={{ top: `${yPercent(75)}%` }}
                >
                  <span className="-translate-y-4 inline-block text-[11px] font-medium tabular-nums text-slate-400">
                    75%
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 border-t border-dashed border-sky-400/80"
                  style={{ top: `${yPercent(targetPct)}%` }}
                >
                  <span className="-translate-y-4 inline-block rounded bg-white/90 pr-1.5 text-[11px] font-medium text-[#234B84] tabular-nums">
                    Target {targetPct}%
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 bottom-0 z-10 w-px bg-slate-900/75 transition-[left] duration-75 ease-out"
                  style={{ left: `${activeLeftPct}%` }}
                />

                <svg
                  viewBox={`0 0 ${STEP_W} ${STEP_H}`}
                  preserveAspectRatio="none"
                  className="absolute inset-0 h-full w-full overflow-visible"
                  aria-label={`${activeTeam.name} attendance trajectory`}
                >
                  <path
                    d={steppedPath}
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="2.25"
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                  />
                </svg>

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute z-20 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#12161E] ring-2 ring-white shadow-sm"
                  style={{ left: `${activeLeftPct}%`, top: `${hoverDotY}%` }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 z-10 h-2.5 w-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB] ring-2 ring-white shadow-sm"
                  style={{ top: `${endYPercent}%` }}
                />
              </div>

              <div className="mt-2.5 flex items-center gap-[3px]">
                {steps.map((st) => {
                  const colorClass =
                    st.pct >= targetPct
                      ? "bg-[#2563EB]"
                      : st.pct >= targetPct - 7
                      ? "bg-amber-400"
                      : "bg-slate-200";
                  return st.sessionId ? (
                    <button
                      key={st.index}
                      type="button"
                      title={st.label}
                      aria-label={st.label}
                      onClick={() => setSelectedSessionId(st.sessionId!)}
                      className={`h-2.5 flex-1 rounded-[3px] transition hover:opacity-85 ${colorClass} ${
                        st.sessionId === selectedSessionId
                          ? "ring-1 ring-[#12161E]/60 ring-offset-1"
                          : ""
                      }`}
                    />
                  ) : (
                    <span
                      key={st.index}
                      title={st.label}
                      className={`h-2.5 flex-1 rounded-[3px] ${colorClass}`}
                    />
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center justify-between text-xs">
                {xLabels.map((lbl) =>
                  lbl.clickable ? (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => setSelectedSessionId(lbl.id)}
                      className={`rounded-md px-1.5 py-0.5 transition ${
                        lbl.id === selectedSessionId
                          ? "font-semibold text-slate-950"
                          : "font-medium text-slate-400 hover:text-slate-700"
                      }`}
                    >
                      {lbl.dateShort}
                      {lbl.id === latestSessionId ? " · Latest" : ""}
                    </button>
                  ) : (
                    <span
                      key={lbl.id}
                      className="px-1.5 font-medium text-slate-400"
                    >
                      {lbl.dateShort}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </article>

        {/* Next Programme & Role Lineup */}
        <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#234B84]">
                  Slot #{nextTeamProgramme.sequenceNo} ·{" "}
                  {nextTeamProgramme.dateDisplay}
                </span>
                <h2 className="mt-2 text-base font-semibold tracking-tight text-slate-900">
                  {nextTeamProgramme.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {nextTeamProgramme.topic} · {nextTeamProgramme.venue}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {nextTeamProgramme.roles.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {r.studentName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {r.speechTitle
                        ? `Topic: ${r.speechTitle}`
                        : `${r.className}`}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#12161E] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    {r.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <Link
              href="/team-admin/calendar"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#12161E] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Edit Team Roles
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin/posters"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Poster Studio
            </Link>
          </div>
        </article>
      </section>

      {/* Row 3: 3 Co-Leaders + Quick Checklist & Watchlist */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">
                {activeTeam.shortName} Co-Leaders ({coLeaders.length}/3)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Coordinator team managing weekly roll call &amp; roles
              </p>
            </div>
            <Link
              href="/team-admin/settings"
              className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-sky-50 hover:text-[#234B84]"
            >
              Preferences
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {coLeaders.map((ldr) => (
              <div
                key={ldr.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    name={ldr.name}
                    src={ldr.avatarUrl}
                    size="md"
                    fallbackGradient={ldr.avatarGradient}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {ldr.name}
                      {ldr.id === activeLeader.id ? " (You)" : ""}
                    </p>
                    <p className="flex items-center gap-1 truncate font-mono text-[11px] text-slate-500">
                      <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {ldr.email}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-800 ring-1 ring-slate-200">
                  {ldr.availabilityPct}%
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900">
                Action Checklist &amp; Watchlist Students
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Tick off urgent subtasks or follow up with students under 75%
              </p>
            </div>
            <Link
              href="/team-admin/todos"
              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-sky-50 hover:text-[#234B84]"
            >
              All Todos
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Active Checklist ({openTodos[0]?.title ?? "Team Tasks"})
              </p>
              {openTodos.length === 0 ? (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  All {activeTeam.shortName} tasks completed!
                </div>
              ) : (
                openTodos[0].subtasks.slice(0, 4).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    role="checkbox"
                    aria-checked={sub.done}
                    onClick={() => toggleTodoSubtask(openTodos[0].id, sub.id)}
                    className="flex w-full items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3 py-2 text-left transition hover:bg-slate-100/70"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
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
                ))
              )}
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Watchlist (&lt;75% Attendance)
              </p>
              {watchlistStudents.length === 0 ? (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Every {activeTeam.shortName} student is 75%+!
                </div>
              ) : (
                watchlistStudents.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2.5 rounded-2xl border border-rose-200/70 bg-rose-50/50 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 text-rose-600"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {st.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {st.admissionNo} · {st.className}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-rose-700 ring-1 ring-rose-200">
                      {st.attendancePct}%
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </article>
      </section>
    </TeamAdminShell>
  );
}
