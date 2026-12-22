"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ListTodo,
  Mail,
  Mic2,
  Plus,
  Radio,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  UsersRound,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import { TodoChecklistCard } from "@/components/admin/todos/TodoChecklistCard";
import {
  TODO_CATEGORY_META,
  deriveTaskStatus,
  type TodoCategory,
  type TodoPriority,
  type TodoStatus,
} from "@/lib/admin-todos-mock-data";
import {
  HISTORICAL_ATTENDANCE_POINTS,
  isAttendedStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import {
  useCreateTeamProgrammeMutation,
  useTeamWorkspaceQuery,
} from "@/lib/hooks/useTeamWorkspace";
import {
  useCreateStudentMutation,
  useStudentsQuery,
  useUpdateStudentMutation,
} from "@/lib/hooks/useStudents";
import {
  useAssignTeamLeadersMutation,
  useCreateLeaderMutation,
  useTeamsQuery,
  useUpdateLeaderMutation,
  useUpdateTeamMutation,
} from "@/lib/hooks/useTeams";
import {
  useAddSubtaskMutation,
  useCreateTodoMutation,
  useDeleteSubtaskMutation,
  useTodosQuery,
  useToggleSubtaskMutation,
} from "@/lib/hooks/useTodos";
import { STUDENT_CLASSES } from "@/lib/students-mock-data";
import {
  INITIAL_MANAGED_TEAMS,
  getTeamColorHex,
  getTeamDotClass,
  type ManagedTeam,
  type TeamBadgeColor,
  type TeamDetailTab,
  type TeamLeaderProfile,
} from "@/lib/teams-mock-data";

interface TeamExtraSettings {
  targetAttendancePct: number;
  defaultVenue: string;
  watchlistAlerts: boolean;
  autoPosterTheme: boolean;
}

const HOUSE_STYLE_MAP: Record<
  TeamBadgeColor,
  {
    label: string;
    bannerGradient: string;
    dotClass: string;
    barClass: string;
    strokeHex: string;
    softPillClass: string;
    avatarGradient: string;
  }
> = {
  emerald: {
    label: "Haritha Emerald",
    bannerGradient: "from-[#065F46] via-[#10B981] to-[#A7F3D0]",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
    strokeHex: "#10B981",
    softPillClass:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
    avatarGradient: "from-emerald-500 to-teal-600",
  },
  sky: {
    label: "Neela Sky",
    bannerGradient: "from-[#1E3A8A] via-[#0EA5E9] to-[#BAE6FD]",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-500",
    strokeHex: "#0EA5E9",
    softPillClass:
      "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80",
    avatarGradient: "from-sky-500 to-blue-600",
  },
  amber: {
    label: "Surya Amber",
    bannerGradient: "from-[#92400E] via-[#F59E0B] to-[#FDE68A]",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
    strokeHex: "#F59E0B",
    softPillClass:
      "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
    avatarGradient: "from-amber-500 to-orange-500",
  },
  rose: {
    label: "Aruna Rose",
    bannerGradient: "from-[#881337] via-[#F43F5E] to-[#FECDD3]",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-500",
    strokeHex: "#F43F5E",
    softPillClass:
      "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80",
    avatarGradient: "from-rose-500 to-pink-600",
  },
};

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
  const monthIdx = Number(match[2]) - 1;
  const day = match[3];
  return `${SHORT_MONTHS[monthIdx] ?? "Dec"} ${day}`;
}

const MIN_Y = 60;
const MAX_Y = 100;
const STEP_SVG_W = 600;
const STEP_SVG_H = 148;
const STEP_PAD_TOP = 10;
const STEP_PAD_BOTTOM = 10;

function clampTrajectoryPct(p: number): number {
  return Math.max(MIN_Y, Math.min(MAX_Y, p));
}

function stepYCoord(p: number): number {
  const ratio = (MAX_Y - clampTrajectoryPct(p)) / (MAX_Y - MIN_Y);
  return STEP_PAD_TOP + ratio * (STEP_SVG_H - STEP_PAD_TOP - STEP_PAD_BOTTOM);
}

function stepYPercent(p: number): number {
  return (stepYCoord(p) / STEP_SVG_H) * 100;
}

interface TeamTrendStep {
  index: number;
  pct: number;
  sessionId?: string;
  dateShort: string;
  sequenceNo: number;
  label: string;
}

function DotProgressMeter({
  pct,
  barClass,
  dots = 36,
  ariaLabel,
  compact = false,
}: {
  pct: number;
  barClass: string;
  dots?: number;
  ariaLabel: string;
  compact?: boolean;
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
          className={`shrink-0 rounded-full transition-colors duration-300 ${compact ? "h-1.5 w-1.5" : "h-1.5 w-1.5 sm:h-2 sm:w-2"
            } ${idx < filled ? barClass : "bg-slate-200/85"}`}
        />
      ))}
    </div>
  );
}

