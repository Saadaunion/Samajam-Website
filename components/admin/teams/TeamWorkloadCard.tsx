"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  ArrowRight,
  Edit3,
  Info,
  MoreHorizontal,
  Trash2,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import {
  getTeamColorHex,
  getTeamDotClass,
  type ManagedTeam,
  type TeamLeaderProfile,
} from "@/lib/teams-mock-data";

interface TeamWorkloadCardProps {
  team: ManagedTeam;
  leaders: TeamLeaderProfile[];
  studentCount: number;
  topStudent?: {
    name: string;
    attendancePct: number;
    rolesCount: number;
    avatarUrl?: string;
  };
  isSelected: boolean;
  onViewFullTeam: () => void;
  onEditTeam: () => void;
  onAssignLeaders: () => void;
  onAssignStudents: () => void;
  onDeleteTeam: () => void;
}

function statusDotColor(pct: number): string {
  if (pct >= 75) return "bg-emerald-500";
  if (pct >= 55) return "bg-amber-400";
  return "bg-rose-500";
}

export function TeamWorkloadCard({
  team,
  leaders,
  studentCount,
  topStudent,
  isSelected,
  onViewFullTeam,
  onEditTeam,
  onAssignLeaders,
  onAssignStudents,
  onDeleteTeam,
}: TeamWorkloadCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const stripePatternId = useId();

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  // Donut geometry matching the uploaded Team Workload card
  const size = 164;
  const center = size / 2;
  const strokeWidth = 18;
  const radius = center - strokeWidth / 2 - 4;
  const circumference = 2 * Math.PI * radius;
  const clampedPct = Math.max(0, Math.min(100, team.attendancePct));
  const arcLength = (clampedPct / 100) * circumference;

  // Build up to 4 rows for the mini-table (3 Team Leaders + Top Student)
  const miniRows = [
    ...leaders.slice(0, 3).map((l) => ({
      id: l.id,
      name: l.name,
      gradient: l.avatarGradient,
      avatarUrl: l.avatarUrl,
      pct: l.availabilityPct,
      count: l.tasksCount,
      isLeader: true,
    })),
    ...(topStudent
      ? [
          {
            id: `top-${team.id}`,
            name: topStudent.name.split(" (")[0],
            gradient: "from-slate-600 to-slate-800",
            avatarUrl: topStudent.avatarUrl,
            pct: topStudent.attendancePct,
            count: topStudent.rolesCount,
            isLeader: false,
          },
        ]
      : []),
  ];

  return (
    <article
      className={`flex flex-col justify-between rounded-[24px] bg-white p-6 transition ${
        isSelected
          ? "ring-2 ring-sky-400 shadow-lg shadow-blue-950/10"
          : "border border-white/80 shadow-sm shadow-blue-950/5"
      }`}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${getTeamDotClass(team.color)}`}
            style={{ backgroundColor: getTeamColorHex(team.color) }}
            aria-hidden="true"
          />
          <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
            {team.name}
          </h2>
          <span
            title={`${studentCount} active students · ${team.programmesHandled} programmes handled`}
            className="inline-flex items-center text-slate-400"
          >
            <Info className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            Rotation #{team.rotationOrder}
          </span>
          {leaders.length < 3 && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
              {leaders.length}/3 leaders
            </span>
          )}
        </div>

        {/* Overflow Action Button */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={`Actions for ${team.name}`}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-30 mt-1.5 w-48 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/12">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEditTeam();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Edit Team Info
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onAssignLeaders();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <UserPlus className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Assign 3 Leaders
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onAssignStudents();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <UsersRound className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Assign Students
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDeleteTeam();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                Delete Team
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Middle Body: Striped-Track Donut + Leader Mini-Table */}
      <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
        {/* Left: Hatched-Track Donut Ring */}
        <div className="flex flex-col items-center justify-center sm:col-span-5">
          <div className="relative flex items-center justify-center">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              role="img"
              aria-label={`${team.name} attendance ${clampedPct}%`}
            >
              <defs>
                <pattern
                  id={stripePatternId}
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="6" height="6" fill="#F1F5F9" />
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="6"
                    stroke="#CBD5E1"
                    strokeWidth="2.5"
                  />
                </pattern>
              </defs>

              {/* Striped Background Track */}
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={`url(#${stripePatternId})`}
                strokeWidth={strokeWidth}
              />

              {/* Vivid Blue Active Progress Arc */}
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#2563EB"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${arcLength} ${circumference}`}
                transform={`rotate(-145 ${center} ${center})`}
              />
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[26px] font-bold tracking-tight tabular-nums text-slate-900">
                {clampedPct}%
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Team Capacity
              </span>
            </div>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
            {studentCount} students · {team.programmesHandled} programmes
          </p>
        </div>

        {/* Right: Leaders & Top Student Mini-Table */}
        <div className="sm:col-span-7 sm:border-l sm:border-slate-100 sm:pl-5">
          <div className="grid grid-cols-12 pb-2 text-[11px] font-medium text-slate-400">
            <div className="col-span-6">Leader</div>
            <div className="col-span-4">Activity</div>
            <div className="col-span-2 text-right">Roles</div>
          </div>

          <div className="space-y-2.5">
            {miniRows.length === 0 ? (
              <p className="py-4 text-xs text-slate-400">
                No leaders assigned yet.
              </p>
            ) : (
              miniRows.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-12 items-center gap-1 text-xs"
                >
                  <div className="col-span-6 flex min-w-0 items-center gap-2">
                    <Avatar
                      name={row.name}
                      src={row.avatarUrl}
                      size="sm"
                      fallbackGradient={row.gradient}
                    />
                    <span className="truncate font-medium text-slate-800">
                      {row.name}
                    </span>
                  </div>

                  <div className="col-span-4 flex items-center gap-1.5 tabular-nums text-slate-700">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${statusDotColor(
                        row.pct
                      )}`}
                    />
                    <span className="font-medium">{row.pct}%</span>
                  </div>

                  <div className="col-span-2 text-right font-semibold tabular-nums text-slate-800">
                    {row.count}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Full-Width Button */}
      <button
        type="button"
        onClick={onViewFullTeam}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
      >
        <span>View Full Team</span>
        <ArrowRight className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
      </button>
    </article>
  );
}
