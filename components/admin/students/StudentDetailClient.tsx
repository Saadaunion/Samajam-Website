"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardEdit,
  Download,
  GraduationCap,
  Plus,
  Radio,
  Search,
  Users,
} from "lucide-react";
import { TeamPortalShell } from "@/components/team/TeamPortalShell";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { StudentAvatarPicker } from "@/components/admin/shared/StudentAvatarPicker";
import type { AttendanceStatus } from "@/lib/attendance-mock-data";
import {
  useAttendanceQuery,
  useUpdateAttendanceMutation,
} from "@/lib/hooks/useAttendance";
import {
  useAssignProgrammeRoleMutation,
  useProgrammesQuery,
} from "@/lib/hooks/useProgrammes";
import {
  useStudentsQuery,
  useUpdateStudentMutation,
} from "@/lib/hooks/useStudents";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import {
  STUDENT_SKILL_OPTIONS,
  getInitialStudentInterests,
  type StudentAttendanceEntry,
  type StudentRoleParticipation,
  type StudentRoleType,
} from "@/lib/student-profile-data";
import {
  INITIAL_STUDENTS,
  STUDENT_CLASSES,
  type StudentRecord,
} from "@/lib/students-mock-data";
import {
  INITIAL_LEADERS,
  INITIAL_MANAGED_TEAMS,
  getTeamColorHex,
  getTeamDotClass,
  type TeamBadgeColor,
} from "@/lib/teams-mock-data";

type StudentDetailTab = "overview" | "attendance" | "roles" | "profile";

const HOUSE_THEME: Record<
  TeamBadgeColor,
  {
    bannerGradient: string;
    dotClass: string;
    barClass: string;
    softPillClass: string;
    avatarGradient: string;
  }
> = {
  emerald: {
    bannerGradient: "from-[#065F46] via-[#10B981] to-[#A7F3D0]",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
    softPillClass:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
    avatarGradient: "from-emerald-500 to-teal-600",
  },
  sky: {
    bannerGradient: "from-[#1E3A8A] via-[#0EA5E9] to-[#BAE6FD]",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-500",
    softPillClass:
      "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80",
    avatarGradient: "from-sky-500 to-blue-600",
  },
  amber: {
    bannerGradient: "from-[#92400E] via-[#F59E0B] to-[#FDE68A]",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
    softPillClass:
      "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
    avatarGradient: "from-amber-500 to-orange-500",
  },
  rose: {
    bannerGradient: "from-[#881337] via-[#F43F5E] to-[#FECDD3]",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-500",
    softPillClass:
      "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80",
    avatarGradient: "from-rose-500 to-pink-600",
  },
};

const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  {
    label: string;
    shortCode: "P" | "L" | "E" | "A";
    pillClass: string;
    dotClass: string;
    activeClass: string;
  }
> = {
  present: {
    label: "Present",
    shortCode: "P",
    pillClass:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
    dotClass: "bg-emerald-500",
    activeClass: "bg-emerald-600 text-white shadow-2xs",
  },
  late: {
    label: "Late",
    shortCode: "L",
    pillClass:
      "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
    dotClass: "bg-amber-500",
    activeClass: "bg-amber-500 text-white shadow-2xs",
  },
  excused: {
    label: "Excused",
    shortCode: "E",
    pillClass: "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80",
    dotClass: "bg-sky-500",
    activeClass: "bg-sky-600 text-white shadow-2xs",
  },
  absent: {
    label: "Absent",
    shortCode: "A",
    pillClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80",
    dotClass: "bg-rose-500",
    activeClass: "bg-rose-600 text-white shadow-2xs",
  },
};

const ROLE_TYPES: StudentRoleType[] = [
  "Speaker",
  "Anchor",
  "Chair",
  "Inaugurator",
  "Vote of Thanks",
];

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

function formatTuesdayIso(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const mon = SHORT_MONTHS[Number(m[2]) - 1] ?? "Dec";
  return `Tue, ${Number(m[3])} ${mon} ${m[1]}`;
}

function isStudentPresentOrLate(status: AttendanceStatus): boolean {
  return status === "present" || status === "late";
}