function TeamAttendanceTrajectoryCard({
  team,
  leadersCount,
  activeStudentsCount,
  baseTeamPct,
  targetPct,
  sessions,
  selectedSessionId,
  onSelectSession,
}: {
  team: ManagedTeam;
  leadersCount: number;
  activeStudentsCount: number;
  baseTeamPct: number;
  targetPct: number;
  sessions: PassedSamajamSession[];
  selectedSessionId: string;
  onSelectSession: (sessionId: string) => void;
}) {
  const [range, setRange] = useState<"4w" | "8w">("4w");
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);
  const chartAreaRef = useRef<HTMLDivElement>(null);

  const chronologicalSessions = useMemo(() => {
    const ordered = [...sessions].sort((a, b) => a.sequenceNo - b.sequenceNo);
    const deltas = [-11.4, -4.8, -2.1, 0];
    return ordered.map((s, idx) => {
      const offset = deltas[Math.min(deltas.length - 1, idx)] ?? 0;
      const pct = Math.max(62, Math.min(99, Number((baseTeamPct + offset).toFixed(1))));
      return {
        id: s.id,
        dateShort: s.dateShort,
        sequenceNo: s.sequenceNo,
        pct,
      };
    });
  }, [sessions, baseTeamPct]);

  const latestSessionId =
    chronologicalSessions[chronologicalSessions.length - 1]?.id ?? "";

  const selectedSummary = useMemo(
    () =>
      chronologicalSessions.find((s) => s.id === selectedSessionId) ??
      chronologicalSessions[chronologicalSessions.length - 1],
    [chronologicalSessions, selectedSessionId]
  );

  const currentPct = selectedSummary?.pct ?? baseTeamPct;
  const deltaVsTarget = currentPct - targetPct;

  const historicalBaseline = useMemo(
    () =>
      HISTORICAL_ATTENDANCE_POINTS.map((h, i) => ({
        id: h.id,
        dateShort: h.dateShort,
        sequenceNo: h.sequenceNo,
        pct: Math.max(
          62,
          Math.min(98, Number((baseTeamPct - 14.5 + i * 1.4).toFixed(1)))
        ),
        clickable: false,
      })),
    [baseTeamPct]
  );

  const { steps, markerBucketIdx, xLabels } = useMemo(() => {
    const out: TeamTrendStep[] = [];

    if (range === "4w") {
      const perSession = 8;
      const offsets = [0, 0.8, 0, -0.7, 0];
      chronologicalSessions.forEach((sess, sIdx) => {
        const prevPct =
          sIdx === 0
            ? historicalBaseline[historicalBaseline.length - 1]?.pct ??
            sess.pct - 2
            : chronologicalSessions[sIdx - 1].pct;
        for (let sub = 0; sub < perSession; sub++) {
          let pct: number;
          if (sub < 3) {
            const t = (sub + 1) / 3;
            pct = prevPct + (sess.pct - prevPct) * t;
          } else {
            pct = sess.pct + offsets[sub - 3];
          }
          out.push({
            index: out.length,
            pct: clampTrajectoryPct(pct),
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
        chronologicalSessions.findIndex((s) => s.id === selectedSessionId)
      );
      return {
        steps: out,
        markerBucketIdx: selIdx * perSession + 1,
        xLabels: chronologicalSessions.map((s) => ({
          id: s.id,
          dateShort: s.dateShort,
          clickable: true,
        })),
      };
    }

    const combined = [
      ...historicalBaseline,
      ...chronologicalSessions.map((s) => ({
        ...s,
        clickable: true,
      })),
    ];

    const perSession = 4;
    combined.forEach((pt, idx) => {
      const prevPct = idx === 0 ? pt.pct - 2.2 : combined[idx - 1].pct;
      for (let sub = 0; sub < perSession; sub++) {
        let pct: number;
        if (sub === 0) {
          pct = prevPct + (pt.pct - prevPct) * 0.45;
        } else if (sub === 1) {
          pct = pt.pct - 0.5;
        } else {
          pct = pt.pct + (sub === 2 ? 0.4 : 0);
        }
        out.push({
          index: out.length,
          pct: clampTrajectoryPct(pct),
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
  }, [range, chronologicalSessions, historicalBaseline, selectedSessionId]);

  const { steppedPath, endYPercent } = useMemo(() => {
    if (steps.length === 0) return { steppedPath: "", endYPercent: 50 };
    const colW = STEP_SVG_W / steps.length;
    let d = "";
    steps.forEach((st, i) => {
      const x1 = i * colW;
      const x2 = (i + 1) * colW;
      const y = stepYCoord(st.pct);
      if (i === 0) {
        d += `M ${x1.toFixed(2)} ${y.toFixed(2)} L ${x2.toFixed(2)} ${y.toFixed(
          2
        )}`;
      } else {
        d += ` L ${x1.toFixed(2)} ${y.toFixed(2)} L ${x2.toFixed(2)} ${y.toFixed(
          2
        )}`;
      }
    });
    const lastStep = steps[steps.length - 1];
    return {
      steppedPath: d,
      endYPercent: stepYPercent(lastStep.pct),
    };
  }, [steps]);

  const targetYPercent = stepYPercent(targetPct);
  const grid95Percent = stepYPercent(95);
  const grid75Percent = stepYPercent(75);
  const activeIdx =
    hoveredBucketIdx !== null && hoveredBucketIdx < steps.length
      ? hoveredBucketIdx
      : markerBucketIdx;
  const activeStep = steps[activeIdx];
  const activeMarkerLeftPct =
    steps.length > 0 ? ((activeIdx + 0.5) / steps.length) * 100 : 0;
  const pillLeftPct = Math.min(82, Math.max(18, activeMarkerLeftPct));
  const hoverDotYPercent = activeStep
    ? stepYPercent(activeStep.pct)
    : endYPercent;

  const handleChartPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = chartAreaRef.current;
    if (!el || steps.length === 0) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    const idx = Math.max(
      0,
      Math.min(steps.length - 1, Math.floor(ratio * steps.length))
    );
    setHoveredBucketIdx(idx);
  };

  const handleChartAreaClick = () => {
    if (hoveredBucketIdx === null) return;
    const step = steps[hoveredBucketIdx];
    if (step?.sessionId) {
      onSelectSession(step.sessionId);
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10">
      <div>
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#234B84] to-[#4BA5E2] text-white shadow-sm">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                {team.name} Attendance at {currentPct.toFixed(1)}%
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {team.shortName} · {leadersCount}/3 leaders verified ·{" "}
                {activeStudentsCount} active students
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Chart timeframe"
            className="inline-flex items-center rounded-full bg-slate-100 p-1"
          >
            {(["4w", "8w"] as const).map((opt) => {
              const active = range === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRange(opt)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${active
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                    }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero Metric + Target Comparison */}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-[40px] font-semibold leading-none tracking-tight tabular-nums text-slate-950">
              {currentPct.toFixed(1)}%
            </span>
            <span className="text-sm font-medium text-slate-500">
              of active students attended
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
              className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${deltaVsTarget >= 0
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

      {/* Stepped Line Chart + 32-Block Capsule Ticker */}
      <div className="mt-6">
        <div
          ref={chartAreaRef}
          onPointerMove={handleChartPointerMove}
          onPointerLeave={() => setHoveredBucketIdx(null)}
          className="relative pt-8"
        >
          {/* Floating Dark Milestone Pill */}
          <div
            className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 transition-[left] duration-75 ease-out"
            style={{ left: `${pillLeftPct}%` }}
          >
            <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#12161E] px-3 py-1 text-xs font-medium text-white shadow-md shadow-slate-950/20">
              <span
                className="flex h-2.5 w-2.5 items-center justify-center rounded-full border border-sky-300"
                aria-hidden="true"
              >
                <span className="h-1 w-1 rounded-full bg-sky-300" />
              </span>
              <span>
                Seq #{activeStep?.sequenceNo ?? selectedSummary?.sequenceNo} ·{" "}
                {activeStep?.dateShort ?? selectedSummary?.dateShort}
              </span>
              {activeStep && (
                <span className="font-semibold text-sky-300 tabular-nums">
                  · {activeStep.pct.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          {/* Chart SVG & Labels */}
          <div
            onClick={handleChartAreaClick}
            className={`relative h-[148px] w-full ${hoveredBucketIdx !== null && activeStep?.sessionId
              ? "cursor-pointer"
              : "cursor-crosshair"
              }`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-slate-100"
              style={{ top: `${grid95Percent}%` }}
            >
              <span className="-translate-y-4 inline-block text-[11px] font-medium tabular-nums text-slate-400">
                95%
              </span>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-slate-100"
              style={{ top: `${grid75Percent}%` }}
            >
              <span className="-translate-y-4 inline-block text-[11px] font-medium tabular-nums text-slate-400">
                75%
              </span>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-sky-400/80"
              style={{ top: `${targetYPercent}%` }}
            >
              <span className="-translate-y-4 inline-block rounded bg-white/90 pr-1.5 text-[11px] font-medium text-[#234B84] tabular-nums">
                Target {targetPct}%
              </span>
            </div>

            {/* Vertical Milestone Marker Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 bottom-0 z-10 w-px bg-slate-900/75 transition-[left] duration-75 ease-out"
              style={{ left: `${activeMarkerLeftPct}%` }}
            />

            <svg
              viewBox={`0 0 ${STEP_SVG_W} ${STEP_SVG_H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full overflow-visible"
              aria-label={`${team.name} attendance trajectory stepped chart`}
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

            {/* Scrubber Dot on Stepped Line */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute z-20 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#12161E] ring-2 ring-white shadow-sm transition-[left,top] duration-75 ease-out"
              style={{
                left: `${activeMarkerLeftPct}%`,
                top: `${hoverDotYPercent}%`,
              }}
            />

            {/* Right Endpoint Dot */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 z-10 h-2.5 w-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB] ring-2 ring-white shadow-sm"
              style={{ top: `${endYPercent}%` }}
            />
          </div>

          {/* 32-Block Capsule Ticker Strip */}
          <div
            className="mt-2.5 flex items-center gap-[3px]"
            role="group"
            aria-label="Weekly team attendance status blocks"
          >
            {steps.map((st) => {
              const colorClass =
                st.pct >= targetPct
                  ? "bg-[#2563EB]"
                  : st.pct >= targetPct - 7
                    ? "bg-amber-400"
                    : "bg-slate-200";
              const isSelectedBucket = st.sessionId === selectedSessionId;
              const isHoveredBucket = hoveredBucketIdx === st.index;
              const ringClass = isSelectedBucket
                ? "ring-1 ring-[#12161E]/60 ring-offset-1"
                : "";
              const hoverClass = isHoveredBucket
                ? "scale-y-125 brightness-110"
                : "";

              if (st.sessionId) {
                return (
                  <button
                    key={st.index}
                    type="button"
                    title={st.label}
                    aria-label={st.label}
                    onFocus={() => setHoveredBucketIdx(st.index)}
                    onBlur={() => setHoveredBucketIdx(null)}
                    onClick={() => onSelectSession(st.sessionId!)}
                    className={`h-2.5 flex-1 rounded-[3px] transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-slate-900 ${colorClass} ${ringClass} ${hoverClass}`}
                  />
                );
              }

              return (
                <span
                  key={st.index}
                  title={st.label}
                  className={`h-2.5 flex-1 rounded-[3px] transition ${colorClass} ${hoverClass}`}
                />
              );
            })}
          </div>

          {/* X-Axis Clickable Labels */}
          <div className="mt-2.5 flex items-center justify-between text-xs">
            {xLabels.map((lbl) => {
              const isActive = lbl.id === selectedSessionId;
              const isLatest = lbl.id === latestSessionId;
              if (lbl.clickable) {
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => onSelectSession(lbl.id)}
                    className={`rounded-md px-1.5 py-0.5 transition ${isActive
                      ? "font-semibold text-slate-950"
                      : "font-medium text-slate-400 hover:text-slate-700"
                      }`}
                  >
                    {lbl.dateShort}
                    {isLatest ? " · Latest" : ""}
                  </button>
                );
              }
              return (
                <span
                  key={lbl.id}
                  className="px-1.5 font-medium text-slate-400"
                >
                  {lbl.dateShort}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}

export function TeamDetailClient({
  teamId,
  initialTab = "overview",
}: {
  teamId: string;
  initialTab?: TeamDetailTab;
}) {
  const router = useRouter();

  const { data: teamsData } = useTeamsQuery();
  const { data: students = [] } = useStudentsQuery();
  const { data: todos = [] } = useTodosQuery(teamId);

  const updateTeamMutation = useUpdateTeamMutation();
  const assignLeadersMutation = useAssignTeamLeadersMutation();
  const createLeaderMutation = useCreateLeaderMutation();
  const updateLeaderMutation = useUpdateLeaderMutation();
  const createStudentMutation = useCreateStudentMutation();
  const updateStudentMutation = useUpdateStudentMutation();
  const createTodoMutation = useCreateTodoMutation();
  const toggleSubtaskMutation = useToggleSubtaskMutation(teamId);
  const addSubtaskMutation = useAddSubtaskMutation();
  const deleteSubtaskMutation = useDeleteSubtaskMutation();

  const allTeams = useMemo(
    () =>
      teamsData?.teams && teamsData.teams.length > 0
        ? teamsData.teams
        : INITIAL_MANAGED_TEAMS.map((t) => ({
            ...t,
            targetAttendancePct: 85,
            defaultVenue: "Main Samajam Hall",
            watchlistAlerts: true,
            autoPosterTheme: true,
          })),
    [teamsData?.teams]
  );

  const leaders = useMemo(() => teamsData?.leaders ?? [], [teamsData?.leaders]);

  const team = useMemo(
    () => allTeams.find((t) => t.id === teamId) ?? allTeams[0],
    [allTeams, teamId]
  );

  const {
    data: workspaceData,
    isLoading: isWorkspaceLoading,
    isFetching: isWorkspaceFetching,
  } = useTeamWorkspaceQuery(team.id);
  const createProgrammeMutation = useCreateTeamProgrammeMutation(team.id);

  const sessions = useMemo(
    () => workspaceData?.sessions ?? [],
    [workspaceData?.sessions]
  );
  const teamProgrammes = useMemo(
    () => workspaceData?.programmes ?? [],
    [workspaceData?.programmes]
  );

  // Add Programme Modal state
  const [addProgrammeOpen, setAddProgrammeOpen] = useState(false);
  const [newProgTitle, setNewProgTitle] = useState("");
  const [newProgTopic, setNewProgTopic] = useState("");
  const [newProgDate, setNewProgDate] = useState("2026-12-22");
  const [newProgVenue, setNewProgVenue] = useState("Main Samajam Hall");

  const [activeTab, setActiveTab] = useState<TeamDetailTab>(initialTab);
  const [selectedOverviewSessionId, setSelectedOverviewSessionId] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);

  const selectTab = (nextTab: TeamDetailTab) => {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const nextUrl =
        nextTab === "overview"
          ? `/admin/teams/${team.id}`
          : `/admin/teams/${team.id}/${nextTab}`;
      window.history.replaceState(null, "", nextUrl);
    }
  };

  // Members tab filters & selection
  const [memberSearch, setMemberSearch] = useState("");
  const [memberClassFilter, setMemberClassFilter] = useState("all");
  const [memberHealthFilter, setMemberHealthFilter] = useState<
    "all" | "healthy" | "watchlist"
  >("all");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [bulkMoveTarget, setBulkMoveTarget] = useState(
    allTeams.find((t) => t.id !== team.id)?.id ?? "team-neela"
  );

  // Leaders modal state
  const [leadersModalOpen, setLeadersModalOpen] = useState(false);
  const [draftLeaderIds, setDraftLeaderIds] = useState<string[]>(
    team.leaderIds
  );
  const [newLeaderName, setNewLeaderName] = useState("");
  const [newLeaderEmail, setNewLeaderEmail] = useState("");

  // Add / Assign student modal state
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [studentModalMode, setStudentModalMode] = useState<"assign" | "create">(
    "assign"
  );
  const [assignSearch, setAssignSearch] = useState("");
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentAdno, setNewStudentAdno] = useState("");
  const [newStudentClass, setNewStudentClass] = useState<string>(
    STUDENT_CLASSES[2]
  );

  // Todos tab filters & modals
  const [todoStatusFilter, setTodoStatusFilter] = useState<"all" | TodoStatus>(
    "all"
  );
  const [todoCategoryFilter, setTodoCategoryFilter] = useState<
    "all" | TodoCategory
  >("all");
  const [includeGeneralTodos, setIncludeGeneralTodos] = useState(false);
  const [createTodoOpen, setCreateTodoOpen] = useState(false);
  const [newTodoTitle, setNewTodoTitle] = useState("");
  const [newTodoDesc, setNewTodoDesc] = useState("");
  const [newTodoCategory, setNewTodoCategory] =
    useState<TodoCategory>("team-prep");
  const [newTodoPriority, setNewTodoPriority] =
    useState<TodoPriority>("medium");
  const [newTodoDueDate, setNewTodoDueDate] = useState("2026-12-15");
  const [newTodoLeadId, setNewTodoLeadId] = useState(
    team.leaderIds[0] ?? "ldr-1"
  );
  const [newTodoSubtasksText, setNewTodoSubtasksText] = useState(
    "Confirm speaker shortlist\nPrepare Malayalam intro note\nNotify team channel"
  );
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [newInlineSubtask, setNewInlineSubtask] = useState("");

  // Settings tab state
  const savedExtra: TeamExtraSettings = useMemo(
    () => ({
      targetAttendancePct: team.targetAttendancePct ?? 85,
      defaultVenue: team.defaultVenue ?? "Main Samajam Hall",
      watchlistAlerts: team.watchlistAlerts ?? true,
      autoPosterTheme: team.autoPosterTheme ?? true,
    }),
    [
      team.targetAttendancePct,
      team.defaultVenue,
      team.watchlistAlerts,
      team.autoPosterTheme,
    ]
  );
  const [draftName, setDraftName] = useState(team.name);
  const [draftShortName, setDraftShortName] = useState(team.shortName);
  const [draftMotto, setDraftMotto] = useState(team.motto);
  const [draftColor, setDraftColor] = useState<TeamBadgeColor>(team.color);
  const [draftRotationOrder, setDraftRotationOrder] = useState(
    String(team.rotationOrder)
  );
  const [draftExtra, setDraftExtra] = useState<TeamExtraSettings>(savedExtra);
  const [leaderEmailDrafts, setLeaderEmailDrafts] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    setDraftName(team.name);
    setDraftShortName(team.shortName);
    setDraftMotto(team.motto);
    setDraftColor(team.color);
    setDraftRotationOrder(String(team.rotationOrder));
    setDraftLeaderIds(team.leaderIds);
    setDraftExtra({
      targetAttendancePct: team.targetAttendancePct ?? 85,
      defaultVenue: team.defaultVenue ?? "Main Samajam Hall",
      watchlistAlerts: team.watchlistAlerts ?? true,
      autoPosterTheme: team.autoPosterTheme ?? true,
    });
  }, [team]);

  useEffect(() => {
    const map: Record<string, string> = {};
    for (const l of leaders) {
      map[l.id] = l.email;
    }
    setLeaderEmailDrafts(map);
  }, [leaders]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const houseStyle = HOUSE_STYLE_MAP[team.color] ?? HOUSE_STYLE_MAP.emerald;

  const teamLeaders = useMemo(
    () =>
      team.leaderIds
        .map((id) => leaders.find((l) => l.id === id))
        .filter((l): l is TeamLeaderProfile => Boolean(l)),
    [team.leaderIds, leaders]
  );

  const teamStudents = useMemo(
    () => students.filter((s) => s.active && s.teamId === team.id),
    [students, team.id]
  );

  const computedAttendancePct = useMemo(() => {
    if (teamStudents.length === 0) return team.attendancePct;
    const avg =
      teamStudents.reduce((sum, s) => sum + s.attendancePct, 0) /
      teamStudents.length;
    return Math.round(avg);
  }, [teamStudents, team.attendancePct]);

  const watchlistCount = useMemo(
    () => teamStudents.filter((s) => s.attendancePct < 75).length,
    [teamStudents]
  );

  const classDistributionLabel = useMemo(() => {
    const counts = new Map<string, number>();
    for (const st of teamStudents) {
      counts.set(st.className, (counts.get(st.className) ?? 0) + 1);
    }
    const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    return entries.length > 0
      ? `Top: ${entries[0][0]} (${entries[0][1]})`
      : "No students yet";
  }, [teamStudents]);

  const avgLeaderAvailability = useMemo(() => {
    if (teamLeaders.length === 0) return 0;
    return Math.round(
      teamLeaders.reduce((sum, l) => sum + l.availabilityPct, 0) /
      teamLeaders.length
    );
  }, [teamLeaders]);

  // Passed Tuesday sessions scoped to this team's students
  const teamSessionLogs = useMemo(() => {
    const teamStudentSet = new Set(teamStudents.map((s) => s.id));
    return [...sessions]
      .sort((a, b) => b.sequenceNo - a.sequenceNo)
      .map((session) => {
        const recs = session.records.filter((r) =>
          teamStudentSet.has(r.studentId)
        );
        const present = recs.filter((r) => r.status === "present").length;
        const late = recs.filter((r) => r.status === "late").length;
        const excused = recs.filter((r) => r.status === "excused").length;
        const absent = recs.filter((r) => r.status === "absent").length;
        const total = recs.length;
        const attended = recs.filter((r) => isAttendedStatus(r.status)).length;
        const pct = total > 0 ? Math.round((attended / total) * 100) : 0;
        return {
          session,
          present,
          late,
          excused,
          absent,
          total,
          pct,
        };
      });
  }, [sessions, teamStudents]);

  const topContributors = useMemo(
    () =>
      [...teamStudents]
        .sort((a, b) => b.rolesCount - a.rolesCount)
        .slice(0, 4),
    [teamStudents]
  );

  // Members tab filtered rows
  const filteredRosterStudents = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return teamStudents.filter((s) => {
      if (memberClassFilter !== "all" && s.className !== memberClassFilter) {
        return false;
      }
      if (memberHealthFilter === "healthy" && s.attendancePct < 85) {
        return false;
      }
      if (memberHealthFilter === "watchlist" && s.attendancePct >= 75) {
        return false;
      }
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.admissionNo.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [teamStudents, memberSearch, memberClassFilter, memberHealthFilter]);

  const assignableStudents = useMemo(() => {
    const q = assignSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (s.teamId === team.id) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.admissionNo.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [students, team.id, assignSearch]);

  // Todos scoped to this team
  const teamScopedTodos = useMemo(() => {
    return todos.filter(
      (t) =>
        t.teamId === team.id ||
        (includeGeneralTodos && t.teamId === "general")
    );
  }, [todos, team.id, includeGeneralTodos]);

  const filteredTodos = useMemo(() => {
    return teamScopedTodos.filter((t) => {
      const status = deriveTaskStatus(t.subtasks);
      if (todoStatusFilter !== "all" && status !== todoStatusFilter) {
        return false;
      }
      if (todoCategoryFilter !== "all" && t.category !== todoCategoryFilter) {
        return false;
      }
      return true;
    });
  }, [teamScopedTodos, todoStatusFilter, todoCategoryFilter]);

  const openTodoCount = useMemo(
    () =>
      teamScopedTodos.filter((t) => deriveTaskStatus(t.subtasks) !== "completed")
        .length,
    [teamScopedTodos]
  );

  const detailTask = useMemo(
    () => todos.find((t) => t.id === detailTaskId) ?? null,
    [todos, detailTaskId]
  );

  const currentRoutePath =
    activeTab === "overview"
      ? `/admin/teams/${team.id}`
      : `/admin/teams/${team.id}/${activeTab}`;

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(currentRoutePath);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1600);
      showToast(`Copied route ${currentRoutePath}`);
    } catch {
      showToast(`Route: ${currentRoutePath}`);
    }
  };

  const handleExportTeamCsv = () => {
    const headers = [
      "Admission No",
      "Name",
      "Class",
      "Team",
      "Attendance %",
      "Days Present",
      "Total Days",
      "Stage Roles",
    ];
    const rows = teamStudents.map((s) => [
      s.admissionNo,
      `"${s.name.replace(/"/g, '""')}"`,
      s.className,
      `"${team.name}"`,
      `${s.attendancePct}%`,
      String(s.daysPresent),
      String(s.totalDays),
      String(s.rolesCount),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${team.id}-roster.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${teamStudents.length} ${team.shortName} members to CSV`);
  };

  // Leaders modal handlers
  const openLeadersModal = () => {
    setDraftLeaderIds(team.leaderIds);
    setNewLeaderName("");
    setNewLeaderEmail("");
    setLeadersModalOpen(true);
  };

  const toggleDraftLeader = (id: string) => {
    setDraftLeaderIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) {
        showToast("Each team supports up to 3 Team Leaders");
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleAddInlineLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeaderName.trim() || !newLeaderEmail.trim()) return;
    try {
      const { leader } = await createLeaderMutation.mutateAsync({
        name: newLeaderName.trim(),
        email: newLeaderEmail.trim().toLowerCase(),
        teamId: team.id,
      });
      setLeaderEmailDrafts((prev) => ({ ...prev, [leader.id]: leader.email }));
      setDraftLeaderIds((prev) =>
        prev.length < 3 ? [...prev, leader.id] : prev
      );
      setNewLeaderName("");
      setNewLeaderEmail("");
      showToast(`Created leader ${leader.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to create leader"
      );
    }
  };

  const handleSaveLeaders = async () => {
    const chosen = draftLeaderIds.slice(0, 3);
    try {
      await assignLeadersMutation.mutateAsync({
        teamId: team.id,
        leaderIds: chosen,
      });
      setLeadersModalOpen(false);
      showToast(`Updated ${chosen.length}/3 leaders for ${team.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update leaders"
      );
    }
  };

  // Student roster handlers
  const handleToggleSelectAllRoster = () => {
    const visibleIds = filteredRosterStudents.map((s) => s.id);
    const allSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedStudentIds.includes(id));
    if (allSelected) {
      setSelectedStudentIds((prev) =>
        prev.filter((id) => !visibleIds.includes(id))
      );
    } else {
      setSelectedStudentIds((prev) =>
        Array.from(new Set([...prev, ...visibleIds]))
      );
    }
  };

  const handleBulkMoveStudents = async () => {
    if (selectedStudentIds.length === 0) return;
    const targetName =
      allTeams.find((t) => t.id === bulkMoveTarget)?.name ?? "selected team";
    const ids = [...selectedStudentIds];
    try {
      await Promise.all(
        ids.map((id) =>
          updateStudentMutation.mutateAsync({ id, teamId: bulkMoveTarget })
        )
      );
      setSelectedStudentIds([]);
      showToast(`Moved ${ids.length} student(s) to ${targetName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to move students");
    }
  };

  const handleIncrementRole = async (studentId: string) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;
    try {
      await updateStudentMutation.mutateAsync({
        id: studentId,
        rolesCount: target.rolesCount + 1,
      });
      showToast("Logged +1 stage role participation");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to log stage role"
      );
    }
  };

  const handleCreateProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProgTitle.trim()) return;
    try {
      const { programme } = await createProgrammeMutation.mutateAsync({
        title: newProgTitle.trim(),
        topic: newProgTopic.trim(),
        date: newProgDate,
        venue: newProgVenue.trim() || "Main Samajam Hall",
        type: "team",
      });
      setNewProgTitle("");
      setNewProgTopic("");
      setAddProgrammeOpen(false);
      showToast(`Added programme "${programme.title}"`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to create programme"
      );
    }
  };

  const handleAssignExistingStudent = async (studentId: string) => {
    try {
      await updateStudentMutation.mutateAsync({
        id: studentId,
        teamId: team.id,
        active: true,
      });
      showToast(`Assigned student to ${team.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to assign student"
      );
    }
  };

  const handleCreateStudentInTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    const nextAdno =
      newStudentAdno.trim().toUpperCase() ||
      `KS-${120 + students.length + 1}`;
    try {
      const { student } = await createStudentMutation.mutateAsync({
        admissionNo: nextAdno,
        name: newStudentName.trim(),
        className: newStudentClass,
        teamId: team.id,
      });
      setNewStudentName("");
      setNewStudentAdno("");
      setStudentModalOpen(false);
      showToast(`Added ${student.name} (${student.admissionNo}) to ${team.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to add student"
      );
    }
  };

  // Todo handlers
  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const task = todos.find((t) => t.id === taskId);
    const sub = task?.subtasks.find((s) => s.id === subtaskId);
    if (!sub) return;
    try {
      await toggleSubtaskMutation.mutateAsync({
        todoId: taskId,
        subtaskId,
        done: !sub.done,
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update subtask"
      );
    }
  };

  const handleCreateTeamTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoTitle.trim()) return;
    const lines = newTodoSubtasksText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    try {
      const { todo } = await createTodoMutation.mutateAsync({
        title: newTodoTitle.trim(),
        description:
          newTodoDesc.trim() ||
          `${team.name} coordinator checklist item created from Team Detail.`,
        category: newTodoCategory,
        teamId: team.id,
        priority: newTodoPriority,
        dueDate: newTodoDueDate || "2026-12-15",
        leadAssigneeId: newTodoLeadId,
        subtasks: lines,
      });
      setNewTodoTitle("");
      setNewTodoDesc("");
      setCreateTodoOpen(false);
      showToast(`Created team task "${todo.title}"`);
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
      showToast(
        err instanceof Error ? err.message : "Failed to delete subtask"
      );
    }
  };

  // Settings handlers
  const hasSettingsChanges = useMemo(() => {
    const teamFieldChanged =
      draftName.trim() !== team.name ||
      draftShortName.trim() !== team.shortName ||
      draftMotto.trim() !== team.motto ||
      draftColor !== team.color ||
      Number(draftRotationOrder) !== team.rotationOrder ||
      draftExtra.targetAttendancePct !== savedExtra.targetAttendancePct ||
      draftExtra.defaultVenue !== savedExtra.defaultVenue ||
      draftExtra.watchlistAlerts !== savedExtra.watchlistAlerts ||
      draftExtra.autoPosterTheme !== savedExtra.autoPosterTheme;

    const emailChanged = teamLeaders.some(
      (l) => (leaderEmailDrafts[l.id] ?? l.email).trim() !== l.email
    );

    return teamFieldChanged || emailChanged;
  }, [
    draftName,
    draftShortName,
    draftMotto,
    draftColor,
    draftRotationOrder,
    draftExtra,
    savedExtra,
    team,
    teamLeaders,
    leaderEmailDrafts,
  ]);

  const handleCancelSettings = () => {
    setDraftName(team.name);
    setDraftShortName(team.shortName);
    setDraftMotto(team.motto);
    setDraftColor(team.color);
    setDraftRotationOrder(String(team.rotationOrder));
    setDraftExtra(savedExtra);
    const resetEmails: Record<string, string> = {};
    for (const l of leaders) {
      resetEmails[l.id] = l.email;
    }
    setLeaderEmailDrafts(resetEmails);
    showToast("Reverted unsaved team settings");
  };

  const handleSaveSettings = async () => {
    const cleanedName = draftName.trim() || team.name;
    const cleanedShort =
      draftShortName.trim() ||
      cleanedName.replace(/^team\s+/i, "").trim() ||
      team.shortName;
    const parsedRotation = Math.max(
      1,
      Number(draftRotationOrder) || team.rotationOrder
    );

    try {
      await updateTeamMutation.mutateAsync({
        id: team.id,
        name: cleanedName,
        shortName: cleanedShort,
        motto: draftMotto.trim() || team.motto,
        color: draftColor,
        rotationOrder: parsedRotation,
        targetAttendancePct: draftExtra.targetAttendancePct,
        defaultVenue: draftExtra.defaultVenue,
        watchlistAlerts: draftExtra.watchlistAlerts,
        autoPosterTheme: draftExtra.autoPosterTheme,
      });

      const emailUpdates = teamLeaders.filter(
        (l) =>
          leaderEmailDrafts[l.id] &&
          leaderEmailDrafts[l.id].trim().toLowerCase() !== l.email
      );
      if (emailUpdates.length > 0) {
        await Promise.all(
          emailUpdates.map((l) =>
            updateLeaderMutation.mutateAsync({
              leaderId: l.id,
              email: leaderEmailDrafts[l.id].trim().toLowerCase(),
            })
          )
        );
      }

      showToast(`Saved ${cleanedName} settings`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save team settings"
      );
    }
  };

  const tabItems: {
    id: TeamDetailTab;
    label: string;
    badge?: string | number;
    icon: React.ReactNode;
  }[] = [
      {
        id: "overview",
        label: "Overview",
        icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />,
      },
      {
        id: "programmes",
        label: "Programmes",
        badge: teamProgrammes.length,
        icon: <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />,
      },
      {
        id: "attendance",
        label: "Attendance",
        badge: teamSessionLogs.length,
        icon: <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />,
      },
      {
        id: "members",
        label: "Members",
        badge: `${teamStudents.length} + ${teamLeaders.length}`,
        icon: <Users className="h-3.5 w-3.5" aria-hidden="true" />,
      },
      {
        id: "todos",
        label: "Todos",
        badge: openTodoCount,
        icon: <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />,
      },
      {
        id: "settings",
        label: "Settings",
        icon: <Settings className="h-3.5 w-3.5" aria-hidden="true" />,
      },
    ];

  const teamSwitcherOptions = allTeams.map((t) => ({
    value: t.id,
    label: t.name,
    dotClass: getTeamDotClass(t.color),
    dotColor: getTeamColorHex(t.color),
    hint: `Slot #${t.rotationOrder}`,
  }));

  const otherTeamOptions = allTeams
    .filter((t) => t.id !== team.id)
    .map((t) => ({
      value: t.id,
      label: t.name,
      dotClass: getTeamDotClass(t.color),
      dotColor: getTeamColorHex(t.color),
    }));

  useEffect(() => {
    if (
      otherTeamOptions.length > 0 &&
      !otherTeamOptions.some((o) => o.value === bulkMoveTarget)
    ) {
      setBulkMoveTarget(otherTeamOptions[0].value);
    }
  }, [otherTeamOptions, bulkMoveTarget]);

  const activeTabLabel =
    tabItems.find((t) => t.id === activeTab)?.label ?? "Overview";

  return (
    <AdminShell
      activeNavId="teams"
      selectedTeamId={team.id}
      activeTeamTab={activeTab}
      onSelectTeam={(id) => {
        if (id === "all") {
          router.push("/admin/teams");
        } else if (id !== team.id) {
          router.push(
            activeTab === "overview"
              ? `/admin/teams/${id}`
              : `/admin/teams/${id}/${activeTab}`
          );
        }
      }}
      onSelectTeamTab={(targetTeamId, tab) => {
        if (targetTeamId === team.id) {
          selectTab(tab);
        } else {
          router.push(
            tab === "overview"
              ? `/admin/teams/${targetTeamId}`
              : `/admin/teams/${targetTeamId}/${tab}`
          );
        }
      }}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Hero Band */}
      <section className="mt-8 flex flex-col gap-5 lg:flex-row pt-5 lg:items-end lg:justify-between">
        <div className="space-y-2.5">
          {/* <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/teams"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Teams
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
              <span
                className={`h-2 w-2 rounded-full ${houseStyle.dotClass} ring-2 ring-white/50`}
              />
              {houseStyle.label} · Rotation #{team.rotationOrder}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md ring-1 ring-white/15">
              {activeTabLabel}
            </span>
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md">
              Target {savedExtra.targetAttendancePct}%+
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] text-white/85 transition hover:bg-white/20"
            >
              {currentRoutePath}
              {copiedPath ? (
                <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
              ) : (
                <Copy className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          </div> */}

          <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
            {team.name}
          </h1>
          <p className="max-w-2xl text-sm text-white/80">{team.motto}</p>
        </div>

        {/* Right Switcher & Quick Action Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-48">
            <CustomSelect
              ariaLabel="Switch team detail page"
              value={team.id}
              onChange={(nextId) => {
                if (nextId !== team.id) {
                  router.push(
                    activeTab === "overview"
                      ? `/admin/teams/${nextId}`
                      : `/admin/teams/${nextId}/${activeTab}`
                  );
                }
              }}
              options={teamSwitcherOptions}
              size="sm"
              rounded="full"
              iconVariant="chevrons"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setStudentModalMode("create");
              setStudentModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            Add Member
          </button>

          <button
            type="button"
            onClick={() => setCreateTodoOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
          >
            <ListTodo className="h-3.5 w-3.5 text-[#234B84]" aria-hidden="true" />
            New Task
          </button>

          <button
            type="button"
            onClick={handleExportTeamCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </section>

      {/* Responsive Fallback Tab Strip (hidden when desktop sidebar sublinks are visible) */}
      <div className="mt-6 flex flex-col gap-3 rounded-[24px] border border-white/80 bg-white/95 p-3 shadow-xl shadow-blue-950/10 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:group-data-[sidebar-open=true]/shell:hidden">
        <div
          role="tablist"
          aria-label={`${team.name} sections`}
          className="flex flex-wrap items-center gap-1.5"
        >
          {tabItems.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-slate-900 ${isActive
                  ? "bg-[#12161E] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                  }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-700"
                      }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${houseStyle.softPillClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${houseStyle.dotClass}`} />
            {houseStyle.label}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
            Target {savedExtra.targetAttendancePct}%+
          </span>
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="mt-6 space-y-6">
          {/* 4 KPI Summary Cards */}
          <section
            aria-label={`${team.name} key metrics`}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* Card 1: Team Attendance */}
            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Team Attendance
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${computedAttendancePct >= savedExtra.targetAttendancePct
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-800"
                      }`}
                  >
                    {computedAttendancePct >= savedExtra.targetAttendancePct
                      ? "On Target"
                      : "Needs Focus"}
                  </span>
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
                  {computedAttendancePct}%
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Target {savedExtra.targetAttendancePct}% · {watchlistCount}{" "}
                  watchlist student{watchlistCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="mt-4">
                <DotProgressMeter
                  pct={computedAttendancePct}
                  barClass={houseStyle.barClass}
                  dots={28}
                  ariaLabel={`${team.name} attendance ${computedAttendancePct}%`}
                  compact
                />
              </div>
            </article>

            {/* Card 2: Active Members */}
            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Active Members
                  </span>
                  <UsersRound
                    className="h-4 w-4 text-sky-600"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
                  {teamStudents.length}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {classDistributionLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => selectTab("members")}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] transition hover:text-sky-600"
              >
                Open Student Roster
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </article>

            {/* Card 3: Team Leaders */}
            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Team Leaders
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                    {teamLeaders.length}/3 Slots
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
                    {avgLeaderAvailability}%
                  </p>
                  <div className="flex -space-x-2">
                    {teamLeaders.map((ldr) => (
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
                  Average weekly leader availability
                </p>
              </div>
              <button
                type="button"
                onClick={openLeadersModal}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] transition hover:text-sky-600"
              >
                Manage 3 Leaders
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </article>

            {/* Card 4: Programmes & Tasks */}
            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Programmes &amp; Todos
                  </span>
                  <Mic2 className="h-4 w-4 text-amber-600" aria-hidden="true" />
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
                  {team.programmesHandled}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Cycle programmes · {openTodoCount} open task
                  {openTodoCount === 1 ? "" : "s"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => selectTab("todos")}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] transition hover:text-sky-600"
              >
                View Team Checklist
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </article>
          </section>

          {/* Row 2: Stepped Attendance Trajectory + Tuesday Session Logs */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <TeamAttendanceTrajectoryCard
                team={team}
                leadersCount={teamLeaders.length}
                activeStudentsCount={teamStudents.length}
                baseTeamPct={computedAttendancePct}
                targetPct={savedExtra.targetAttendancePct}
                sessions={sessions}
                selectedSessionId={selectedOverviewSessionId}
                onSelectSession={setSelectedOverviewSessionId}
              />
            </div>

            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-slate-900">
                      Recent Tuesday Attendance
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Per-session turnout strictly for {team.shortName} members
                    </p>
                  </div>
                  <Link
                    href="/admin/attendance"
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-[#234B84]"
                  >
                    Quick Review
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>

                <div className="mt-4 divide-y divide-slate-100">
                  {teamSessionLogs.map(
                    ({ session, present, late, excused, absent, total, pct }) => {
                      const isSessionSelected =
                        session.id === selectedOverviewSessionId;
                      return (
                        <button
                          key={session.id}
                          type="button"
                          onClick={() => setSelectedOverviewSessionId(session.id)}
                          className={`-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-2xl px-2.5 py-3 text-left transition ${isSessionSelected
                            ? "bg-sky-50/80 ring-1 ring-inset ring-sky-200/80"
                            : "hover:bg-slate-50/80"
                            }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${isSessionSelected
                                  ? "bg-[#2563EB] text-white"
                                  : "bg-slate-100 text-slate-700"
                                  }`}
                              >
                                #{session.sequenceNo}
                              </span>
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {session.dateShort}
                              </p>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {session.topic}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                                P: {present}
                              </span>
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800">
                                L: {late}
                              </span>
                              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[#234B84]">
                                E: {excused}
                              </span>
                              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">
                                A: {absent}
                              </span>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            <span className="text-base font-semibold tabular-nums text-slate-950">
                              {pct}%
                            </span>
                            <p className="text-[11px] tabular-nums text-slate-400">
                              of {total}
                            </p>
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </article>
          </section>

          {/* Row 3: 3 Leaders Showcase + Programmes & Top Contributors */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* 3 Leaders Showcase */}
            <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Assigned Team Leaders ({teamLeaders.length}/3)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Google-authenticated coordinators for {team.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openLeadersModal}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <UserPlus className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  Edit
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {teamLeaders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    No leaders assigned yet. Click Edit to appoint 3 leaders.
                  </div>
                ) : (
                  teamLeaders.map((ldr, idx) => (
                    <div
                      key={ldr.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          name={ldr.name}
                          src={ldr.avatarUrl}
                          size="md"
                          fallbackGradient={ldr.avatarGradient}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {ldr.name}
                            </span>
                            <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/80">
                              L{idx + 1}
                            </span>
                          </div>
                          <p className="flex items-center gap-1 truncate font-mono text-[11px] text-slate-500">
                            <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                            {ldr.email}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="inline-flex rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-800 ring-1 ring-slate-200">
                          {ldr.availabilityPct}%
                        </span>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {ldr.tasksCount} tasks
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </article>

            {/* Programmes & Top Stage Contributors */}
            <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Programmes &amp; Top Stage Contributors
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Upcoming team showcase sessions and most active speakers
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/admin/programmes"
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-[#234B84]"
                  >
                    Programmes
                  </Link>
                  <Link
                    href="/admin/posters"
                    className="inline-flex items-center gap-1 rounded-full bg-[#12161E] px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-800"
                  >
                    Poster Studio
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="mt-4 grid gap-5 md:grid-cols-2">
                {/* Team Programmes */}
                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Scheduled &amp; Shared Programmes
                  </h3>
                  {teamProgrammes.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                      No upcoming programmes linked yet.
                    </p>
                  ) : (
                    teamProgrammes.map((prog) => (
                      <div
                        key={prog.id}
                        className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                            <CalendarDays
                              className="h-3.5 w-3.5 text-sky-600"
                              aria-hidden="true"
                            />
                            #{prog.sequenceNo} · {prog.dateDisplay}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${prog.status === "done"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-sky-50 text-[#234B84]"
                              }`}
                          >
                            {prog.status}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs font-medium text-slate-800">
                          {prog.topic}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {prog.roles.length} stage role(s) · {prog.venue}
                        </p>
                        <Link
                          href={`/admin/programmes/${prog.id}`}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#234B84] transition hover:text-sky-600"
                        >
                          Open programme workspace
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </div>
                    ))
                  )}
                </div>

                {/* Top Student Contributors */}
                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Most Active Stage Speakers
                  </h3>
                  {topContributors.map((st, idx) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-semibold tabular-nums text-slate-700 ring-1 ring-slate-200">
                          {idx + 1}
                        </span>
                        <Avatar name={st.name} src={st.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/students/${st.id}`}
                            className="block truncate text-xs font-semibold text-slate-900 transition hover:text-[#234B84] hover:underline"
                          >
                            {st.name}
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            {st.admissionNo} · {st.className}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-800 ring-1 ring-slate-200">
                          {st.rolesCount} roles
                        </span>
                        <p className="mt-0.5 text-[10px] tabular-nums text-emerald-700">
                          {st.attendancePct}% att.
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </section>
        </div>
      )}

      {/* TAB 2: PROGRAMMES */}
      {activeTab === "programmes" && (
        <div className="mt-6 space-y-6">
          <section className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Programmes ({teamProgrammes.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tuesday programmes presented by {team.name} or featuring its
                  stage roles.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAddProgrammeOpen(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#12161E] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  Add Programme
                </button>
                <Link
                  href="/admin/programmes"
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-[#234B84]"
                >
                  All Programmes
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th scope="col" className="w-28 px-4 py-3">
                      Slot
                    </th>
                    <th scope="col" className="min-w-56 px-4 py-3">
                      Programme
                    </th>
                    <th scope="col" className="min-w-36 px-4 py-3">
                      Date
                    </th>
                    <th scope="col" className="min-w-36 px-4 py-3">
                      Contribution
                    </th>
                    <th scope="col" className="min-w-64 px-4 py-3">
                      Persons &amp; Roles
                    </th>
                    <th scope="col" className="min-w-24 px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="w-20 px-4 py-3 text-right">
                      Open
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                  {isWorkspaceLoading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <tr key={`prog-skel-${idx}`} className="animate-pulse">
                        <td className="px-4 py-3"><div className="h-3.5 w-10 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="h-3.5 w-44 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="h-3.5 w-24 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="h-5 w-20 rounded-full bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="h-3.5 w-36 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="h-5 w-16 rounded-full bg-slate-200" /></td>
                        <td className="px-4 py-3 text-right"><div className="ml-auto h-6 w-12 rounded bg-slate-200" /></td>
                      </tr>
                    ))
                  ) : teamProgrammes.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-10 text-center text-xs text-slate-500"
                      >
                        No programmes linked to {team.name} yet.
                      </td>
                    </tr>
                  ) : (
                    teamProgrammes.map((prog) => {
                      const isPresenting = prog.teamId === team.id;
                      const teamRoles = prog.roles.filter(
                        (r) => r.teamId === team.id
                      );
                      return (
                        <tr
                          key={prog.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="border-r border-slate-100 px-4 py-3 font-mono text-xs font-semibold text-slate-600">
                            #{prog.sequenceNo}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3">
                            <Link
                              href={`/admin/programmes/${prog.id}`}
                              className="font-semibold text-slate-900 transition hover:text-[#234B84] hover:underline"
                            >
                              {prog.title}
                            </Link>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {prog.topic}
                            </p>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 text-xs text-slate-600">
                            {prog.dateDisplay}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                isPresenting
                                  ? houseStyle.softPillClass
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isPresenting
                                    ? houseStyle.dotClass
                                    : "bg-slate-400"
                                }`}
                                aria-hidden="true"
                              />
                              {isPresenting ? "Presenting" : "Shared role"}
                            </span>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3">
                            {teamRoles.length === 0 ? (
                              <span className="text-xs text-slate-400">
                                No roles assigned
                              </span>
                            ) : (
                              <ul className="space-y-1">
                                {teamRoles.map((role) => (
                                  <li
                                    key={role.id}
                                    className="flex items-center gap-1.5 text-xs"
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${houseStyle.dotClass}`}
                                      aria-hidden="true"
                                    />
                                    <span className="font-medium text-slate-800">
                                      {role.studentName.replace(/ \(.*\)$/, "")}
                                    </span>
                                    <span
                                      className="text-slate-300"
                                      aria-hidden="true"
                                    >
                                      ·
                                    </span>
                                    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                      {role.role}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                prog.status === "done"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-sky-50 text-[#234B84]"
                              }`}
                            >
                              {prog.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link
                              href={`/admin/programmes/${prog.id}`}
                              aria-label={`Open ${prog.title}`}
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 transition hover:bg-sky-50 hover:text-[#234B84]"
                            >
                              <ArrowRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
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
      )}

      {/* TAB 3: ATTENDANCE */}
      {activeTab === "attendance" && (
        <div className="mt-6 space-y-6">
          <section className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Attendance ({teamSessionLogs.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tuesday attendance list showing {team.name} turnout for each
                  recorded session.
                </p>
              </div>
              <Link
                href="/admin/attendance"
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-[#234B84]"
              >
                Quick Review
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th scope="col" className="min-w-40 px-4 py-3">
                      Session
                    </th>
                    <th scope="col" className="min-w-56 px-4 py-3">
                      Programme
                    </th>
                    <th scope="col" className="w-20 px-4 py-3 text-center">
                      Present
                    </th>
                    <th scope="col" className="w-20 px-4 py-3 text-center">
                      Late
                    </th>
                    <th scope="col" className="w-20 px-4 py-3 text-center">
                      Excused
                    </th>
                    <th scope="col" className="w-20 px-4 py-3 text-center">
                      Absent
                    </th>
                    <th scope="col" className="min-w-24 px-4 py-3">
                      Rate
                    </th>
                    <th scope="col" className="w-20 px-4 py-3 text-right">
                      Open
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                  {isWorkspaceLoading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <tr key={`att-skel-${idx}`} className="animate-pulse">
                        <td className="px-4 py-3"><div className="h-3.5 w-24 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="h-3.5 w-44 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="mx-auto h-3.5 w-8 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="mx-auto h-3.5 w-8 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="mx-auto h-3.5 w-8 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="mx-auto h-3.5 w-8 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3"><div className="h-3.5 w-14 rounded bg-slate-200" /></td>
                        <td className="px-4 py-3 text-right"><div className="ml-auto h-6 w-12 rounded bg-slate-200" /></td>
                      </tr>
                    ))
                  ) : teamSessionLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-6 py-10 text-center text-xs text-slate-500"
                      >
                        No attendance sessions recorded for {team.name} yet.
                      </td>
                    </tr>
                  ) : (
                    teamSessionLogs.map(
                      ({
                        session,
                        present,
                        late,
                        excused,
                        absent,
                        total,
                        pct,
                      }) => (
                        <tr
                          key={session.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="border-r border-slate-100 px-4 py-3">
                            <span className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-600">
                              <span
                                className={`h-2 w-2 rounded-full ${houseStyle.dotClass}`}
                                aria-hidden="true"
                              />
                              #{session.sequenceNo}
                            </span>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {session.dateDisplay}
                            </p>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3">
                            <Link
                              href={`/admin/programmes/${session.id}`}
                              className="font-semibold text-slate-900 transition hover:text-[#234B84] hover:underline"
                            >
                              {session.title}
                            </Link>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {session.topic}
                            </p>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 text-center font-semibold tabular-nums text-emerald-700">
                            {present}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 text-center font-semibold tabular-nums text-amber-700">
                            {late}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 text-center font-semibold tabular-nums text-sky-700">
                            {excused}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 text-center font-semibold tabular-nums text-rose-700">
                            {absent}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                pct >= 80
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {pct}%
                              <span className="font-normal text-slate-400">
                                ({present + late}/{total})
                              </span>
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link
                              href={`/admin/programmes/${session.id}/attendance`}
                              aria-label={`Open attendance for ${session.title}`}
                              className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 transition hover:bg-sky-50 hover:text-[#234B84]"
                            >
                              <ArrowRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          </td>
                        </tr>
                      )
                    )
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: MEMBERS */}
      {activeTab === "members" && (
        <div className="mt-6 space-y-6">
          {/* 3 Team Leaders Management Card */}
          <section className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Team Leaders ({teamLeaders.length}/3)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Each team appoints up to 3 verified Google student leaders for
                  attendance &amp; task coordination.
                </p>
              </div>
              <button
                type="button"
                onClick={openLeadersModal}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <UserPlus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                Manage 3 Leaders
              </button>
            </div>

            {teamLeaders.length < 3 && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs font-medium text-amber-800">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                Requires {3 - teamLeaders.length} more leader slot(s) to reach
                full 3/3 coordinator coverage.
              </div>
            )}

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {teamLeaders.map((ldr, idx) => (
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
                          Leader #{idx + 1}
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
                      barClass={houseStyle.barClass}
                      dots={20}
                      ariaLabel={`${ldr.name} availability ${ldr.availabilityPct}%`}
                      compact
                    />
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Team Student Roster Spreadsheet Card */}
          <section className="overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
            {/* Toolbar */}
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  {team.name} Student Roster ({filteredRosterStudents.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Search, filter by class, track attendance health, or assign
                  students into {team.shortName}.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[200px] flex-1 sm:flex-initial">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search name or KS-..."
                    aria-label="Search team members"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="w-36">
                  <CustomSelect
                    ariaLabel="Filter team members by class"
                    value={memberClassFilter}
                    onChange={setMemberClassFilter}
                    options={[
                      { value: "all", label: "All Classes" },
                      ...STUDENT_CLASSES.map((c) => ({ value: c, label: c })),
                    ]}
                    size="sm"
                  />
                </div>

                <div className="w-40">
                  <CustomSelect
                    ariaLabel="Filter team members by attendance"
                    value={memberHealthFilter}
                    onChange={(v) =>
                      setMemberHealthFilter(
                        v as "all" | "healthy" | "watchlist"
                      )
                    }
                    options={[
                      { value: "all", label: "All Attendance" },
                      { value: "healthy", label: "Healthy (85%+)" },
                      { value: "watchlist", label: "Watchlist (<75%)" },
                    ]}
                    size="sm"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStudentModalMode("assign");
                    setAssignSearch("");
                    setStudentModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  Assign / Add Student
                </button>
              </div>
            </div>

            {/* Bulk Selection Strip */}
            {selectedStudentIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 bg-sky-50/80 px-5 py-2.5 sm:px-7">
                <span className="text-xs font-semibold text-[#234B84]">
                  {selectedStudentIds.length} student(s) selected
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-40">
                    <CustomSelect
                      ariaLabel="Select destination team"
                      value={bulkMoveTarget}
                      onChange={setBulkMoveTarget}
                      options={otherTeamOptions}
                      size="sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleBulkMoveStudents}
                    className="rounded-full bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                  >
                    Move Team
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStudentIds([])}
                    className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {/* Roster Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th scope="col" className="w-12 py-3 pl-5 pr-2 sm:pl-7">
                      <RoundCheckbox
                        checked={
                          filteredRosterStudents.length > 0 &&
                          filteredRosterStudents.every((s) =>
                            selectedStudentIds.includes(s.id)
                          )
                        }
                        onChange={handleToggleSelectAllRoster}
                        ariaLabel="Select all visible team students"
                      />
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Student
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Admission No
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Class
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Attendance Progress
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Stage Roles
                    </th>
                    <th scope="col" className="py-3 pl-3 pr-5 text-right sm:pr-7">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredRosterStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-10 text-center text-xs text-slate-500"
                      >
                        No students matched the current filters in {team.name}.
                      </td>
                    </tr>
                  ) : (
                    filteredRosterStudents.map((st) => {
                      const isChecked = selectedStudentIds.includes(st.id);
                      const isWatchlist = st.attendancePct < 75;
                      return (
                        <tr
                          key={st.id}
                          className={`transition hover:bg-slate-50/80 ${isChecked ? "bg-sky-50/40" : ""
                            }`}
                        >
                          <td className="py-3.5 pl-5 pr-2 sm:pl-7">
                            <RoundCheckbox
                              checked={isChecked}
                              onChange={() =>
                                setSelectedStudentIds((prev) =>
                                  prev.includes(st.id)
                                    ? prev.filter((id) => id !== st.id)
                                    : [...prev, st.id]
                                )
                              }
                              ariaLabel={`Select ${st.name}`}
                            />
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="flex items-center gap-3">
                              <Avatar
                                name={st.name}
                                src={st.avatarUrl}
                                size="sm"
                                fallbackGradient={houseStyle.avatarGradient}
                              />
                              <div>
                                <Link
                                  href={`/admin/students/${st.id}`}
                                  className="text-sm font-semibold text-slate-900 transition hover:text-[#234B84] hover:underline"
                                >
                                  {st.name}
                                </Link>
                                {isWatchlist && (
                                  <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                                    <AlertTriangle
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    Below 75% Watchlist
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3.5 font-mono text-xs font-medium text-slate-600">
                            {st.admissionNo}
                          </td>
                          <td className="px-3 py-3.5">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                              {st.className}
                            </span>
                          </td>
                          <td className="w-56 px-3 py-3.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold tabular-nums text-slate-900">
                                {st.attendancePct}%
                              </span>
                              <span className="text-[11px] tabular-nums text-slate-400">
                                {st.daysPresent}/{st.totalDays} Tue
                              </span>
                            </div>
                            <div className="mt-1.5">
                              <DotProgressMeter
                                pct={st.attendancePct}
                                barClass={
                                  isWatchlist
                                    ? "bg-rose-500"
                                    : houseStyle.barClass
                                }
                                dots={16}
                                ariaLabel={`${st.name} attendance ${st.attendancePct}%`}
                                compact
                              />
                            </div>
                          </td>
                          <td className="px-3 py-3.5">
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-800">
                              {st.rolesCount} roles
                            </span>
                          </td>
                          <td className="py-3.5 pl-3 pr-5 text-right sm:pr-7">
                            <button
                              type="button"
                              onClick={() => handleIncrementRole(st.id)}
                              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#234B84]"
                            >
                              + Log Role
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
      )}

      {/* TAB 3: TODOS */}
      {activeTab === "todos" && (
        <div className="mt-6 space-y-5">
          {/* Todo Controls Bar */}
          <div className="flex flex-col gap-3 rounded-[24px] border border-white/80 bg-white p-4 shadow-xl shadow-blue-950/10 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Filter team tasks by status"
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

              <div className="w-44">
                <CustomSelect
                  ariaLabel="Filter team tasks by category"
                  value={todoCategoryFilter}
                  onChange={(v) =>
                    setTodoCategoryFilter(v as "all" | TodoCategory)
                  }
                  options={[
                    { value: "all", label: "All Categories" },
                    ...Object.entries(TODO_CATEGORY_META).map(([key, meta]) => ({
                      value: key,
                      label: meta.label,
                      dotClass: meta.dotClass,
                    })),
                  ]}
                  size="sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                aria-pressed={includeGeneralTodos}
                onClick={() => setIncludeGeneralTodos((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${includeGeneralTodos
                  ? "border-sky-300 bg-sky-50 text-[#234B84]"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {includeGeneralTodos
                  ? "Including General Tasks"
                  : "Include General Samajam"}
              </button>

              <button
                type="button"
                onClick={() => setCreateTodoOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                New Team Task
              </button>
            </div>
          </div>

          {/* Checklist Cards Grid */}
          {filteredTodos.length === 0 ? (
            <div className="rounded-[24px] border border-white/80 bg-white p-10 text-center shadow-xl shadow-blue-950/10">
              <CheckCircle2
                className="mx-auto h-9 w-9 text-emerald-500"
                aria-hidden="true"
              />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No tasks match this filter for {team.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Create a new checklist card or include general Samajam tasks.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredTodos.map((task) => (
                <TodoChecklistCard
                  key={task.id}
                  task={task}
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

      {/* TAB 4: SETTINGS */}
      {activeTab === "settings" && (
        <div className="mt-6 overflow-hidden rounded-[24px] border border-white/80 bg-white pb-6 shadow-xl shadow-blue-950/10">
          {/* Team-Themed Cover Header */}
          <div className="p-4 pb-0 sm:p-5 sm:pb-0">
            <div
              className={`h-28 w-full rounded-[20px] bg-gradient-to-r ${HOUSE_STYLE_MAP[draftColor].bannerGradient} sm:h-32`}
            />
          </div>

          <div className="px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <div className="flex -mt-9 rounded-2xl bg-white p-1 shadow-lg ring-1 ring-slate-200/80 sm:-mt-10">
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br ${HOUSE_STYLE_MAP[draftColor].avatarGradient} text-lg font-semibold text-white sm:h-18 sm:w-18`}
                  >
                    {draftShortName.slice(0, 2).toUpperCase()}
                  </div>
                </div>
                <div className="pb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg font-semibold text-slate-900 sm:text-xl">
                      {draftName || team.name}
                    </span>
                    <BadgeCheck
                      className="h-5 w-5 fill-[#2563EB] text-white"
                      aria-label="Verified Samajam Unit"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Rotation Slot #{draftRotationOrder} · {teamStudents.length}{" "}
                    active students · {teamLeaders.length}/3 leaders
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelSettings}
                  disabled={!hasSettingsChanges}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  {hasSettingsChanges ? "Save changes *" : "Save changes"}
                </button>
              </div>
            </div>

            {/* Divided Settings Form Rows */}
            <div className="mt-6 divide-y divide-slate-100 border-t border-slate-100">
              {/* Row 1: Team Identity */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Team identity &amp; motto
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Shown on rotation cards, attendance filters, and Samajam
                    posters.
                  </p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="team-set-name"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        Team Name
                      </label>
                      <input
                        id="team-set-name"
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="team-set-short"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        Short Badge Name
                      </label>
                      <input
                        id="team-set-short"
                        type="text"
                        value={draftShortName}
                        onChange={(e) => setDraftShortName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="team-set-motto"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Team Motto / Focus Area
                    </label>
                    <textarea
                      id="team-set-motto"
                      rows={2}
                      value={draftMotto}
                      onChange={(e) => setDraftMotto(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: House Color & Rotation Slot */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    House color &amp; cycle slot
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Controls the team dot indicator, chart stroke, and Tuesday
                    team rotation priority.
                  </p>
                </div>
                <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                  <div>
                    <span className="mb-2 block text-xs font-medium text-slate-600">
                      House Theme Swatch
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {(
                        ["emerald", "sky", "amber", "rose"] as const
                      ).map((colorKey) => {
                        const style = HOUSE_STYLE_MAP[colorKey];
                        const selected = draftColor === colorKey;
                        return (
                          <button
                            key={colorKey}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setDraftColor(colorKey)}
                            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${selected
                              ? "bg-[#12161E] text-white shadow-sm"
                              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                          >
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${style.dotClass}`}
                            />
                            {style.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="w-60">
                    <label
                      htmlFor="team-set-rotation"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Tuesday Cycle Rotation Order
                    </label>
                    <CustomSelect
                      id="team-set-rotation"
                      ariaLabel="Tuesday cycle rotation order"
                      value={draftRotationOrder}
                      onChange={setDraftRotationOrder}
                      options={[
                        { value: "1", label: "Rotation #1 (First Team Slot)" },
                        { value: "2", label: "Rotation #2 (Second Team Slot)" },
                        { value: "3", label: "Rotation #3 (Third Team Slot)" },
                        { value: "4", label: "Rotation #4 (Fourth Team Slot)" },
                      ]}
                      size="md"
                    />
                  </div>
                </div>
              </div>

              {/* Row 3: 3 Verified Google Leader Emails */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Leader Portal Google emails
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Only these verified leader addresses can submit Tuesday
                    attendance and manage team roles.
                  </p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  {teamLeaders.map((ldr, idx) => (
                    <div key={ldr.id}>
                      <label
                        htmlFor={`leader-email-${ldr.id}`}
                        className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600"
                      >
                        <span>
                          Leader #{idx + 1} · {ldr.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          Google Auth
                        </span>
                      </label>
                      <input
                        id={`leader-email-${ldr.id}`}
                        type="email"
                        value={leaderEmailDrafts[ldr.id] ?? ldr.email}
                        onChange={(e) =>
                          setLeaderEmailDrafts((prev) => ({
                            ...prev,
                            [ldr.id]: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Row 4: Attendance Threshold & Automation */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Attendance &amp; programme preferences
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Configure minimum healthy attendance target, venue default,
                    and poster automation.
                  </p>
                </div>
                <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="team-set-target"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        Target Attendance (%)
                      </label>
                      <input
                        id="team-set-target"
                        type="number"
                        min={60}
                        max={100}
                        value={draftExtra.targetAttendancePct}
                        onChange={(e) =>
                          setDraftExtra((prev) => ({
                            ...prev,
                            targetAttendancePct: Math.max(
                              60,
                              Math.min(100, Number(e.target.value) || 85)
                            ),
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="team-set-venue"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        Default Samajam Venue
                      </label>
                      <CustomSelect
                        id="team-set-venue"
                        ariaLabel="Default Samajam venue"
                        value={draftExtra.defaultVenue}
                        onChange={(val) =>
                          setDraftExtra((prev) => ({
                            ...prev,
                            defaultVenue: val,
                          }))
                        }
                        options={[
                          {
                            value: "Main Samajam Hall",
                            label: "Main Samajam Hall",
                          },
                          {
                            value: "Auditorium Block B",
                            label: "Auditorium Block B",
                          },
                          {
                            value: "Open Courtyard Stage",
                            label: "Open Courtyard Stage",
                          },
                        ]}
                        size="md"
                      />
                    </div>
                  </div>

                  {/* Toggle Rows */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Weekly attendance watchlist alerts
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Flag students dropping below 75% after each Tuesday
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draftExtra.watchlistAlerts}
                        aria-label="Toggle weekly attendance watchlist alerts"
                        onClick={() =>
                          setDraftExtra((prev) => ({
                            ...prev,
                            watchlistAlerts: !prev.watchlistAlerts,
                          }))
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${draftExtra.watchlistAlerts
                          ? "bg-[#12161E]"
                          : "bg-slate-300"
                          }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${draftExtra.watchlistAlerts
                            ? "translate-x-6"
                            : "translate-x-1"
                            }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Auto-apply house theme in Poster Studio
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Pre-select {houseStyle.label} backdrop for {team.shortName}{" "}
                          programmes
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draftExtra.autoPosterTheme}
                        aria-label="Toggle auto-apply house theme in Poster Studio"
                        onClick={() =>
                          setDraftExtra((prev) => ({
                            ...prev,
                            autoPosterTheme: !prev.autoPosterTheme,
                          }))
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${draftExtra.autoPosterTheme
                          ? "bg-[#12161E]"
                          : "bg-slate-300"
                          }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${draftExtra.autoPosterTheme
                            ? "translate-x-6"
                            : "translate-x-1"
                            }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 5: Export Archive */}
              <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Team roster &amp; telemetry export
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Download the current student &amp; attendance ledger for{" "}
                    {team.name}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportTeamCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download {team.shortName} CSV
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: MANAGE 3 TEAM LEADERS */}
      <AdminModal
        open={leadersModalOpen}
        onClose={() => setLeadersModalOpen(false)}
        title={`Manage ${team.name} Leaders`}
        subtitle="Select up to 3 verified Google student leaders or add a new leader below."
        size="lg"
      >
        <div className="space-y-4">
          <form
            onSubmit={handleAddInlineLeader}
            className="grid gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-[1fr_1fr_auto]"
          >
            <input
              type="text"
              value={newLeaderName}
              onChange={(e) => setNewLeaderName(e.target.value)}
              placeholder="New leader full name"
              aria-label="New leader full name"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
            <input
              type="email"
              value={newLeaderEmail}
              onChange={(e) => setNewLeaderEmail(e.target.value)}
              placeholder="leader.name@samajam.org"
              aria-label="New leader Google email"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Add Leader
            </button>
          </form>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {leaders.map((ldr) => {
              const checked = draftLeaderIds.includes(ldr.id);
              return (
                <div
                  key={ldr.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition ${checked
                    ? "border-sky-300 bg-sky-50/60"
                    : "border-slate-200 bg-white"
                    }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <RoundCheckbox
                      checked={checked}
                      onChange={() => toggleDraftLeader(ldr.id)}
                      ariaLabel={`Assign ${ldr.name}`}
                    />
                    <Avatar
                      name={ldr.name}
                      src={ldr.avatarUrl}
                      size="sm"
                      fallbackGradient={ldr.avatarGradient}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {ldr.name}
                      </p>
                      <p className="truncate font-mono text-[11px] text-slate-500">
                        {ldr.email}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
                    {ldr.availabilityPct}% avail.
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs font-medium text-slate-500">
              Selected: {draftLeaderIds.length}/3 leader slots
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLeadersModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveLeaders}
                className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Save 3 Leaders
              </button>
            </div>
          </div>
        </div>
      </AdminModal>

      {/* MODAL 2: ASSIGN OR ADD STUDENT INTO TEAM */}
      <AdminModal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        title={`Add Member to ${team.name}`}
        subtitle="Transfer a student from another house or enroll a new member directly."
        size="lg"
      >
        <div className="space-y-4">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setStudentModalMode("assign")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${studentModalMode === "assign"
                ? "bg-white text-slate-950 shadow-2xs"
                : "text-slate-600"
                }`}
            >
              Transfer Existing Student
            </button>
            <button
              type="button"
              onClick={() => setStudentModalMode("create")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${studentModalMode === "create"
                ? "bg-white text-slate-950 shadow-2xs"
                : "text-slate-600"
                }`}
            >
              Enroll New Student
            </button>
          </div>

          {studentModalMode === "assign" ? (
            <div className="space-y-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={assignSearch}
                  onChange={(e) => setAssignSearch(e.target.value)}
                  placeholder="Search student name or admission number..."
                  aria-label="Search students to assign"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200/80">
                {assignableStudents.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500">
                    All matching students are already in {team.name}.
                  </p>
                ) : (
                  assignableStudents.map((st) => {
                    const currentTeam = allTeams.find(
                      (t) => t.id === st.teamId
                    );
                    return (
                      <div
                        key={st.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={st.name} src={st.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {st.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {st.admissionNo} · {st.className} ·{" "}
                              {currentTeam?.shortName ?? st.teamId}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAssignExistingStudent(st.id)}
                          className="shrink-0 rounded-full bg-[#12161E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                        >
                          Add to {team.shortName}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreateStudentInTeam} className="space-y-3">
              <div>
                <label
                  htmlFor="new-st-name"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Student Full Name
                </label>
                <input
                  id="new-st-name"
                  type="text"
                  required
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="e.g., Hiba Mariyam"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-st-adno"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Admission Number
                  </label>
                  <input
                    id="new-st-adno"
                    type="text"
                    value={newStudentAdno}
                    onChange={(e) => setNewStudentAdno(e.target.value)}
                    placeholder={`KS-${120 + students.length + 1}`}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-st-class"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Class
                  </label>
                  <CustomSelect
                    id="new-st-class"
                    ariaLabel="New student class"
                    value={newStudentClass}
                    onChange={setNewStudentClass}
                    options={STUDENT_CLASSES.map((c) => ({
                      value: c,
                      label: c,
                    }))}
                    size="md"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Enroll in {team.shortName}
                </button>
              </div>
            </form>
          )}
        </div>
      </AdminModal>

      {/* MODAL 3: CREATE TEAM TODO */}
      <AdminModal
        open={createTodoOpen}
        onClose={() => setCreateTodoOpen(false)}
        title={`New ${team.name} Task`}
        subtitle="Creates a checklist card scoped directly to this team."
        size="lg"
      >
        <form onSubmit={handleCreateTeamTodo} className="space-y-3.5">
          <div>
            <label
              htmlFor="new-todo-title"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Task Title
            </label>
            <input
              id="new-todo-title"
              type="text"
              required
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
              placeholder={`e.g., ${team.shortName} Stage Cue Rehearsal`}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-todo-desc"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Description
            </label>
            <textarea
              id="new-todo-desc"
              rows={2}
              value={newTodoDesc}
              onChange={(e) => setNewTodoDesc(e.target.value)}
              placeholder="Short summary for team leaders..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-todo-cat"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Category
              </label>
              <CustomSelect
                id="new-todo-cat"
                ariaLabel="Team task category"
                value={newTodoCategory}
                onChange={(v) => setNewTodoCategory(v as TodoCategory)}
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
                htmlFor="new-todo-prio"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Priority
              </label>
              <CustomSelect
                id="new-todo-prio"
                ariaLabel="Team task priority"
                value={newTodoPriority}
                onChange={(v) => setNewTodoPriority(v as TodoPriority)}
                options={[
                  { value: "high", label: "High Priority" },
                  { value: "medium", label: "Medium Priority" },
                  { value: "low", label: "Low Priority" },
                ]}
                size="md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-todo-due"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Due Date
              </label>
              <CustomDatePicker
                id="new-todo-due"
                ariaLabel="Team task due date"
                value={newTodoDueDate}
                onChange={setNewTodoDueDate}
                highlightTuesdays
                size="md"
              />
            </div>

            <div>
              <label
                htmlFor="new-todo-lead"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Lead Coordinator
              </label>
              <CustomSelect
                id="new-todo-lead"
                ariaLabel="Lead coordinator"
                value={newTodoLeadId}
                onChange={setNewTodoLeadId}
                options={
                  teamLeaders.length > 0
                    ? teamLeaders.map((l) => ({ value: l.id, label: l.name }))
                    : [{ value: "admin", label: "Main Admin" }]
                }
                size="md"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-todo-subs"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Checklist Subtasks (one per line)
            </label>
            <textarea
              id="new-todo-subs"
              rows={3}
              value={newTodoSubtasksText}
              onChange={(e) => setNewTodoSubtasksText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateTodoOpen(false)}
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

      {/* MODAL 4: TASK DETAIL / SUBTASK EDITOR */}
      <AdminModal
        open={Boolean(detailTask)}
        onClose={() => setDetailTaskId(null)}
        title={detailTask?.title ?? "Task Details"}
        subtitle={
          detailTask
            ? `${detailTask.dueLabel} · ${detailTask.subtasks.filter((s) => s.done).length
            }/${detailTask.subtasks.length} completed`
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
                    <span
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition ${sub.done
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-300 bg-white text-transparent"
                        }`}
                    >
                      <Check
                        className="h-2.5 w-2.5 stroke-[3]"
                        aria-hidden="true"
                      />
                    </span>
                    <span
                      className={`truncate text-xs font-medium ${sub.done
                        ? "text-slate-400 line-through"
                        : "text-slate-800"
                        }`}
                    >
                      {sub.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSubtask(detailTask.id, sub.id)}
                    aria-label={`Delete subtask ${sub.title}`}
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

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
          </div>
        )}
      </AdminModal>

      {/* Add Programme Modal */}
      <AdminModal
        open={addProgrammeOpen}
        onClose={() => setAddProgrammeOpen(false)}
        title={`Add Programme · ${team.name}`}
        subtitle="Create a Tuesday Samajam programme slot assigned to this team."
      >
        <form onSubmit={handleCreateProgramme} className="space-y-4">
          <div>
            <label
              htmlFor="td-prog-title"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Programme Title
            </label>
            <input
              id="td-prog-title"
              type="text"
              required
              value={newProgTitle}
              onChange={(e) => setNewProgTitle(e.target.value)}
              placeholder={`e.g. ${team.name} Malayalam Elocution`}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="td-prog-topic"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Topic / Focus
            </label>
            <input
              id="td-prog-topic"
              type="text"
              value={newProgTopic}
              onChange={(e) => setNewProgTopic(e.target.value)}
              placeholder="e.g. Environmental awareness & poetry"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tuesday Date
              </label>
              <CustomDatePicker
                ariaLabel="Programme date"
                value={newProgDate}
                onChange={setNewProgDate}
              />
            </div>
            <div>
              <label
                htmlFor="td-prog-venue"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Venue
              </label>
              <input
                id="td-prog-venue"
                type="text"
                value={newProgVenue}
                onChange={(e) => setNewProgVenue(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddProgrammeOpen(false)}
              disabled={createProgrammeMutation.isPending}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createProgrammeMutation.isPending}
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {createProgrammeMutation.isPending
                ? "Adding..."
                : "Add Programme"}
            </button>
          </div>
        </form>
      </AdminModal>
    </AdminShell>
  );
}
