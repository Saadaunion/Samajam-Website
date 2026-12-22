"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, MoreHorizontal, Users } from "lucide-react";
import type { AttendanceStatus } from "@/lib/attendance-mock-data";

type StatusFilter = "all" | AttendanceStatus | "exceptions";

interface TeamBreakdownItem {
  teamId: string;
  meta: {
    name: string;
    shortName: string;
    dotClass: string;
    barClass: string;
    colorHex?: string;
    leaderName: string;
  };
  total: number;
  attended: number;
  pct: number;
}

interface AttendanceSegmentsCardProps {
  totalStudents: number;
  attendedCount: number;
  counts: {
    present: number;
    late: number;
    excused: number;
    absent: number;
  };
  teamBreakdown: TeamBreakdownItem[];
  statusFilter: StatusFilter;
  teamFilter: string;
  onSelectStatus: (status: StatusFilter) => void;
  onSelectTeam: (teamId: string) => void;
  onResetFilters: () => void;
  /** Hides the team breakdown toggle when the card is scoped to one team. */
  allowTeamMode?: boolean;
  /** Replaces "attended across 4 teams" in team mode. */
  teamModeLabel?: string;
  detailHref?: string;
  detailLabel?: string;
}

export function AttendanceSegmentsCard({
  totalStudents,
  attendedCount,
  counts,
  teamBreakdown,
  statusFilter,
  teamFilter,
  onSelectStatus,
  onSelectTeam,
  onResetFilters,
  allowTeamMode = true,
  teamModeLabel = "attended across 4 teams",
  detailHref,
  detailLabel = "Team Detail",
}: AttendanceSegmentsCardProps) {
  const [mode, setMode] = useState<"status" | "teams">("status");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const statusRows = [
    {
      id: "present" as const,
      label: "Present",
      sub: "On time",
      count: counts.present,
      pct: totalStudents > 0 ? Math.round((counts.present / totalStudents) * 100) : 0,
      dotClass: "bg-emerald-500",
      barClass: "bg-emerald-500",
      active: statusFilter === "present",
    },
    {
      id: "late" as const,
      label: "Late",
      sub: "After 3:30 PM",
      count: counts.late,
      pct: totalStudents > 0 ? Math.round((counts.late / totalStudents) * 100) : 0,
      dotClass: "bg-amber-400",
      barClass: "bg-amber-400",
      active: statusFilter === "late",
    },
    {
      id: "excused" as const,
      label: "Excused",
      sub: "Informed leave",
      count: counts.excused,
      pct: totalStudents > 0 ? Math.round((counts.excused / totalStudents) * 100) : 0,
      dotClass: "bg-sky-500",
      barClass: "bg-sky-500",
      active: statusFilter === "excused",
    },
    {
      id: "absent" as const,
      label: "Absent",
      sub: "Needs follow-up",
      count: counts.absent,
      pct: totalStudents > 0 ? Math.round((counts.absent / totalStudents) * 100) : 0,
      dotClass: "bg-rose-500",
      barClass: "bg-rose-500",
      active: statusFilter === "absent",
    },
  ];

  const teamRows = teamBreakdown.map((t) => ({
    id: t.teamId,
    label: t.meta.shortName,
    sub: t.meta.leaderName,
    count: t.attended,
    total: t.total,
    pct:
      attendedCount > 0
        ? Math.round((t.attended / attendedCount) * 100)
        : t.pct,
    teamRatePct: t.pct,
    dotClass: t.meta.dotClass,
    barClass: t.meta.barClass,
    colorHex: t.meta.colorHex,
    active: teamFilter === t.teamId,
  }));

  const activeBars =
    mode === "status"
      ? statusRows.filter((r) => r.count > 0)
      : teamRows.filter((r) => r.count > 0);

  return (
    <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10 lg:col-span-5">
      <div>
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#234B84] ring-1 ring-sky-100">
              <Users className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
              {mode === "status" ? "Attendance Segments" : "Team Segments"}
            </h2>
          </div>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Attendance segments options"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 z-30 mt-1.5 w-48 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/12">
                <button
                  type="button"
                  onClick={() => {
                    setMode("status");
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <span>View by Status</span>
                  {mode === "status" && (
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
                  )}
                </button>
                {allowTeamMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("teams");
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <span>View by Team</span>
                    {mode === "teams" && (
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onSelectStatus("exceptions");
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium text-amber-700 hover:bg-amber-50"
                >
                  <span>Needs Review Only</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetFilters();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <span>Reset Filters</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Hero Count Row */}
        <div className="mt-5 flex flex-wrap items-baseline gap-2.5">
          <span className="text-[40px] font-semibold leading-none tracking-tight tabular-nums text-slate-950">
            {mode === "status" ? totalStudents : attendedCount}
          </span>
          <span className="text-sm font-medium text-slate-500">
            {mode === "status" ? "active students" : teamModeLabel}
          </span>
        </div>

        {/* Segmented Rounded Capsule Bar */}
        <div
          className="mt-5 flex h-2.5 w-full items-center gap-1.5"
          role="group"
          aria-label={
            mode === "status"
              ? "Attendance status proportion bar"
              : "Team attendance share bar"
          }
        >
          {activeBars.map((seg) => (
            <button
              key={seg.id}
              type="button"
              title={`${seg.label}: ${seg.count} (${seg.pct}%)`}
              aria-label={`Filter by ${seg.label} (${seg.count})`}
              onClick={() => {
                if (mode === "status") {
                  onSelectStatus(
                    statusFilter === seg.id
                      ? "all"
                      : (seg.id as AttendanceStatus)
                  );
                } else {
                  onSelectTeam(teamFilter === seg.id ? "all" : seg.id);
                }
              }}
              style={
                "colorHex" in seg && seg.colorHex
                  ? {
                      flexGrow: seg.count,
                      minWidth: "10px",
                      backgroundColor: seg.colorHex,
                    }
                  : { flexGrow: seg.count, minWidth: "10px" }
              }
              className={`h-full rounded-full transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-slate-900 ${seg.barClass}`}
            />
          ))}
        </div>

        {/* 4-Row Legend List */}
        <div className="mt-5 space-y-1.5">
          {mode === "status"
            ? statusRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  aria-pressed={row.active}
                  onClick={() =>
                    onSelectStatus(row.active ? "all" : row.id)
                  }
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                    row.active
                      ? "bg-slate-100/90 ring-1 ring-slate-300/80"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${row.dotClass}`}
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-medium text-slate-700">
                      {row.label}{" "}
                      <span className="text-slate-400">· {row.sub}</span>
                    </span>
                  </span>

                  <span className="flex shrink-0 items-baseline gap-2.5 tabular-nums">
                    <span className="text-sm font-semibold text-slate-900">
                      {row.count}
                    </span>
                    <span className="w-9 text-right text-xs font-medium text-slate-400">
                      {row.pct}%
                    </span>
                  </span>
                </button>
              ))
            : teamRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  aria-pressed={row.active}
                  onClick={() =>
                    onSelectTeam(row.active ? "all" : row.id)
                  }
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                    row.active
                      ? "bg-slate-100/90 ring-1 ring-slate-300/80"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${row.dotClass}`}
                      style={
                        row.colorHex
                          ? { backgroundColor: row.colorHex }
                          : undefined
                      }
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-medium text-slate-700">
                      {row.label}{" "}
                      <span className="text-slate-400">· {row.sub}</span>
                    </span>
                  </span>

                  <span className="flex shrink-0 items-baseline gap-2.5 tabular-nums">
                    <span className="text-sm font-semibold text-slate-900">
                      {row.count}/{row.total}
                    </span>
                    <span className="w-9 text-right text-xs font-medium text-slate-400">
                      {row.teamRatePct}%
                    </span>
                  </span>
                </button>
              ))}
        </div>
      </div>

      {/* Footer Toggle & Team Detail Link */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
        {allowTeamMode ? (
          <div
            role="group"
            aria-label="Segments breakdown mode"
            className="inline-flex items-center rounded-full bg-slate-100 p-0.5"
          >
            {(["status", "teams"] as const).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMode(m)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                    active
                      ? "bg-white text-slate-950 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="rounded-full bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200/80">
            Own team only
          </span>
        )}

        <Link
          href={
            detailHref ??
            (teamFilter !== "all"
              ? `/admin/teams/${teamFilter}`
              : "/admin/teams/team-haritha")
          }
          className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#234B84] ring-1 ring-slate-200/80 transition hover:bg-sky-50"
        >
          {detailLabel}
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