function DotMeter({
  pct,
  barClass,
  dots = 28,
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
      className="flex w-full items-center gap-[3px]"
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

const TARGET_RATE = 85;
const MIN_Y = 50;
const MAX_Y = 100;
const SVG_W = 600;
const SVG_H = 148;
const PAD_TOP = 10;
const PAD_BOTTOM = 10;

function clampTrajectoryPct(p: number): number {
  return Math.max(MIN_Y, Math.min(MAX_Y, p));
}

function stepYCoord(p: number): number {
  const ratio = (MAX_Y - clampTrajectoryPct(p)) / (MAX_Y - MIN_Y);
  return PAD_TOP + ratio * (SVG_H - PAD_TOP - PAD_BOTTOM);
}

function stepYPercent(p: number): number {
  return (stepYCoord(p) / SVG_H) * 100;
}

interface StudentTrendStep {
  index: number;
  pct: number;
  sessionId: string;
  dateShort: string;
  sequenceNo: number;
  status: AttendanceStatus;
  label: string;
}

function StudentAttendanceTrajectoryCard({
  student,
  teamName,
  ledger,
  cumulativePct,
  selectedSessionId,
  onSelectSession,
}: {
  student: StudentRecord;
  teamName: string;
  ledger: StudentAttendanceEntry[];
  cumulativePct: number;
  selectedSessionId: string;
  onSelectSession: (sessionId: string) => void;
}) {
  const [range, setRange] = useState<"4w" | "8w">("4w");
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);
  const chartAreaRef = useRef<HTMLDivElement>(null);

  const chronologicalPoints = useMemo(() => {
    const asc = [...ledger].sort((a, b) => a.sequenceNo - b.sequenceNo);
    return asc.reduce<(StudentAttendanceEntry & { runningPct: number })[]>(
      (acc, entry, idx) => {
        const prevAttended =
          idx === 0
            ? 0
            : acc.filter((prev) => isStudentPresentOrLate(prev.status)).length;
        const attendedCount =
          prevAttended + (isStudentPresentOrLate(entry.status) ? 1 : 0);
        const runningPct = Number(
          ((attendedCount / (idx + 1)) * 100).toFixed(1)
        );
        acc.push({ ...entry, runningPct });
        return acc;
      },
      []
    );
  }, [ledger]);

  const windowCount = range === "4w" ? 4 : 8;
  const visibleSessions = useMemo(
    () => chronologicalPoints.slice(-windowCount),
    [chronologicalPoints, windowCount]
  );

  const latestSessionId =
    visibleSessions[visibleSessions.length - 1]?.sessionId ?? "";

  const { steps, markerBucketIdx, xLabels } = useMemo(() => {
    const out: StudentTrendStep[] = [];
    const bucketsPerSession = range === "4w" ? 8 : 4;
    const microOffsets =
      bucketsPerSession === 8
        ? [0, 0.4, 0, -0.4, 0]
        : [0, -0.35, 0.35, 0];

    visibleSessions.forEach((entry, sIdx) => {
      const prevPct =
        sIdx === 0
          ? Math.max(55, entry.runningPct - 3.5)
          : visibleSessions[sIdx - 1].runningPct;

      for (let sub = 0; sub < bucketsPerSession; sub++) {
        let pct: number;
        if (bucketsPerSession === 8 && sub < 3) {
          const t = (sub + 1) / 3;
          pct = prevPct + (entry.runningPct - prevPct) * t;
        } else if (bucketsPerSession === 4 && sub === 0) {
          pct = prevPct + (entry.runningPct - prevPct) * 0.55;
        } else {
          const offset =
            microOffsets[(sub - (bucketsPerSession === 8 ? 3 : 0)) % microOffsets.length];
          pct = entry.runningPct + offset;
        }

        out.push({
          index: out.length,
          pct: clampTrajectoryPct(pct),
          sessionId: entry.sessionId,
          dateShort: entry.dateShort,
          sequenceNo: entry.sequenceNo,
          status: entry.status,
          label: `${entry.dateShort} (#${entry.sequenceNo}) · ${ATTENDANCE_STATUS_META[entry.status].label} · ${entry.runningPct}%`,
        });
      }
    });

    const selIdx = Math.max(
      0,
      visibleSessions.findIndex((s) => s.sessionId === selectedSessionId)
    );
    const lblIndices =
      visibleSessions.length <= 4
        ? visibleSessions
        : [
          visibleSessions[0],
          visibleSessions[2],
          visibleSessions[4],
          visibleSessions[6],
          visibleSessions[7],
        ].filter(Boolean);

    return {
      steps: out,
      markerBucketIdx: selIdx * bucketsPerSession + 1,
      xLabels: lblIndices,
    };
  }, [range, visibleSessions, selectedSessionId]);

  const { steppedPath, endYPercent } = useMemo(() => {
    if (steps.length === 0) return { steppedPath: "", endYPercent: 50 };
    const colW = SVG_W / steps.length;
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

  const targetYPercent = stepYPercent(TARGET_RATE);
  const grid95Percent = stepYPercent(95);
  const grid75Percent = stepYPercent(75);
  const activeIdx =
    hoveredBucketIdx !== null && hoveredBucketIdx < steps.length
      ? hoveredBucketIdx
      : markerBucketIdx;
  const activeStep = steps[activeIdx];
  const activeMarkerLeftPct =
    steps.length > 0 ? ((activeIdx + 0.5) / steps.length) * 100 : 0;
  const pillLeftPct = Math.min(80, Math.max(20, activeMarkerLeftPct));
  const hoverDotYPercent = activeStep
    ? stepYPercent(activeStep.pct)
    : endYPercent;

  const deltaVsTarget = Number((cumulativePct - TARGET_RATE).toFixed(1));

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
                Attendance at {cumulativePct.toFixed(1)}%
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {student.admissionNo} · {teamName} · {ledger.length} Tuesday
                sessions logged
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
                  onClick={() => {
                    setRange(opt);
                    setHoveredBucketIdx(null);
                  }}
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
              {cumulativePct.toFixed(1)}%
            </span>
            <span className="text-sm font-medium text-slate-500">
              Tuesday sessions attended
            </span>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-slate-500 tabular-nums">
              Target rate{" "}
              <span className="font-semibold text-slate-900">85.0%</span>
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

      {/* Stepped Line Chart + 32-Block Capsule Strip */}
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
              {activeStep && (
                <>
                  <span>
                    Seq #{activeStep.sequenceNo} · {activeStep.dateShort}
                  </span>
                  <span className="font-semibold text-sky-300 tabular-nums">
                    · {ATTENDANCE_STATUS_META[activeStep.status].label} (
                    {activeStep.pct.toFixed(0)}%)
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Chart SVG */}
          <div
            onClick={() => {
              if (activeStep) onSelectSession(activeStep.sessionId);
            }}
            className="relative h-[148px] w-full cursor-pointer"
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
                Target 85%
              </span>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 bottom-0 z-10 w-px bg-slate-900/75 transition-[left] duration-75 ease-out"
              style={{ left: `${activeMarkerLeftPct}%` }}
            />

            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full overflow-visible"
              aria-label={`${student.name} attendance trajectory chart`}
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
              className="pointer-events-none absolute z-20 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#12161E] ring-2 ring-white shadow-sm transition-[left,top] duration-75 ease-out"
              style={{
                left: `${activeMarkerLeftPct}%`,
                top: `${hoverDotYPercent}%`,
              }}
            />

            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 z-10 h-2.5 w-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB] ring-2 ring-white shadow-sm"
              style={{ top: `${endYPercent}%` }}
            />
          </div>

          {/* 32-Block Status Capsule Strip */}
          <div
            className="mt-2.5 flex items-center gap-[3px]"
            role="group"
            aria-label="Session-by-session attendance status capsules"
          >
            {steps.map((st) => {
              const colorClass =
                st.status === "present"
                  ? "bg-[#2563EB]"
                  : st.status === "late" || st.status === "excused"
                    ? "bg-amber-400"
                    : "bg-slate-200";
              const isSelectedBucket = st.sessionId === selectedSessionId;
              const isHoveredBucket = hoveredBucketIdx === st.index;
              return (
                <button
                  key={st.index}
                  type="button"
                  title={st.label}
                  aria-label={st.label}
                  onFocus={() => setHoveredBucketIdx(st.index)}
                  onBlur={() => setHoveredBucketIdx(null)}
                  onClick={() => onSelectSession(st.sessionId)}
                  className={`h-2.5 flex-1 rounded-[3px] transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-slate-900 ${colorClass} ${isSelectedBucket
                    ? "ring-1 ring-[#12161E]/60 ring-offset-1"
                    : ""
                    } ${isHoveredBucket ? "scale-y-125 brightness-110" : ""}`}
                />
              );
            })}
          </div>

          {/* X-Axis Labels */}
          <div className="mt-2.5 flex items-center justify-between text-xs">
            {xLabels.map((lbl) => {
              const isActive = lbl.sessionId === selectedSessionId;
              const isLatest = lbl.sessionId === latestSessionId;
              return (
                <button
                  key={lbl.sessionId}
                  type="button"
                  onClick={() => onSelectSession(lbl.sessionId)}
                  className={`rounded-md px-1.5 py-0.5 transition ${isActive
                    ? "font-semibold text-slate-950"
                    : "font-medium text-slate-400 hover:text-slate-700"
                    }`}
                >
                  {lbl.dateShort}
                  {isLatest ? " · Latest" : ""}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}

export function StudentDetailClient({
  studentId,
  variant = "admin",
}: {
  studentId: string;
  variant?: "admin" | "team";
}) {
  const router = useRouter();

  const { data: studentsData, isLoading: isStudentsLoading } =
    useStudentsQuery();
  const { data: teamsData } = useTeamsQuery();
  const { data: attendanceSessions = [] } = useAttendanceQuery();
  const { data: programmesData = [] } = useProgrammesQuery();

  const updateStudentMutation = useUpdateStudentMutation();
  const updateAttendanceMutation = useUpdateAttendanceMutation();
  const assignProgrammeRoleMutation = useAssignProgrammeRoleMutation();

  const dynamicTeams = useMemo(
    () =>
      teamsData?.teams && teamsData.teams.length > 0
        ? teamsData.teams
        : INITIAL_MANAGED_TEAMS,
    [teamsData?.teams]
  );
  const dynamicLeaders = useMemo(
    () =>
      teamsData?.leaders && teamsData.leaders.length > 0
        ? teamsData.leaders
        : INITIAL_LEADERS,
    [teamsData?.leaders]
  );

  const liveStudent = useMemo(
    () => studentsData?.find((s) => s.id === studentId),
    [studentsData, studentId]
  );

  const student: StudentRecord = useMemo(
    () =>
      liveStudent ??
      INITIAL_STUDENTS.find((s) => s.id === studentId) ??
      INITIAL_STUDENTS[0],
    [liveStudent, studentId]
  );

  const ledger: StudentAttendanceEntry[] = useMemo(() => {
    return attendanceSessions.map((sess) => {
      const rec = sess.records.find((r) => r.studentId === student.id);
      return {
        sessionId: sess.id,
        sequenceNo: sess.sequenceNo,
        date: sess.date,
        dateShort: sess.dateShort,
        programmeTitle: sess.title,
        topic: sess.topic,
        teamId: sess.teamId,
        status: rec?.status ?? "present",
        markedBy: rec?.markedBy ?? "Admin",
        markedAt: rec?.markedAt ?? "Recorded",
        note: rec?.note,
      };
    });
  }, [attendanceSessions, student.id]);

  const participations: StudentRoleParticipation[] = useMemo(() => {
    const rows: StudentRoleParticipation[] = [];
    for (const prog of programmesData) {
      for (const r of prog.roles ?? []) {
        if (r.studentId !== student.id) continue;
        rows.push({
          id: r.id,
          sequenceNo: prog.sequenceNo,
          date: prog.date,
          dateDisplay: prog.dateDisplay,
          programmeTitle: prog.title,
          role: r.role as StudentRoleType,
          speechTopic: r.speechTitle,
          language: "Bilingual",
          venue: prog.venue,
          status: prog.status === "done" ? "completed" : "scheduled",
          mentorNote: prog.notes || undefined,
        });
      }
    }
    return rows.sort((a, b) => b.sequenceNo - a.sequenceNo);
  }, [programmesData, student.id]);

  const [interests, setInterests] = useState<string[]>(() =>
    getInitialStudentInterests(student)
  );
  const [mentorObservation, setMentorObservation] = useState(
    "Consistent participant in bilingual Samajam Tuesday sessions; shows strong stage confidence and helpful peer coordination."
  );

  const [activeTab, setActiveTab] = useState<StudentDetailTab>("overview");
  const [selectedSessionId, setSelectedSessionId] = useState<string>("");
  const [toast, setToast] = useState<string | null>(null);

  // Attendance tab filters & note modal
  const [attStatusFilter, setAttStatusFilter] = useState<
    "all" | AttendanceStatus
  >("all");
  const [attSearch, setAttSearch] = useState("");
  const [noteSessionId, setNoteSessionId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [pendingAttendanceChange, setPendingAttendanceChange] = useState<{
    sessionId: string;
    dateShort: string;
    programmeTitle: string;
    fromStatus: AttendanceStatus;
    toStatus: AttendanceStatus;
  } | null>(null);

  // Roles & Speeches tab filter & Add modal
  const [roleFilter, setRoleFilter] = useState<
    "all" | "speeches" | "anchoring" | "leadership"
  >("all");
  const [addRoleOpen, setAddRoleOpen] = useState(false);
  const [newRoleType, setNewRoleType] = useState<StudentRoleType>("Speaker");
  const [newRoleDate, setNewRoleDate] = useState("2026-12-15");
  const [newRoleProgramme, setNewRoleProgramme] = useState("");
  const [newRoleTopic, setNewRoleTopic] = useState("");
  const [newRoleLang, setNewRoleLang] = useState<
    "Malayalam" | "English" | "Bilingual"
  >("Bilingual");
  const [newRoleVenue, setNewRoleVenue] = useState("Main Samajam Hall");
  const [newRoleStatus, setNewRoleStatus] = useState<"completed" | "scheduled">(
    "scheduled"
  );
  const [newRoleNote, setNewRoleNote] = useState("");

  // Profile & Settings tab draft state
  const [draftName, setDraftName] = useState(student.name);
  const [draftAdmissionNo, setDraftAdmissionNo] = useState(
    student.admissionNo
  );
  const [draftClassName, setDraftClassName] = useState(student.className);
  const [draftTeamId, setDraftTeamId] = useState(student.teamId);
  const [draftActive, setDraftActive] = useState(student.active);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState(
    student.avatarUrl ?? ""
  );
  const [draftInterests, setDraftInterests] = useState<string[]>(interests);
  const [draftObservation, setDraftObservation] = useState(mentorObservation);

  useEffect(() => {
    if (!liveStudent) return;
    setDraftName(liveStudent.name);
    setDraftAdmissionNo(liveStudent.admissionNo);
    setDraftClassName(liveStudent.className);
    setDraftTeamId(liveStudent.teamId);
    setDraftActive(liveStudent.active);
    setDraftAvatarUrl(liveStudent.avatarUrl ?? "");
  }, [liveStudent]);

  useEffect(() => {
    if (!selectedSessionId && ledger.length > 0) {
      setSelectedSessionId(ledger[0].sessionId);
    }
  }, [ledger, selectedSessionId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const currentTeam = useMemo(
    () =>
      dynamicTeams.find((t) => t.id === student.teamId) ?? dynamicTeams[0],
    [dynamicTeams, student.teamId]
  );

  const houseTheme = HOUSE_THEME[currentTeam.color];

  const draftTeamColor: TeamBadgeColor = useMemo(
    () =>
      dynamicTeams.find((t) => t.id === draftTeamId)?.color ??
      currentTeam.color,
    [dynamicTeams, draftTeamId, currentTeam.color]
  );

  const teamLeaders = useMemo(
    () =>
      dynamicLeaders.filter(
        (l) =>
          l.teamId === currentTeam.id || currentTeam.leaderIds.includes(l.id)
      ),
    [dynamicLeaders, currentTeam]
  );

  // Live attendance metrics computed from ledger
  const attendanceStats = useMemo(() => {
    const present = ledger.filter((e) => e.status === "present").length;
    const late = ledger.filter((e) => e.status === "late").length;
    const excused = ledger.filter((e) => e.status === "excused").length;
    const absent = ledger.filter((e) => e.status === "absent").length;
    const attended = present + late;
    const total = ledger.length;
    const pct = total > 0 ? Math.round((attended / total) * 100) : 0;
    return { present, late, excused, absent, attended, total, pct };
  }, [ledger]);

  const roleBreakdown = useMemo(() => {
    const total = Math.max(1, participations.length);
    return ROLE_TYPES.map((role) => {
      const count = participations.filter((p) => p.role === role).length;
      return {
        role,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [participations]);

  const speechEntries = useMemo(
    () => participations.filter((p) => Boolean(p.speechTopic)),
    [participations]
  );

  const filteredLedger = useMemo(() => {
    const q = attSearch.trim().toLowerCase();
    return ledger.filter((entry) => {
      if (attStatusFilter !== "all" && entry.status !== attStatusFilter) {
        return false;
      }
      if (
        q &&
        !entry.topic.toLowerCase().includes(q) &&
        !entry.programmeTitle.toLowerCase().includes(q) &&
        !entry.dateShort.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [ledger, attStatusFilter, attSearch]);

  const filteredParticipations = useMemo(() => {
    return participations.filter((p) => {
      if (roleFilter === "speeches") return p.role === "Speaker";
      if (roleFilter === "anchoring") return p.role === "Anchor";
      if (roleFilter === "leadership") {
        return (
          p.role === "Chair" ||
          p.role === "Inaugurator" ||
          p.role === "Vote of Thanks"
        );
      }
      return true;
    });
  }, [participations, roleFilter]);

  const commitAttendanceChange = async (
    sessionId: string,
    nextStatus: AttendanceStatus
  ) => {
    try {
      await updateAttendanceMutation.mutateAsync({
        sessionId,
        studentId: student.id,
        status: nextStatus,
      });
      showToast(
        `Updated session status to ${ATTENDANCE_STATUS_META[nextStatus].label}`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update attendance"
      );
    }
  };

  const handleOverrideAttendance = async (
    sessionId: string,
    nextStatus: AttendanceStatus
  ) => {
    const entry = ledger.find((e) => e.sessionId === sessionId);
    if (entry?.status === nextStatus) return;

    if (variant === "admin") {
      setPendingAttendanceChange({
        sessionId,
        dateShort: entry?.dateShort ?? "",
        programmeTitle: entry?.programmeTitle ?? "Samajam Session",
        fromStatus: entry?.status ?? "present",
        toStatus: nextStatus,
      });
      return;
    }

    await commitAttendanceChange(sessionId, nextStatus);
  };

  const handleOpenNoteModal = (entry: StudentAttendanceEntry) => {
    setNoteSessionId(entry.sessionId);
    setNoteDraft(entry.note ?? "");
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteSessionId) return;
    const currentEntry = ledger.find((l) => l.sessionId === noteSessionId);
    try {
      await updateAttendanceMutation.mutateAsync({
        sessionId: noteSessionId,
        studentId: student.id,
        status: currentEntry?.status ?? "present",
        note: noteDraft.trim() || undefined,
      });
      setNoteSessionId(null);
      showToast("Saved attendance remark");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save attendance note"
      );
    }
  };

  const handleAddParticipation = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProg =
      programmesData.find(
        (p) =>
          p.title === newRoleProgramme.trim() ||
          p.date === newRoleDate ||
          p.id === newRoleProgramme
      ) ??
      programmesData.find((p) => p.status === "planned") ??
      programmesData[0];

    if (!targetProg) {
      showToast("Create a programme first to assign a stage role");
      return;
    }

    try {
      await assignProgrammeRoleMutation.mutateAsync({
        programmeId: targetProg.id,
        role: newRoleType,
        studentId: student.id,
        studentName: student.name,
        className: student.className,
        teamId: student.teamId,
        speechTitle: newRoleTopic.trim() || undefined,
      });
      setNewRoleTopic("");
      setNewRoleNote("");
      setAddRoleOpen(false);
      showToast(`Logged ${newRoleType} participation for ${student.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to assign stage role"
      );
    }
  };

  const handleExportStudentTranscriptCsv = () => {
    const lines = [
      `Student Transcript,${student.admissionNo},"${student.name.replace(/"/g, '""')}",${student.className},"${currentTeam.name}"`,
      `Summary,Attendance ${attendanceStats.pct}%,${attendanceStats.attended}/${attendanceStats.total} Tuesdays,${participations.length} Stage Roles,${speechEntries.length} Speeches`,
      "",
      "Tuesday Ledger: Sequence,Date,Programme,Topic,Status,Marked By,Note",
      ...ledger.map((e) =>
        [
          `#${e.sequenceNo}`,
          e.date,
          `"${e.programmeTitle.replace(/"/g, '""')}"`,
          `"${e.topic.replace(/"/g, '""')}"`,
          e.status,
          `"${e.markedBy}"`,
          `"${(e.note ?? "").replace(/"/g, '""')}"`,
        ].join(",")
      ),
      "",
      "Stage Participations: Sequence,Date,Programme,Role,Speech Topic,Language,Status",
      ...participations.map((p) =>
        [
          `#${p.sequenceNo}`,
          p.date,
          `"${p.programmeTitle.replace(/"/g, '""')}"`,
          p.role,
          `"${(p.speechTopic ?? "-").replace(/"/g, '""')}"`,
          p.language ?? "-",
          p.status,
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${student.admissionNo.toLowerCase()}-transcript.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${student.admissionNo} Samajam transcript`);
  };

  // Settings Tab handlers
  const hasProfileChanges = useMemo(() => {
    const sameInterests =
      draftInterests.length === interests.length &&
      draftInterests.every((tag) => interests.includes(tag));
    return (
      draftName.trim() !== student.name ||
      draftAdmissionNo.trim().toUpperCase() !== student.admissionNo ||
      draftClassName !== student.className ||
      draftTeamId !== student.teamId ||
      draftActive !== student.active ||
      draftAvatarUrl.trim() !== (student.avatarUrl ?? "") ||
      draftObservation.trim() !== mentorObservation ||
      !sameInterests
    );
  }, [
    draftName,
    draftAdmissionNo,
    draftClassName,
    draftTeamId,
    draftActive,
    draftAvatarUrl,
    draftObservation,
    draftInterests,
    student,
    interests,
    mentorObservation,
  ]);

  const handleCancelProfileChanges = () => {
    setDraftName(student.name);
    setDraftAdmissionNo(student.admissionNo);
    setDraftClassName(student.className);
    setDraftTeamId(student.teamId);
    setDraftActive(student.active);
    setDraftAvatarUrl(student.avatarUrl ?? "");
    setDraftInterests(interests);
    setDraftObservation(mentorObservation);
    showToast("Reverted unsaved student profile edits");
  };

  const handleSaveProfileChanges = async () => {
    const cleanedName = draftName.trim() || student.name;
    const cleanedAdno =
      draftAdmissionNo.trim().toUpperCase() || student.admissionNo;
    try {
      await updateStudentMutation.mutateAsync({
        id: student.id,
        name: cleanedName,
        admissionNo: cleanedAdno,
        className: draftClassName,
        teamId: variant === "admin" ? draftTeamId : undefined,
        active: draftActive,
        avatarUrl: draftAvatarUrl.trim() || null,
      });
      setInterests(draftInterests);
      setMentorObservation(draftObservation.trim());
      showToast(`Saved profile for ${cleanedName}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save student profile"
      );
    }
  };

  const tabSelectOptions = [
    { value: "overview", label: "Overview", dotClass: houseTheme.dotClass },
    {
      value: "attendance",
      label: `Attendance (${attendanceStats.attended}/${attendanceStats.total})`,
      dotClass: "bg-sky-500",
    },
    {
      value: "roles",
      label: `Roles & Speeches (${participations.length})`,
      dotClass: "bg-emerald-500",
    },
    {
      value: "profile",
      label: "Profile & Settings",
      dotClass: "bg-slate-400",
    },
  ];

  const workspace = (
    <>
      {/* Hero Band */}
      <section className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar
            name={student.name}
            src={student.avatarUrl}
            size="lg"
            fallbackGradient={houseTheme.avatarGradient}
            className="h-14 w-14 ring-2 ring-white/40 shadow-lg sm:h-16 sm:w-16"
          />
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-white sm:text-[36px] sm:leading-[1.15]">
              {student.name}
            </h1>
            <p className="mt-1 text-sm text-white/80">
              {student.admissionNo} · {student.className} · {currentTeam.name} ·{" "}
              {speechEntries.length} speech
              {speechEntries.length === 1 ? "" : "es"} recorded
            </p>
          </div>
        </div>

        {/* Right Section Dropdown (Overview / Attendance / Roles / Profile) */}
        <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div className="w-full sm:w-60">
            <CustomSelect
              ariaLabel="Select student profile section"
              value={activeTab}
              onChange={(val) => setActiveTab(val as StudentDetailTab)}
              options={tabSelectOptions}
              size="sm"
              rounded="full"
              iconVariant="chevrons"
            />
          </div>
        </div>
      </section>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="mt-6 space-y-6">
          {/* 4 KPI Cards */}
          <section
            aria-label="Student key metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Attendance Rate
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${attendanceStats.pct >= 85
                      ? "bg-emerald-50 text-emerald-700"
                      : attendanceStats.pct >= 75
                        ? "bg-amber-50 text-amber-800"
                        : "bg-rose-50 text-rose-700"
                      }`}
                  >
                    {attendanceStats.pct >= 85
                      ? "Healthy"
                      : attendanceStats.pct >= 75
                        ? "Watch"
                        : "Low"}
                  </span>
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
                  {attendanceStats.pct}%
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {attendanceStats.attended} of {attendanceStats.total} Tuesdays
                  attended
                </p>
              </div>
              <div className="mt-4">
                <DotMeter
                  pct={attendanceStats.pct}
                  barClass={
                    attendanceStats.pct < 75
                      ? "bg-rose-500"
                      : houseTheme.barClass
                  }
                  dots={24}
                  ariaLabel={`${student.name} attendance ${attendanceStats.pct}%`}
                  compact
                />
              </div>
            </article>

            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Stage Roles Held
                  </span>
                  <Award className="h-4 w-4 text-sky-600" aria-hidden="true" />
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
                  {participations.length}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {
                    participations.filter((p) => p.status === "completed")
                      .length
                  }{" "}
                  completed ·{" "}
                  {
                    participations.filter((p) => p.status === "scheduled")
                      .length
                  }{" "}
                  upcoming
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("roles")}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] transition hover:text-sky-600"
              >
                Explore Stage History
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </article>

            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Speeches Spoken On
                  </span>
                  <BookOpen
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-slate-950">
                  {speechEntries.length}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {speechEntries[0]?.speechTopic ?? "Ready for next speech topic"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRoleFilter("speeches");
                  setActiveTab("roles");
                }}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] transition hover:text-sky-600"
              >
                Read Speech Topics
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </article>

            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    House &amp; Class
                  </span>
                  <GraduationCap
                    className="h-4 w-4 text-amber-600"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                  {currentTeam.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {student.className} · {teamLeaders.length} team leaders
                </p>
              </div>
              <Link
                href={
                  variant === "team"
                    ? "/team/overview"
                    : `/admin/teams/${currentTeam.id}`
                }
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#234B84] transition hover:text-sky-600"
              >
                {variant === "team"
                  ? `Open ${currentTeam.shortName} Overview`
                  : `Open ${currentTeam.shortName} Team Page`}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </article>
          </section>

          {/* Row 2: Stepped Attendance Trajectory + Role Breakdown & Mentors */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <StudentAttendanceTrajectoryCard
                student={student}
                teamName={currentTeam.name}
                ledger={ledger}
                cumulativePct={attendanceStats.pct}
                selectedSessionId={selectedSessionId}
                onSelectSession={setSelectedSessionId}
              />
            </div>

            <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-slate-900">
                      Role Analytics
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Distribution across Samajam stage responsibilities
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-slate-700">
                    {participations.length} total
                  </span>
                </div>

                <div className="mt-5 space-y-3.5">
                  {roleBreakdown.map((item) => (
                    <div key={item.role} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          {item.role}
                        </span>
                        <span className="font-semibold tabular-nums text-slate-700">
                          {item.count} ({item.pct}%)
                        </span>
                      </div>
                      <DotMeter
                        pct={item.pct}
                        barClass={houseTheme.barClass}
                        dots={28}
                        ariaLabel={`${item.role}: ${item.count} times`}
                        compact
                      />
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </section>

          {/* Row 3: Recent Speeches & Roles + Recent 4 Tuesday Attendance */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Speech Topics & Roles */}
            <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Speech Topics &amp; Recent Stage Roles
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Bilingual topics delivered and scheduled coordinator roles
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("roles")}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-[#234B84]"
                >
                  View All ({participations.length})
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 divide-y divide-slate-100">
                {participations.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-2 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#12161E] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          {p.role}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          #{p.sequenceNo} · {p.dateDisplay}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${p.status === "completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-sky-50 text-[#234B84]"
                            }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {p.speechTopic ?? p.programmeTitle}
                      </p>
                      {p.mentorNote && (
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {p.mentorNote}
                        </p>
                      )}
                    </div>
                    {p.language && (
                      <span className="shrink-0 self-start rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 sm:self-center">
                        {p.language}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </article>

            {/* Recent 4 Tuesdays */}
            <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Recent Tuesday Check-ins
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Click a Tuesday to highlight it on the chart
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("attendance")}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-[#234B84]"
                >
                  Full Ledger
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {ledger.slice(0, 4).map((entry) => {
                  const meta = ATTENDANCE_STATUS_META[entry.status];
                  const selected = entry.sessionId === selectedSessionId;
                  return (
                    <button
                      key={entry.sessionId}
                      type="button"
                      onClick={() => setSelectedSessionId(entry.sessionId)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${selected
                        ? "border-sky-300 bg-sky-50/75"
                        : "border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/70"
                        }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-slate-600">
                            #{entry.sequenceNo}
                          </span>
                          <span className="text-xs font-semibold text-slate-900">
                            {entry.dateShort}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {entry.topic}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.pillClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                        />
                        {meta.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </article>
          </section>
        </div>
      )}

      {/* TAB 2: ATTENDANCE LEDGER */}
      {activeTab === "attendance" && (
        <div className="mt-6 space-y-5">
          {/* Status Summary Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {(
              ["present", "late", "excused", "absent"] as const
            ).map((statusKey) => {
              const meta = ATTENDANCE_STATUS_META[statusKey];
              const count = attendanceStats[statusKey];
              return (
                <article
                  key={statusKey}
                  className="rounded-[22px] border border-white/80 bg-white p-4 shadow-xl shadow-blue-950/10"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      {meta.label}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`}
                    />
                  </div>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">
                    {count}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    of {attendanceStats.total} Tuesdays
                  </p>
                </article>
              );
            })}
          </div>

          {/* Ledger Table Card */}
          <section className="overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Tuesday Attendance Ledger ({filteredLedger.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Complete Term 2 history · override P/L/E/A or update excuse
                  notes inline
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  role="group"
                  aria-label="Filter attendance ledger by status"
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
                >
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "present", label: "Present" },
                      { id: "late", label: "Late" },
                      { id: "excused", label: "Excused" },
                      { id: "absent", label: "Absent" },
                    ] as const
                  ).map((st) => {
                    const active = attStatusFilter === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAttStatusFilter(st.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${active
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                          }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative min-w-[190px]">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={attSearch}
                    onChange={(e) => setAttSearch(e.target.value)}
                    placeholder="Search topic or date..."
                    aria-label="Search Tuesday attendance ledger"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th scope="col" className="py-3 pl-5 pr-3 sm:pl-7">
                      Session
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Programme &amp; Topic
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Marked By
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Quick Override
                    </th>
                    <th scope="col" className="py-3 pl-3 pr-5 text-right sm:pr-7">
                      Note
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredLedger.map((entry) => {
                    const meta = ATTENDANCE_STATUS_META[entry.status];
                    return (
                      <tr
                        key={entry.sessionId}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="py-3.5 pl-5 pr-3 sm:pl-7">
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                            #{entry.sequenceNo}
                          </span>
                          <p className="mt-1 text-xs font-semibold text-slate-900">
                            {entry.dateShort}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="text-sm font-semibold text-slate-900">
                            {entry.programmeTitle}
                          </p>
                          <p className="text-xs text-slate-500">{entry.topic}</p>
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="text-xs font-medium text-slate-800">
                            {entry.markedBy}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {entry.markedAt}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.pillClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                            />
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 p-0.5">
                            {(
                              ["present", "late", "excused", "absent"] as const
                            ).map((st) => {
                              const active = entry.status === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  aria-pressed={active}
                                  title={`Mark ${ATTENDANCE_STATUS_META[st].label}`}
                                  onClick={() =>
                                    handleOverrideAttendance(entry.sessionId, st)
                                  }
                                  className={`h-6 w-6 rounded-full text-[11px] font-semibold transition ${active
                                    ? ATTENDANCE_STATUS_META[st].activeClass
                                    : "text-slate-600 hover:bg-white"
                                    }`}
                                >
                                  {ATTENDANCE_STATUS_META[st].shortCode}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right sm:pr-7">
                          <button
                            type="button"
                            onClick={() => handleOpenNoteModal(entry)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            <ClipboardEdit
                              className="h-3 w-3 text-sky-600"
                              aria-hidden="true"
                            />
                            {entry.note ? entry.note : "Add Note"}
                          </button>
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

      {/* TAB 3: ROLES & SPEECHES */}
      {activeTab === "roles" && (
        <div className="mt-6 space-y-6">
          {/* Speech Topics Spoken On Showcase */}
          <section className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Speech Topics Spoken On ({speechEntries.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Malayalam &amp; English talks delivered or scheduled during
                  Tuesday Samajams
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewRoleType("Speaker");
                  setAddRoleOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                Add Speech / Role
              </button>
            </div>

            {speechEntries.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No speeches logged yet. Use &ldquo;Add Speech / Role&rdquo; to
                record this student&apos;s first speech topic.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {speechEntries.map((sp) => (
                  <article
                    key={sp.id}
                    className="flex flex-col justify-between rounded-[20px] border border-slate-200/80 bg-slate-50/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                          Seq #{sp.sequenceNo} · {sp.dateDisplay}
                        </span>
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#234B84]">
                          {sp.language ?? "Bilingual"}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-sm font-semibold leading-snug text-slate-950">
                        {sp.speechTopic}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {sp.programmeTitle} · {sp.venue}
                      </p>
                    </div>
                    {sp.mentorNote && (
                      <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-xs text-slate-600">
                        {sp.mentorNote}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Complete Roles Held Ledger */}
          <section className="overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Complete Stage Roles Held ({filteredParticipations.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  All Speaker, Anchor, Chair, Inaugurator &amp; Vote of Thanks
                  assignments
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter stage roles"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
              >
                {(
                  [
                    { id: "all", label: "All Roles" },
                    { id: "speeches", label: "Speeches" },
                    { id: "anchoring", label: "Anchoring" },
                    { id: "leadership", label: "Chair & Opening" },
                  ] as const
                ).map((item) => {
                  const active = roleFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRoleFilter(item.id)}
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
            </div>

            <div className="divide-y divide-slate-100 px-5 py-2 sm:px-7">
              {filteredParticipations.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#12161E] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        {p.role}
                      </span>
                      <span className="font-mono text-xs font-medium text-slate-600">
                        #{p.sequenceNo}
                      </span>
                      <span className="text-xs text-slate-500">
                        {p.dateDisplay} · {p.venue}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {p.speechTopic
                        ? `${p.programmeTitle} — "${p.speechTopic}"`
                        : p.programmeTitle}
                    </p>
                    {p.mentorNote && (
                      <p className="text-xs text-slate-500">{p.mentorNote}</p>
                    )}
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 self-start rounded-full px-3 py-1 text-xs font-semibold capitalize sm:self-center ${p.status === "completed"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80"
                      : "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80"
                      }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: PROFILE & SETTINGS */}
      {activeTab === "profile" && (
        <div className="mt-6 overflow-hidden rounded-[24px] border border-white/80 bg-white pb-6 shadow-xl shadow-blue-950/10">
          {/* House-Tinted Cover Banner */}
          <div className="p-4 pb-0 sm:p-5 sm:pb-0">
            <div
              className={`h-28 w-full rounded-[20px] bg-gradient-to-r ${HOUSE_THEME[draftTeamColor].bannerGradient} sm:h-32`}
            />
          </div>

          <div className="px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <div className="flex -mt-9 rounded-2xl bg-white p-0.5 shadow-lg ring-1 ring-slate-200/80 sm:-mt-10">
                  <Avatar
                    name={draftName || student.name}
                    src={student.avatarUrl}
                    size="lg"
                    fallbackGradient={
                      HOUSE_THEME[draftTeamColor].avatarGradient
                    }
                    className="!h-16 !w-16 !rounded-2xl sm:!h-20 sm:!w-20"
                  />
                </div>
                <div className="pb-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-lg font-semibold text-slate-900 sm:text-xl">
                      {draftName || student.name}
                    </span>
                    <BadgeCheck
                      className="h-5 w-5 fill-[#2563EB] text-white"
                      aria-label="Enrolled Samajam Student"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    {draftAdmissionNo} · {draftClassName} · No login email
                    required
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelProfileChanges}
                  disabled={!hasProfileChanges}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfileChanges}
                  className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  {hasProfileChanges ? "Save changes *" : "Save changes"}
                </button>
              </div>
            </div>

            <div className="mt-6 divide-y divide-slate-100 border-t border-slate-100">
              {/* Row 1: Student Identity */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Student identity
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Students are tracked by Admission Number and Class only — no
                    student email or password account is required.
                  </p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  <StudentAvatarPicker
                    name={draftName}
                    value={draftAvatarUrl}
                    onChange={setDraftAvatarUrl}
                    disabled={updateStudentMutation.isPending}
                  />
                  <div>
                    <label
                      htmlFor="stu-set-name"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Student Full Name
                    </label>
                    <input
                      id="stu-set-name"
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="stu-set-adno"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        Admission Number
                      </label>
                      <input
                        id="stu-set-adno"
                        type="text"
                        value={draftAdmissionNo}
                        onChange={(e) => setDraftAdmissionNo(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="stu-set-class"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        Class
                      </label>
                      <CustomSelect
                        id="stu-set-class"
                        ariaLabel="Student class"
                        value={draftClassName}
                        onChange={setDraftClassName}
                        options={STUDENT_CLASSES.map((c) => ({
                          value: c,
                          label: c,
                        }))}
                        size="md"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2: Assigned House Team */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Assigned house team
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Move this student between Haritha, Neela, Surya, and Aruna
                    for Tuesday team programmes.
                  </p>
                </div>
                <div className="lg:col-span-7 lg:max-w-lg">
                  <div className="flex flex-wrap gap-2">
                    {dynamicTeams.map((t) => {
                      const selected = draftTeamId === t.id;
                      const disabled = variant === "team";
                      return (
                        <button
                          key={t.id}
                          type="button"
                          disabled={disabled}
                          aria-pressed={selected}
                          onClick={() => setDraftTeamId(t.id)}
                          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${selected
                            ? "bg-[#12161E] text-white shadow-sm"
                            : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${getTeamDotClass(
                              t.color
                            )}`}
                            style={{ backgroundColor: getTeamColorHex(t.color) }}
                          />
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Row 3: Stage Interests & Mentor Observation */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Stage strengths &amp; mentor note
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Helps Team Leaders pick speakers, anchors, and chairs for
                    upcoming programmes.
                  </p>
                </div>
                <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                  <div>
                    <span className="mb-2 block text-xs font-medium text-slate-600">
                      Preferred Samajam Categories
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {STUDENT_SKILL_OPTIONS.map((skill) => {
                        const selected = draftInterests.includes(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              setDraftInterests((prev) =>
                                prev.includes(skill)
                                  ? prev.filter((item) => item !== skill)
                                  : [...prev, skill]
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${selected
                              ? "bg-sky-50 font-semibold text-[#234B84] ring-1 ring-inset ring-sky-300"
                              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                              }`}
                          >
                            {selected && (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            )}
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="stu-set-obs"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Leader / Faculty Observation
                    </label>
                    <textarea
                      id="stu-set-obs"
                      rows={3}
                      value={draftObservation}
                      onChange={(e) => setDraftObservation(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Row 4: Membership Status & Transcript */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Membership &amp; transcript export
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Inactive students are preserved in historical logs without
                    counting toward active Tuesday quorum.
                  </p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Users
                        className="h-4 w-4 text-sky-600"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Active Samajam Membership
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Included in {currentTeam.shortName} Tuesday attendance
                          sheets
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draftActive}
                      aria-label="Toggle active Samajam membership"
                      onClick={() => setDraftActive((v) => !v)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${draftActive ? "bg-[#12161E]" : "bg-slate-300"
                        }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${draftActive ? "translate-x-6" : "translate-x-1"
                          }`}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportStudentTranscriptCsv}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download Student Transcript (CSV)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: LOG NEW STAGE ROLE / SPEECH */}
      <AdminModal
        open={addRoleOpen}
        onClose={() => setAddRoleOpen(false)}
        title={`Log Stage Role for ${student.name}`}
        subtitle="Adds a Tuesday participation entry and updates student stage counters."
        size="lg"
      >
        <form onSubmit={handleAddParticipation} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="log-role-type"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Role
              </label>
              <CustomSelect
                id="log-role-type"
                ariaLabel="Stage role type"
                value={newRoleType}
                onChange={(v) => setNewRoleType(v as StudentRoleType)}
                options={ROLE_TYPES.map((r) => ({ value: r, label: r }))}
                size="md"
              />
            </div>
            <div>
              <label
                htmlFor="log-role-date"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Tuesday Date
              </label>
              <CustomDatePicker
                id="log-role-date"
                ariaLabel="Programme Tuesday date"
                value={newRoleDate}
                onChange={setNewRoleDate}
                highlightTuesdays
                size="md"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="log-role-prog"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Programme Title
            </label>
            <input
              id="log-role-prog"
              type="text"
              required
              value={newRoleProgramme}
              onChange={(e) => setNewRoleProgramme(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="log-role-topic"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Speech Topic (optional for non-speakers)
            </label>
            <input
              id="log-role-topic"
              type="text"
              value={newRoleTopic}
              onChange={(e) => setNewRoleTopic(e.target.value)}
              placeholder="e.g., ഹരിത ക്യാമ്പസ് (Green Campus Habits)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="log-role-lang"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Language
              </label>
              <CustomSelect
                id="log-role-lang"
                ariaLabel="Presentation language"
                value={newRoleLang}
                onChange={(v) =>
                  setNewRoleLang(v as "Malayalam" | "English" | "Bilingual")
                }
                options={[
                  { value: "Bilingual", label: "Bilingual" },
                  { value: "Malayalam", label: "Malayalam" },
                  { value: "English", label: "English" },
                ]}
                size="md"
              />
            </div>
            <div>
              <label
                htmlFor="log-role-venue"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Venue
              </label>
              <CustomSelect
                id="log-role-venue"
                ariaLabel="Programme venue"
                value={newRoleVenue}
                onChange={setNewRoleVenue}
                options={[
                  { value: "Main Samajam Hall", label: "Main Samajam Hall" },
                  { value: "Auditorium Block B", label: "Auditorium Block B" },
                ]}
                size="md"
              />
            </div>
            <div>
              <label
                htmlFor="log-role-status"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Status
              </label>
              <CustomSelect
                id="log-role-status"
                ariaLabel="Role status"
                value={newRoleStatus}
                onChange={(v) =>
                  setNewRoleStatus(v as "completed" | "scheduled")
                }
                options={[
                  { value: "scheduled", label: "Scheduled" },
                  { value: "completed", label: "Completed" },
                ]}
                size="md"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="log-role-note"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Mentor Feedback / Note
            </label>
            <textarea
              id="log-role-note"
              rows={2}
              value={newRoleNote}
              onChange={(e) => setNewRoleNote(e.target.value)}
              placeholder="Optional delivery feedback..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddRoleOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Role Entry
            </button>
          </div>
        </form>
      </AdminModal>

      {/* MODAL 2: ATTENDANCE REMARK */}
      <AdminModal
        open={Boolean(noteSessionId)}
        onClose={() => setNoteSessionId(null)}
        title="Attendance Remark"
        subtitle="Add an absence reason, bus delay note, or school competition excuse."
        size="md"
      >
        <form onSubmit={handleSaveNote} className="space-y-3.5">
          <div>
            <label
              htmlFor="att-remark-input"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Remark / Excuse Note
            </label>
            <input
              id="att-remark-input"
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="e.g., Inter-school quiz event (excused)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteSessionId(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Note
            </button>
          </div>
        </form>
      </AdminModal>

      {/* MODAL 3: CONFIRM ADMIN ATTENDANCE OVERRIDE */}
      <AdminModal
        open={Boolean(pendingAttendanceChange)}
        onClose={() => setPendingAttendanceChange(null)}
        title="Confirm Attendance Change"
        subtitle="Please confirm before updating this student's attendance record."
        size="md"
      >
        {pendingAttendanceChange && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">{student.name}</p>
              <p className="mt-0.5 text-slate-500">
                {pendingAttendanceChange.dateShort} ·{" "}
                {pendingAttendanceChange.programmeTitle}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${
                    ATTENDANCE_STATUS_META[pendingAttendanceChange.fromStatus]
                      .pillClass
                  }`}
                >
                  {
                    ATTENDANCE_STATUS_META[pendingAttendanceChange.fromStatus]
                      .label
                  }
                </span>
                <span className="text-slate-400">→</span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${
                    ATTENDANCE_STATUS_META[pendingAttendanceChange.toStatus]
                      .pillClass
                  }`}
                >
                  {
                    ATTENDANCE_STATUS_META[pendingAttendanceChange.toStatus]
                      .label
                  }
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAttendanceChange(null)}
                disabled={updateAttendanceMutation.isPending}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updateAttendanceMutation.isPending}
                onClick={async () => {
                  const target = pendingAttendanceChange;
                  setPendingAttendanceChange(null);
                  await commitAttendanceChange(
                    target.sessionId,
                    target.toStatus
                  );
                }}
                className="rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Confirm Change
              </button>
            </div>
          </div>
        )}
      </AdminModal>
    </>
  );

  const workspaceOrState =
    isStudentsLoading && !liveStudent ? (
      <div className="mt-7 space-y-5 rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10">
        <div className="h-36 animate-pulse rounded-[20px] bg-slate-100" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      </div>
    ) : !liveStudent && !isStudentsLoading ? (
      <div className="mt-7 rounded-[24px] border border-white/80 bg-white p-10 text-center shadow-xl shadow-blue-950/10">
        <h2 className="text-lg font-semibold text-slate-900">
          Student not found
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          This student record may have been removed or belongs to another team.
        </p>
        <Link
          href={variant === "team" ? "/team/students" : "/admin/students"}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Back to Students
        </Link>
      </div>
    ) : (
      workspace
    );

  if (variant === "team") {
    return (
      <TeamPortalShell
        team={currentTeam}
        teams={dynamicTeams}
        activeLeader={teamLeaders[0] ?? dynamicLeaders[0]}
        activeSection="students"
        onSelectSection={(section) => router.push(`/team/${section}`)}
        onSelectTeam={(nextTeamId) => {
          const next = dynamicTeams.find(
            (item) => item.id === nextTeamId
          );
          showToast(
            next ? `Previewing ${next.name} roster` : "Opening team roster"
          );
          router.push("/team/students");
        }}
        toastMessage={toast}
      >
        {workspaceOrState}
      </TeamPortalShell>
    );
  }

  return (
    <AdminShell
      activeNavId="students"
      selectedTeamId={student.teamId}
      onSelectTeam={(teamId) => {
        if (teamId === "all") {
          router.push("/admin/students");
        } else {
          router.push(`/admin/teams/${teamId}`);
        }
      }}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {workspaceOrState}
    </AdminShell>
  );
}
