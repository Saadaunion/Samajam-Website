"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  Building2,
  CalendarCheck2,
  Check,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  Mic,
  TrendingUp,
  User,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import {
  AnalyticsTrendChartCard,
  type DynamicTrendPoint,
} from "@/components/admin/analytics/AnalyticsTrendChartCard";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import {
  ANALYTICS_TREND_DATA,
  REPORT_PRESETS,
  TEAM_META_LIST,
  computeClassEngagement,
  getTeamMetaMap,
  type AnalyticsTimeframe,
  type MonthlyTrendPoint,
  type ReportPreset,
  type ReportPresetId,
} from "@/lib/analytics-mock-data";
import { isAttendedStatus } from "@/lib/attendance-mock-data";
import { useAttendanceQuery } from "@/lib/hooks/useAttendance";
import { useCalendarQuery } from "@/lib/hooks/useCalendar";
import { useProgrammesQuery } from "@/lib/hooks/useProgrammes";
import { useStudentsQuery } from "@/lib/hooks/useStudents";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import { STUDENT_CLASSES } from "@/lib/students-mock-data";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";

type ReportViewTab = "presets" | "ledger" | "watchlist";

const TEAM_PROGRESS_DOTS = 48;

function downloadCsvFile(filename: string, headers: string[], rows: string[][]) {
  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AnalyticsReportsClient() {
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>("term");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [classFilter, setClassFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("2026-11-10");
  const [dateTo, setDateTo] = useState("2026-12-08");
  const [reportTab, setReportTab] = useState<ReportViewTab>("presets");
  const [participantTab, setParticipantTab] = useState<"students" | "classes">(
    "students"
  );
  const [previewPreset, setPreviewPreset] = useState<ReportPreset | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const reportCenterRef = useRef<HTMLElement>(null);

  const { data: studentsData, isLoading: isStudentsLoading } = useStudentsQuery();
  const { data: teamsData, isLoading: isTeamsLoading } = useTeamsQuery();
  const { data: attendanceSessions = [] } = useAttendanceQuery();
  const { data: programmesData = [] } = useProgrammesQuery();
  const { data: calendarEvents = [] } = useCalendarQuery();

  const dynamicTeams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);
  const dynamicLeaders = useMemo(
    () => teamsData?.leaders ?? [],
    [teamsData?.leaders]
  );

  const dynamicTeamMetaList = useMemo(() => {
    if (dynamicTeams.length === 0) return TEAM_META_LIST;
    return [...dynamicTeams]
      .sort((a, b) => a.rotationOrder - b.rotationOrder)
      .map((t) => ({
        id: t.id,
        name: t.name,
        shortName: t.shortName,
        dotClass: getTeamDotClass(t.color),
        barClass: getTeamDotClass(t.color),
        strokeHex: getTeamColorHex(t.color),
        avatarGradient: "from-sky-500 to-blue-600",
      }));
  }, [dynamicTeams]);

  const teamMetaMap = useMemo(() => {
    const base = getTeamMetaMap();
    for (const item of dynamicTeamMetaList) {
      base[item.id] = item;
    }
    return base;
  }, [dynamicTeamMetaList]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const trendPoints = useMemo<DynamicTrendPoint[]>(() => {
    if (attendanceSessions.length === 0) {
      if (dynamicTeams.length === 0) return ANALYTICS_TREND_DATA[timeframe];
      const overall =
        activeStudents.length > 0
          ? Math.round(
              activeStudents.reduce((s, st) => s + st.attendancePct, 0) /
                activeStudents.length
            )
          : Math.round(
              dynamicTeams.reduce((s, t) => s + t.attendancePct, 0) /
                dynamicTeams.length
            );
      const teamScores: Record<string, number> = {};
      for (const team of dynamicTeams) {
        const teamStudents = activeStudents.filter((s) => s.teamId === team.id);
        teamScores[team.id] =
          teamStudents.length > 0
            ? Math.round(
                teamStudents.reduce((s, st) => s + st.attendancePct, 0) /
                  teamStudents.length
              )
            : team.attendancePct;
      }
      return [
        {
          id: "live-snapshot",
          label: "Current",
          overall,
          "team-haritha": teamScores[dynamicTeams[0]?.id ?? ""] ?? overall,
          "team-neela": teamScores[dynamicTeams[1]?.id ?? ""] ?? overall,
          "team-surya": teamScores[dynamicTeams[2]?.id ?? ""] ?? overall,
          "team-aruna": teamScores[dynamicTeams[3]?.id ?? ""] ?? overall,
          teamScores,
          programmes: programmesData.length,
        },
      ];
    }
    const studentTeamById = new Map<string, string>(
      (studentsData ?? []).map((s) => [s.id, s.teamId])
    );
    const slice =
      timeframe === "quarter"
        ? attendanceSessions.slice(-3)
        : timeframe === "year"
          ? attendanceSessions
          : attendanceSessions.slice(-4);

    return slice.map((sess) => {
      const total = sess.records.length;
      const attended = sess.records.filter((r) =>
        isAttendedStatus(r.status)
      ).length;
      const overall = total > 0 ? Math.round((attended / total) * 100) : 0;

      const teamScores: Record<string, number> = {};
      for (const team of dynamicTeams) {
        const recs = sess.records.filter(
          (r) => studentTeamById.get(r.studentId) === team.id
        );
        if (recs.length === 0) {
          teamScores[team.id] = team.attendancePct;
        } else {
          const ok = recs.filter((r) => isAttendedStatus(r.status)).length;
          teamScores[team.id] = Math.round((ok / recs.length) * 100);
        }
      }

      const teamPct = (matchShort: string) => {
        const team = dynamicTeams.find(
          (t) => t.shortName.toLowerCase() === matchShort
        );
        return team ? (teamScores[team.id] ?? overall) : overall;
      };

      return {
        id: sess.id,
        label: sess.dateShort,
        overall,
        "team-haritha": teamPct("haritha"),
        "team-neela": teamPct("neela"),
        "team-surya": teamPct("surya"),
        "team-aruna": teamPct("aruna"),
        teamScores,
        programmes: 1,
      };
    });
  }, [
    attendanceSessions,
    studentsData,
    dynamicTeams,
    timeframe,
    programmesData.length,
  ]);

  const activeStudents = useMemo(
    () => (studentsData ?? []).filter((s) => s.active),
    [studentsData]
  );

  const filteredStudents = useMemo(() => {
    return activeStudents.filter((s) => {
      if (teamFilter !== "all" && s.teamId !== teamFilter) return false;
      if (classFilter !== "all" && s.className !== classFilter) return false;
      return true;
    });
  }, [activeStudents, teamFilter, classFilter]);

  const watchlistStudents = useMemo(
    () =>
      filteredStudents
        .filter((s) => s.attendancePct < 80)
        .sort((a, b) => a.attendancePct - b.attendancePct),
    [filteredStudents]
  );

  const topParticipants = useMemo(
    () =>
      [...filteredStudents]
        .sort(
          (a, b) =>
            b.rolesCount - a.rolesCount || b.attendancePct - a.attendancePct
        )
        .slice(0, 6),
    [filteredStudents]
  );

  const classEngagement = useMemo(
    () => computeClassEngagement(filteredStudents),
    [filteredStudents]
  );

  const teamPerformance = useMemo(() => {
    return [...dynamicTeams]
      .map((team) => {
        const meta = teamMetaMap[team.id] ?? {
          id: team.id,
          name: team.name,
          shortName: team.shortName,
          dotClass: getTeamDotClass(team.color),
          barClass: getTeamDotClass(team.color),
          strokeHex: getTeamColorHex(team.color),
          avatarGradient: "from-sky-500 to-blue-600",
        };
        const leaders = dynamicLeaders.filter((l) => l.teamId === team.id);
        const teamStudents = activeStudents.filter((s) => s.teamId === team.id);
        const rosterCount = teamStudents.length;
        const liveAttendancePct =
          rosterCount > 0
            ? Math.round(
                teamStudents.reduce((sum, s) => sum + s.attendancePct, 0) /
                  rosterCount
              )
            : team.attendancePct;
        const liveProgrammesHandled = programmesData.filter(
          (p) => p.teamId === team.id
        ).length;
        const enrichedTeam = {
          ...team,
          attendancePct: liveAttendancePct,
          programmesHandled:
            programmesData.length > 0
              ? liveProgrammesHandled
              : team.programmesHandled,
        };
        const statusLabel =
          liveAttendancePct >= 88
            ? "Exceeding"
            : liveAttendancePct >= 80
              ? "On Track"
              : "Needs Support";
        const statusCls =
          liveAttendancePct >= 88
            ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
            : liveAttendancePct >= 80
              ? "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200"
              : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200";
        return {
          team: enrichedTeam,
          meta,
          leaders,
          rosterCount,
          statusLabel,
          statusCls,
        };
      })
      .sort((a, b) => b.team.attendancePct - a.team.attendancePct);
  }, [dynamicTeams, dynamicLeaders, activeStudents, programmesData, teamMetaMap]);

  const kpiStats = useMemo(() => {
    const count = filteredStudents.length;
    const avgAtt =
      count > 0
        ? (
          filteredStudents.reduce((sum, s) => sum + s.attendancePct, 0) /
          count
        ).toFixed(1)
        : "0.0";
    const totalRoles = filteredStudents.reduce((s, st) => s + st.rolesCount, 0);
    const totalProgrammes =
      programmesData.length > 0
        ? (teamFilter === "all"
            ? programmesData.length
            : programmesData.filter((p) => p.teamId === teamFilter).length)
        : trendPoints.reduce((s, p) => s + p.programmes, 0);
    return {
      avgAtt,
      totalProgrammes,
      totalRoles,
      watchlistCount: watchlistStudents.length,
      studentCount: count,
    };
  }, [
    filteredStudents,
    programmesData,
    teamFilter,
    trendPoints,
    watchlistStudents.length,
  ]);

  const buildReportDataset = (
    presetId: ReportPresetId
  ): { filename: string; headers: string[]; rows: string[][] } => {
    if (presetId === "attendance-summary") {
      return {
        filename: `samajam-attendance-summary-${dateFrom}-to-${dateTo}.csv`,
        headers: [
          "Period",
          "Overall %",
          ...dynamicTeamMetaList.map((t) => `${t.shortName} %`),
          "Programmes",
        ],
        rows: trendPoints.map((pt) => [
          pt.label,
          `${pt.overall.toFixed(1)}%`,
          ...dynamicTeamMetaList.map(
            (t) => `${pt.teamScores?.[t.id] ?? pt.overall}%`
          ),
          String(pt.programmes),
        ]),
      };
    }

    if (presetId === "team-performance") {
      return {
        filename: `samajam-team-performance-${dateTo}.csv`,
        headers: [
          "Team",
          "Rotation Order",
          "Active Students",
          "Attendance %",
          "Programmes Handled",
          "Status",
        ],
        rows: teamPerformance.map((tp) => [
          tp.team.name,
          `#${tp.team.rotationOrder}`,
          String(tp.rosterCount),
          `${tp.team.attendancePct}%`,
          String(tp.team.programmesHandled),
          tp.statusLabel,
        ]),
      };
    }

    if (presetId === "watchlist") {
      return {
        filename: `samajam-watchlist-${dateTo}.csv`,
        headers: [
          "Admission No",
          "Student Name",
          "Team",
          "Class",
          "Attendance %",
          "Days Present",
          "Roles Held",
        ],
        rows: watchlistStudents.map((st) => [
          st.admissionNo,
          st.name,
          teamMetaMap[st.teamId]?.shortName ?? st.teamId,
          st.className,
          `${st.attendancePct}%`,
          `${st.daysPresent}/${st.totalDays}`,
          String(st.rolesCount),
        ]),
      };
    }

    if (presetId === "cycle-audit") {
      const scopedEvents = calendarEvents.filter((ev) => {
        if (dateFrom && ev.date < dateFrom) return false;
        if (dateTo && ev.date > dateTo) return false;
        if (teamFilter !== "all" && ev.teamId && ev.teamId !== teamFilter)
          return false;
        return true;
      });
      return {
        filename: `samajam-cycle-audit-${dateFrom}-to-${dateTo}.csv`,
        headers: [
          "Date",
          "Seq #",
          "Type",
          "Team",
          "Programme Title",
          "Status",
          "Roles",
        ],
        rows: scopedEvents.map((ev) => [
          ev.date,
          `#${ev.sequenceNo}`,
          ev.type,
          ev.teamId ? teamMetaMap[ev.teamId]?.shortName ?? ev.teamId : "General",
          ev.title,
          ev.status,
          String(ev.rolesCount),
        ]),
      };
    }

    // student-ledger default
    return {
      filename: `samajam-student-ledger-${dateTo}.csv`,
      headers: [
        "Admission No",
        "Student Name",
        "Team",
        "Class",
        "Attendance %",
        "Days Present",
        "Roles Held",
      ],
      rows: filteredStudents.map((st) => [
        st.admissionNo,
        st.name,
        teamMetaMap[st.teamId]?.shortName ?? st.teamId,
        st.className,
        `${st.attendancePct}%`,
        `${st.daysPresent}/${st.totalDays}`,
        String(st.rolesCount),
      ]),
    };
  };

  const handleDownloadPreset = (preset: ReportPreset) => {
    const data = buildReportDataset(preset.id);
    downloadCsvFile(data.filename, data.headers, data.rows);
    showToast(`Exported ${preset.title} (${data.rows.length} rows)`);
  };

  const handleDownloadExecutiveReport = () => {
    const data = buildReportDataset("attendance-summary");
    downloadCsvFile(data.filename, data.headers, data.rows);
    showToast("Downloaded Executive Analytics CSV");
  };

  const handleExportCurrentTab = () => {
    if (reportTab === "watchlist") {
      const data = buildReportDataset("watchlist");
      downloadCsvFile(data.filename, data.headers, data.rows);
      showToast(`Exported Watchlist (${data.rows.length} rows)`);
      return;
    }
    const data = buildReportDataset("student-ledger");
    downloadCsvFile(data.filename, data.headers, data.rows);
    showToast(`Exported Student Ledger (${data.rows.length} rows)`);
  };

  const getPresetRowCount = (presetId: ReportPresetId) =>
    buildReportDataset(presetId).rows.length;

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/admin/analytics");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
      showToast("Copied /admin/analytics");
    } catch {
      showToast("Route: /admin/analytics");
    }
  };

  const roleParticipationMix = useMemo(() => {
    const scopedProgrammes =
      teamFilter === "all"
        ? programmesData
        : programmesData.filter((p) => p.teamId === teamFilter);
    const allRoles = scopedProgrammes.flatMap((p) => p.roles ?? []);
    const counts = new Map<string, number>();
    for (const r of allRoles) {
      counts.set(r.role, (counts.get(r.role) ?? 0) + 1);
    }
    const defs = [
      {
        id: "speaker",
        role: "Speaker",
        sub: "Main talks & recitations",
        dotClass: "bg-[#2563EB]",
        barClass: "bg-[#2563EB]",
      },
      {
        id: "anchor",
        role: "Anchor",
        sub: "Stage hosting",
        dotClass: "bg-sky-500",
        barClass: "bg-sky-500",
      },
      {
        id: "chair",
        role: "Chair",
        sub: "Session presidium",
        dotClass: "bg-emerald-500",
        barClass: "bg-emerald-500",
      },
      {
        id: "inaugurator",
        role: "Inaugurator",
        sub: "Opening & prayer",
        dotClass: "bg-amber-400",
        barClass: "bg-amber-400",
      },
      {
        id: "vote-of-thanks",
        role: "Vote of Thanks",
        sub: "Closing & setup",
        dotClass: "bg-rose-400",
        barClass: "bg-rose-400",
      },
    ];
    const knownRoles = new Set(defs.map((d) => d.role));
    const extraPalette = [
      { dotClass: "bg-indigo-500", barClass: "bg-indigo-500" },
      { dotClass: "bg-teal-500", barClass: "bg-teal-500" },
      { dotClass: "bg-purple-500", barClass: "bg-purple-500" },
      { dotClass: "bg-cyan-500", barClass: "bg-cyan-500" },
    ];
    const extraRoles = Array.from(counts.keys())
      .filter((r) => !knownRoles.has(r))
      .map((roleName, idx) => ({
        id: roleName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        role: roleName,
        sub: "Custom stage role",
        ...extraPalette[idx % extraPalette.length],
      }));
    const allDefs = [...defs, ...extraRoles];
    const total = Math.max(1, allRoles.length);
    return allDefs.map((d) => {
      const count = counts.get(d.role) ?? 0;
      return {
        ...d,
        count,
        pct: allRoles.length > 0 ? Math.round((count / total) * 100) : 0,
      };
    });
  }, [programmesData, teamFilter]);

  const roleCoveragePct = useMemo(() => {
    if (filteredStudents.length === 0) return 0;
    const withRoles = filteredStudents.filter((s) => s.rolesCount > 0).length;
    return Math.round((withRoles / filteredStudents.length) * 100);
  }, [filteredStudents]);

  const ledgerRows =
    reportTab === "watchlist" ? watchlistStudents : filteredStudents;
  const totalMixRoles = roleParticipationMix.reduce((s, r) => s + r.count, 0);

  return (
    <AdminShell
      activeNavId="analytics"
      selectedTeamId={teamFilter}
      onSelectTeam={setTeamFilter}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Hero Strip */}
      <section className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">


          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Analytics &amp; Reports
          </h1>
          <p className="mt-2 max-w-xl text-sm text-sky-100/90">
            Track Samajam attendance trajectories, compare rotating team
            performance, and build instant CSV reports across Term 2.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {/* Frosted Timeframe Toggle */}
            <div
              role="group"
              aria-label="Analytics timeframe"
              className="inline-flex items-center rounded-full bg-white/15 p-1 backdrop-blur-md ring-1 ring-white/20"
            >
              {(
                [
                  { id: "term", label: "Term 2" },
                  { id: "quarter", label: "Quarter" },
                  { id: "year", label: "Full Year" },
                ] as const
              ).map((opt) => {
                const active = timeframe === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTimeframe(opt.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${active
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-white/85 hover:text-white"
                      }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <CustomSelect
              ariaLabel="Filter analytics by team"
              size="md"
              rounded="full"
              value={teamFilter}
              onChange={setTeamFilter}
              className="w-44"
              options={[
                { value: "all", label: "All Teams" },
                ...dynamicTeamMetaList.map((t) => ({
                  value: t.id,
                  label: t.name,
                  dotClass: t.dotClass,
                })),
              ]}
            />

            <button
              type="button"
              onClick={handleDownloadExecutiveReport}
              className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
            >
              <Download className="h-4 w-4 text-sky-300" aria-hidden="true" />
              Download Executive Report
            </button>
          </div>
        </div>

        {/* Right 3-Layer Stacked Frosted Glass Hero Card */}
        {/* <div className="flex lg:col-span-5 lg:justify-end">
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
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-white/95">
                  SAMAJAM HEALTH INDEX
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white ring-1 ring-white/20">
                  {teamFilter === "all"
                    ? "All 4 Teams"
                    : teamMetaMap[teamFilter]?.name ?? "Team"}
                </span>
              </div>

              <div className="my-4 text-center">
                <p className="font-sans text-[34px] font-semibold tracking-tight tabular-nums text-white sm:text-[38px]">
                  {kpiStats.avgAtt}%
                </p>
                <p className="mt-0.5 text-xs font-medium text-white/85 tabular-nums">
                  Across {kpiStats.studentCount} active students ·{" "}
                  {kpiStats.totalRoles} stage roles
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Target benchmark 85.0%
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  <TrendingUp className="h-3 w-3" aria-hidden="true" />
                  +3.4% Term 2 momentum
                </span>
              </div>
            </div>
          </div>
        </div> */}
      </section>

      {/* 4 Executive KPI Cards */}
      <section className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-[22px] border border-white/80 bg-white p-5 shadow-lg shadow-blue-950/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Average Attendance
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-[#234B84]">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
            {kpiStats.avgAtt}%
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-600">
            +2.8% vs previous cycle
          </p>
        </article>

        <article className="rounded-[22px] border border-white/80 bg-white p-5 shadow-lg shadow-blue-950/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Programmes Completed
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
            {kpiStats.totalProgrammes} Tuesdays
          </p>
          <p className="mt-1 text-xs text-slate-500">
            2 General → 1 Team cadence
          </p>
        </article>

        <article className="rounded-[22px] border border-white/80 bg-white p-5 shadow-lg shadow-blue-950/5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Stage Roles Held
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Mic className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
            {kpiStats.totalRoles}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Speeches, anchoring &amp; chairs
          </p>
        </article>

        <button
          type="button"
          onClick={() => {
            setReportTab("watchlist");
            reportCenterRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
          className="rounded-[22px] border border-white/80 bg-white p-5 text-left shadow-lg shadow-blue-950/5 transition hover:border-amber-300 hover:shadow-xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Watchlist (&lt;80%)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
            {kpiStats.watchlistCount} student(s)
          </p>
          <p className="mt-1 text-xs font-semibold text-amber-700">
            Click to view in Report Center →
          </p>
        </button>
      </section>

      {/* Primary Bento Row: Multi-Team Trend Chart + Participation & Role Mix */}
      <section className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <AnalyticsTrendChartCard
          points={trendPoints}
          teams={dynamicTeamMetaList}
          timeframe={timeframe}
          onTimeframeChange={setTimeframe}
          teamFilter={teamFilter}
          onSelectTeam={setTeamFilter}
        />

        {/* Participation & Role Mix Card (Segmented Capsule Design) */}
        <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10 lg:col-span-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#234B84] ring-1 ring-sky-100">
                <Award className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                Participation Mix
              </h2>
            </div>

            <div className="mt-5 flex items-baseline gap-2.5">
              <span className="text-[38px] font-semibold leading-none tracking-tight tabular-nums text-slate-950">
                {totalMixRoles}
              </span>
              <span className="text-sm font-medium text-slate-500">
                stage roles filled
              </span>
            </div>

            {/* Segmented Capsule Bar */}
            <div className="mt-5 flex h-2.5 w-full items-center gap-1.5">
              {roleParticipationMix.map((item) => (
                <div
                  key={item.id}
                  title={`${item.role}: ${item.count} (${item.pct}%)`}
                  style={{ flexGrow: Math.max(1, item.count), minWidth: "10px" }}
                  className={`h-full rounded-full ${item.barClass}`}
                />
              ))}
            </div>

            {/* 5-Row Legend */}
            <div className="mt-5 space-y-2">
              {roleParticipationMix.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl px-2 py-1 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dotClass}`}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-slate-700">
                      {item.role}{" "}
                      <span className="text-xs text-slate-400">· {item.sub}</span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-baseline gap-2.5 tabular-nums">
                    <span className="font-semibold text-slate-900">
                      {item.count}
                    </span>
                    <span className="w-8 text-right text-xs font-medium text-slate-400">
                      {item.pct}%
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-sky-50/75 px-3.5 py-2.5 text-xs font-medium text-[#234B84] ring-1 ring-sky-200/70">
            {roleCoveragePct}% of {teamFilter === "all" ? "active" : "team"}{" "}
            students took at least one stage role.
          </div>
        </article>
      </section>

      {/* Secondary Bento Row: Team Comparison + Top Participants / By Class */}
      <section className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Team Performance Comparison Card */}
        <article className="rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10 lg:col-span-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                Team Performance Comparison
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Click a team card to scope analytics and report tables
              </p>
            </div>
            {teamFilter !== "all" && (
              <button
                type="button"
                onClick={() => setTeamFilter("all")}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Show All Teams
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            {isTeamsLoading || isStudentsLoading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 w-full animate-pulse rounded-2xl border border-slate-200/70 bg-slate-100/70"
                />
              ))
            ) : teamPerformance.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No teams found yet.
              </p>
            ) : (
              teamPerformance.map(
              ({ team, meta, leaders, rosterCount, statusLabel, statusCls }) => {
                const selected = teamFilter === team.id;
                const filledDots = Math.round(
                  (team.attendancePct / 100) * TEAM_PROGRESS_DOTS
                );
                return (
                  <button
                    key={team.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setTeamFilter((prev) =>
                        prev === team.id ? "all" : team.id
                      )
                    }
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${selected
                      ? "border-slate-900 bg-slate-50 ring-2 ring-slate-900/10"
                      : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                      }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-semibold text-slate-900">
                          {team.name}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {rosterCount} students · {team.programmesHandled}{" "}
                          programmes
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="flex -space-x-1.5" aria-hidden="true">
                          {leaders.slice(0, 3).map((ldr) => (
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
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusCls}`}
                        >
                          {statusLabel}
                        </span>
                        <span className="text-sm font-semibold tabular-nums text-slate-900">
                          {team.attendancePct}%
                        </span>
                      </div>
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={team.attendancePct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${team.name} attendance ${team.attendancePct}%`}
                      className="mt-3 flex w-full items-center justify-between gap-0.5 overflow-hidden"
                    >
                      {Array.from({ length: TEAM_PROGRESS_DOTS }).map(
                        (_, dotIdx) => (
                          <span
                            key={dotIdx}
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300 sm:h-2 sm:w-2 ${dotIdx < filledDots
                              ? meta.barClass
                              : "bg-slate-200/80"
                              }`}
                          />
                        )
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </article>

        {/* Top Participants & Class Engagement Card */}
        <article className="rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                {participantTab === "students"
                  ? "Top Participating Students"
                  : "Class Engagement Breakdown"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {participantTab === "students"
                  ? "Ranked by stage roles held and Term 2 attendance"
                  : "Average attendance & role totals from Class 5 to Class 9"}
              </p>
            </div>

            <div
              role="group"
              aria-label="Participant view toggle"
              className="inline-flex items-center rounded-full bg-slate-100 p-1"
            >
              <button
                type="button"
                aria-pressed={participantTab === "students"}
                onClick={() => setParticipantTab("students")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${participantTab === "students"
                  ? "bg-white text-slate-950 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
                  }`}
              >
                Top Participants
              </button>
              <button
                type="button"
                aria-pressed={participantTab === "classes"}
                onClick={() => setParticipantTab("classes")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${participantTab === "classes"
                  ? "bg-white text-slate-950 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
                  }`}
              >
                By Class
              </button>
            </div>
          </div>

          {participantTab === "students" ? (
            <div className="mt-4 divide-y divide-slate-100">
              {topParticipants.map((st, idx) => {
                const meta = teamMetaMap[st.teamId];
                return (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-5 shrink-0 font-mono text-xs font-semibold text-slate-400">
                        #{idx + 1}
                      </span>
                      <Avatar
                        name={st.name}
                        src={st.avatarUrl}
                        size="sm"
                        fallbackGradient={
                          meta?.avatarGradient ?? "from-sky-500 to-blue-600"
                        }
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {st.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {st.admissionNo} · {st.className}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 tabular-nums">
                      <span className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 sm:inline-flex">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${meta?.dotClass ?? "bg-slate-400"
                            }`}
                          aria-hidden="true"
                        />
                        {meta?.shortName ?? "Team"}
                      </span>
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-[#234B84]">
                        {st.rolesCount} roles
                      </span>
                      <span className="w-10 text-right text-sm font-semibold text-slate-900">
                        {st.attendancePct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {classEngagement.map((row) => (
                <div
                  key={row.className}
                  className="rounded-2xl border border-slate-200/75 bg-slate-50/50 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">
                      {row.className}{" "}
                      <span className="font-normal text-slate-500">
                        · {row.studentCount} active student(s)
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      {row.avgAttendancePct}% avg ·{" "}
                      <span className="text-[#234B84]">
                        {row.totalRoles} roles
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#234B84] to-[#4BA5E2]"
                      style={{ width: `${Math.max(4, row.avgAttendancePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      {/* Main Card: Report Center & Export Builder */}
      <section
        ref={reportCenterRef}
        className="mt-6 min-h-[460px] overflow-visible rounded-[24px] border border-white/80 bg-white pb-6 shadow-xl shadow-blue-950/10"
      >
        {/* Breadcrumb Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Admin</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>Analytics</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span className="font-mono font-medium text-slate-800">
              /reports-center
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              aria-label="Copy analytics route path"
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

          <button
            type="button"
            onClick={handleExportCurrentTab}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            Export Current View CSV
          </button>
        </div>

        {/* Title & Subtitle */}
        <div className="px-5 pt-6 pb-4 sm:px-7">
          <div className="flex items-center gap-2">
            <h2
              id="reports-center-title"
              className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[26px]"
            >
              Report Center &amp; CSV Builder
            </h2>
            <BadgeCheck
              className="h-5 w-5 fill-[#2563EB] text-white"
              aria-label="Export Ready"
            />
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Filter by date window, team, or class and preview or export any
            Samajam report as CSV.
          </p>
        </div>

        {/* Tabs & Filter Controls */}
        <div className="px-5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* View Tabs */}
            <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-slate-100/80 p-1">
              {(
                [
                  {
                    id: "presets",
                    label: "Report Presets",
                    count: REPORT_PRESETS.length,
                  },
                  {
                    id: "ledger",
                    label: "Student Ledger",
                    count: filteredStudents.length,
                  },
                  {
                    id: "watchlist",
                    label: "Watchlist (<80%)",
                    count: watchlistStudents.length,
                  },
                ] as const
              ).map((tab) => {
                const active = reportTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setReportTab(tab.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${active
                      ? "bg-white font-semibold text-slate-950 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    {tab.label}{" "}
                    <span className="ml-1 text-[11px] text-slate-400">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Filter Inputs: From Date, To Date, Team, Class */}
            <div className="flex flex-wrap items-center gap-2">
              <CustomDatePicker
                ariaLabel="Report start date"
                size="sm"
                rounded="full"
                value={dateFrom}
                onChange={setDateFrom}
                highlightTuesdays
                className="w-36"
              />
              <span className="text-xs text-slate-400">to</span>
              <CustomDatePicker
                ariaLabel="Report end date"
                size="sm"
                rounded="full"
                value={dateTo}
                onChange={setDateTo}
                highlightTuesdays
                className="w-36"
              />

              <CustomSelect
                ariaLabel="Filter report by team"
                size="sm"
                rounded="full"
                value={teamFilter}
                onChange={setTeamFilter}
                className="w-36"
                options={[
                  { value: "all", label: "All Teams" },
                  ...dynamicTeamMetaList.map((t) => ({
                    value: t.id,
                    label: t.shortName,
                    dotClass: t.dotClass,
                  })),
                ]}
              />

              <CustomSelect
                ariaLabel="Filter report by class"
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

          {/* Tab Content */}
          {reportTab === "presets" ? (
            <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200/90">
              {REPORT_PRESETS.map((preset) => {
                const count = getPresetRowCount(preset.id);
                return (
                  <div
                    key={preset.id}
                    className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#234B84]">
                        <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-slate-900">
                            {preset.title}
                          </h3>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                            {preset.format}
                          </span>
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-[#234B84]">
                            {count} row(s)
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {preset.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-[11px] text-slate-400 md:inline">
                        {preset.updatedLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewPreset(preset)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadPreset(preset)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                      >
                        <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                        Download CSV
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="reports-center-title"
              className="table-wrapper mt-4 rounded-2xl border border-slate-200/90"
            >
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-slate-50/90 text-xs font-medium text-slate-500">
                  <tr>
                    <th
                      scope="col"
                      className="w-28 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                    >
                      Admission No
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
                        <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>Team</span>
                      </div>
                    </th>
                    <th
                      scope="col"
                      className="min-w-28 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                    >
                      <div className="flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>Class</span>
                      </div>
                    </th>
                    <th
                      scope="col"
                      className="min-w-36 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                    >
                      Attendance %
                    </th>
                    <th
                      scope="col"
                      className="min-w-28 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                    >
                      Stage Roles
                    </th>
                    <th
                      scope="col"
                      className="min-w-32 border-b border-slate-200/80 px-4 py-3 text-right font-medium"
                    >
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                  {ledgerRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-10 text-center text-sm text-slate-500"
                      >
                        No students match the selected team/class filter.
                      </td>
                    </tr>
                  ) : (
                    ledgerRows.map((st) => {
                      const meta = teamMetaMap[st.teamId];
                      const isWatch = st.attendancePct < 80;
                      return (
                        <tr key={st.id} className="hover:bg-slate-50/70">
                          <td className="border-r border-slate-100 px-4 py-3 font-mono text-xs font-medium text-slate-600 tabular-nums">
                            {st.admissionNo}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <Avatar
                                name={st.name}
                                src={st.avatarUrl}
                                size="sm"
                                fallbackGradient={
                                  meta?.avatarGradient ??
                                  "from-sky-500 to-blue-600"
                                }
                              />
                              <span className="font-medium text-slate-900">
                                {st.name}
                              </span>
                            </div>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                              <span
                                className={`h-2 w-2 rounded-full ${meta?.dotClass ?? "bg-slate-400"
                                  }`}
                                aria-hidden="true"
                              />
                              {meta?.shortName ?? "Team"}
                            </span>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 text-slate-600">
                            {st.className}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 tabular-nums">
                            <span className="font-semibold text-slate-900">
                              {st.attendancePct}%
                            </span>{" "}
                            <span className="text-xs text-slate-400">
                              ({st.daysPresent}/{st.totalDays})
                            </span>
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 font-medium tabular-nums text-slate-700">
                            {st.rolesCount} roles
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${isWatch
                                ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
                                : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                                }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${isWatch ? "bg-amber-500" : "bg-emerald-500"
                                  }`}
                                aria-hidden="true"
                              />
                              {isWatch ? "Needs Follow-up" : "On Track"}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Live Report Preview Modal */}
      <AdminModal
        open={Boolean(previewPreset)}
        onClose={() => setPreviewPreset(null)}
        title={previewPreset?.title ?? "Report Preview"}
        subtitle={`${previewPreset?.description ?? ""} (${dateFrom} → ${dateTo})`}
        size="lg"
      >
        {previewPreset &&
          (() => {
            const dataset = buildReportDataset(previewPreset.id);
            return (
              <div className="space-y-4">
                <div className="table-wrapper max-h-72 overflow-y-auto rounded-2xl border border-slate-200/90">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        {dataset.headers.map((h) => (
                          <th
                            key={h}
                            scope="col"
                            className="border-b border-r border-slate-200/80 px-3 py-2 font-semibold last:border-r-0"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {dataset.rows.slice(0, 12).map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="border-r border-slate-100 px-3 py-2 text-slate-700 last:border-r-0"
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Showing {Math.min(12, dataset.rows.length)} of{" "}
                    {dataset.rows.length} row(s)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewPreset(null)}
                      className="rounded-full border border-slate-200 px-4 py-1.5 font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleDownloadPreset(previewPreset);
                        setPreviewPreset(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-1.5 font-semibold text-white hover:bg-slate-800"
                    >
                      <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                      Download CSV
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
      </AdminModal>
    </AdminShell>
  );
}
