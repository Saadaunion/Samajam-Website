"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Download,
  Droplets,
  Leaf,
  PlusCircle,
  Sparkles,
  Sun,
  UserPlus,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import {
  AttendanceForecastSection,
  type AttendanceForecastConfig,
} from "@/components/admin/attendance/AttendanceForecastSection";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import {
  CYCLE_CURVE_POINTS,
  TERM_ATTENDANCE_BARS,
  YEARLY_ATTENDANCE_BARS,
  type AdminTeamCard,
  type RecentActivityRecord,
  type UpcomingProgrammeItem,
} from "@/lib/admin-mock-data";
import { isAttendedStatus } from "@/lib/attendance-mock-data";
import { useAttendanceQuery } from "@/lib/hooks/useAttendance";
import { useCalendarQuery } from "@/lib/hooks/useCalendar";
import {
  useCreateProgrammeMutation,
  useProgrammesQuery,
} from "@/lib/hooks/useProgrammes";
import {
  useCreateStudentMutation,
  useStudentsQuery,
} from "@/lib/hooks/useStudents";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import { useTodosQuery } from "@/lib/hooks/useTodos";
import { STUDENT_CLASSES } from "@/lib/students-mock-data";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";

function TeamIcon({ icon }: { icon: AdminTeamCard["icon"] }) {
  switch (icon) {
    case "leaf":
      return <Leaf className="h-4 w-4 text-slate-600" aria-hidden="true" />;
    case "droplets":
      return <Droplets className="h-4 w-4 text-slate-600" aria-hidden="true" />;
    case "sun":
      return <Sun className="h-4 w-4 text-slate-600" aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className="h-4 w-4 text-slate-600" aria-hidden="true" />;
  }
}

export function AdminOverviewClient() {
  const { data: teamsData, isLoading: isTeamsLoading } = useTeamsQuery();
  const { data: students = [], isLoading: isStudentsLoading } = useStudentsQuery();
  const { data: programmes = [], isLoading: isProgrammesLoading } = useProgrammesQuery();
  const { data: attendanceSessions = [], isLoading: isAttendanceLoading } =
    useAttendanceQuery();
  const { data: calendarEvents = [] } = useCalendarQuery();
  const { data: todos = [] } = useTodosQuery();
  const createProgrammeMutation = useCreateProgrammeMutation();
  const createStudentMutation = useCreateStudentMutation();

  const teams = useMemo<AdminTeamCard[]>(() => {
    const liveTeams = teamsData?.teams ?? [];
    return [...liveTeams]
      .sort((a, b) => a.rotationOrder - b.rotationOrder)
      .map((t) => {
        const teamStudents = students.filter(
          (s) => s.active && s.teamId === t.id
        );
        const total = teamStudents.length;
        const pct =
          total > 0
            ? Math.round(
                teamStudents.reduce((acc, s) => acc + s.attendancePct, 0) / total
              )
            : t.attendancePct;
        const present = Math.round((total * pct) / 100);
        const icon: AdminTeamCard["icon"] =
          t.color === "emerald"
            ? "leaf"
            : t.color === "sky"
              ? "droplets"
              : t.color === "amber"
                ? "sun"
                : "sparkles";
        return {
          id: t.id,
          name: t.name,
          subtitle: t.shortName,
          rotationOrder: t.rotationOrder,
          present,
          total,
          statusTone: pct >= 75 ? "good" : "warn",
          statusNote: `${pct}% attendance`,
          icon,
        };
      });
  }, [teamsData?.teams, students]);

  const upcoming = useMemo<UpcomingProgrammeItem[]>(() => {
    const planned = programmes.filter((p) => p.status === "planned");
    const list = (planned.length > 0 ? planned : programmes).slice(0, 4);
    return list.map((p) => ({
      id: p.id,
      title: p.title,
      dateLabel: `${p.dateDisplay} · #${p.sequenceNo}`,
      badge:
        p.type === "special"
          ? "Special"
          : p.type === "team"
            ? "Team Rotation"
            : "Planned",
      rightPrimary:
        p.type === "team"
          ? `${p.roles.length} roles assigned`
          : `${students.filter((s) => s.active).length} students`,
      type: p.type,
    }));
  }, [programmes, students]);

  const [localActivities, setLocalActivities] = useState<RecentActivityRecord[]>(
    []
  );

  const activities = useMemo<RecentActivityRecord[]>(() => {
    const derived: RecentActivityRecord[] = [
      ...programmes.slice(0, 2).map((p) => ({
        id: `act-prog-${p.id}`,
        actor: "Samajam Schedule",
        action: p.status === "done" ? "Completed programme" : "Planned Tuesday slot",
        detail: `${p.title} (${p.dateDisplay})`,
        timeAgo: p.status === "done" ? "Recorded" : "Upcoming",
      })),
      ...todos.slice(0, 2).map((td) => ({
        id: `act-todo-${td.id}`,
        actor: "Coordinator Checklist",
        action: "Active task",
        detail: `${td.title} (${td.subtasks.filter((s) => s.done).length}/${td.subtasks.length} steps)`,
        timeAgo: td.dueLabel,
      })),
    ];
    return [...localActivities, ...derived].slice(0, 5);
  }, [localActivities, programmes, todos]);

  const [timeframe, setTimeframe] = useState<"yearly" | "term2">("yearly");
  const [selectedBarIdx, setSelectedBarIdx] = useState<number>(27);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState("all");

  // Schedule Programme Modal state
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [progTitle, setProgTitle] = useState("");
  const [progDate, setProgDate] = useState("2026-12-29");
  const [progType, setProgType] = useState<"general" | "team" | "special">(
    "team"
  );

  // Add Student Modal state
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [studentAdmNo, setStudentAdmNo] = useState("KS-301");
  const [studentClass, setStudentClass] = useState<string>(STUDENT_CLASSES[0]);
  const [studentTeamId, setStudentTeamId] = useState("");

  useEffect(() => {
    if (!studentTeamId && teams.length > 0) {
      setStudentTeamId(teams[0].id);
    }
  }, [studentTeamId, teams]);

  const showToastMessage = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const totalPresent = useMemo(
    () => teams.reduce((sum, t) => sum + t.present, 0),
    [teams]
  );
  const totalStudents = useMemo(
    () => teams.reduce((sum, t) => sum + t.total, 0),
    [teams]
  );
  const overallPct =
    totalStudents > 0 ? Math.round((totalPresent / totalStudents) * 100) : 0;

  const bars = useMemo<
    {
      id: string;
      dateLabel: string;
      programme: string;
      present: number;
      total: number;
      pct: number;
    }[]
  >(() => {
    if (attendanceSessions.length > 0) {
      const ordered = [...attendanceSessions].sort(
        (a, b) => a.sequenceNo - b.sequenceNo || a.date.localeCompare(b.date)
      );
      const sliced = timeframe === "term2" ? ordered.slice(-8) : ordered;
      return sliced.map((sess) => {
        const total =
          sess.records.length > 0
            ? sess.records.length
            : Math.max(1, totalStudents);
        const present = sess.records.filter((r) =>
          isAttendedStatus(r.status)
        ).length;
        const pct = total > 0 ? Math.round((present / total) * 100) : 0;
        return {
          id: sess.id,
          dateLabel: sess.dateShort || sess.date,
          programme: sess.title,
          present,
          total,
          pct,
        };
      });
    }

    const source =
      calendarEvents.length > 0
        ? calendarEvents
        : programmes.map((p) => ({
            id: p.id,
            date: p.date,
            title: p.title,
            status: p.status,
            attendanceCount: undefined as number | undefined,
          }));

    if (source.length === 0) {
      return [];
    }

    const activeTotal = Math.max(1, totalStudents);
    const sliced = timeframe === "term2" ? source.slice(-8) : source;
    return sliced.map((ev) => {
      const pct =
        typeof ev.attendanceCount === "number"
          ? Math.max(0, Math.min(100, ev.attendanceCount))
          : overallPct;
      const present = Math.round((activeTotal * pct) / 100);
      return {
        id: ev.id,
        dateLabel: ev.date,
        programme: ev.title,
        present,
        total: activeTotal,
        pct,
      };
    });
  }, [
    attendanceSessions,
    calendarEvents,
    programmes,
    timeframe,
    totalStudents,
    overallPct,
  ]);

  const yAxisMax = useMemo(() => {
    const maxVal = Math.max(totalStudents, ...bars.map((b) => b.present), 20);
    return Math.ceil(maxVal / 10) * 10;
  }, [totalStudents, bars]);

  const cycleGoalStats = useMemo(() => {
    const source = calendarEvents.length > 0 ? calendarEvents : programmes;
    const total = source.length;
    const completed = source.filter((item) => item.status === "done").length;

    const pointsSource = bars.slice(-6);
    const pts =
      pointsSource.length >= 2
        ? pointsSource.map((b, i) => {
            const x = 10 + (i / (pointsSource.length - 1)) * 202;
            const y = 78 - (Math.max(0, Math.min(100, b.pct)) / 100) * 62;
            return { cx: Math.round(x), cy: Math.round(y), label: b.programme };
          })
        : [
            { cx: 10, cy: 72, label: "1" },
            { cx: 55, cy: 44, label: "2" },
            { cx: 98, cy: 56, label: "3" },
            { cx: 142, cy: 36, label: "4" },
            { cx: 185, cy: 16, label: "5" },
            { cx: 212, cy: 20, label: "6" },
          ];

    const lineD = pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.cx} ${p.cy}`)
      .join(" ");
    const areaD = `${lineD} L ${pts[pts.length - 1].cx} 88 L ${pts[0].cx} 88 Z`;

    return { completed, total, pts, lineD, areaD };
  }, [calendarEvents, programmes, bars]);

  const forecastConfig = useMemo<AttendanceForecastConfig>(() => {
    const denom = Math.max(1, totalStudents);
    const targetPct = Math.max(1, overallPct || 85);
    const activeRowsBase = Math.max(3, Math.min(11, Math.round((targetPct / 100) * 11)));
    const buildCols = (len: number) =>
      Array.from({ length: len }, (_, idx) => {
        if (idx < len - 6) return activeRowsBase;
        return Math.max(3, activeRowsBase - Math.floor((idx - (len - 6)) / 2));
      });

    const firstDate = bars[0]?.dateLabel ?? "Term Start";
    const lastDate = bars[bars.length - 1]?.dateLabel ?? "Upcoming";
    const midDate =
      bars[Math.floor(bars.length / 2)]?.dateLabel ?? "Current Cycle";

    return {
      totalCount: denom,
      data: {
        term: {
          label: "Term",
          headline: String(totalPresent),
          denominator: `/ ${totalStudents}`,
          deltaText: `${overallPct}% live team average`,
          targetPill: `Term Target Achieved ${targetPct}%`,
          projectedPill: `${cycleGoalStats.completed}/${cycleGoalStats.total} Slots Completed`,
          splitCol: 38,
          startLabel: firstDate,
          midLabel: midDate,
          endLabel: lastDate,
          columnHeights: buildCols(41),
        },
        month: {
          label: "Month",
          headline: String(totalPresent),
          denominator: `/ ${totalStudents}`,
          deltaText: `${bars.length} scheduled sessions`,
          targetPill: `Monthly Target Achieved ${targetPct}%`,
          projectedPill: `Live Synced Forecast`,
          splitCol: 42,
          startLabel: firstDate,
          midLabel: midDate,
          endLabel: lastDate,
          columnHeights: buildCols(44),
        },
        quarter: {
          label: "Quarter",
          headline: String(totalPresent),
          denominator: `/ ${totalStudents}`,
          deltaText: `${teams.length} active teams`,
          targetPill: `Quarter Target Achieved ${targetPct}%`,
          projectedPill: `Projected Participation ${Math.min(100, targetPct + 4)}%`,
          splitCol: 35,
          startLabel: firstDate,
          midLabel: midDate,
          endLabel: lastDate,
          columnHeights: buildCols(37),
        },
      },
    };
  }, [totalStudents, totalPresent, overallPct, bars, cycleGoalStats, teams.length]);

  const safeSelectedIdx = Math.min(selectedBarIdx, bars.length - 1);
  const activeBar = bars[safeSelectedIdx];

  const avgTermPct = useMemo(() => {
    if (bars.length === 0) return "0.0";
    const sum = bars.reduce((acc, b) => acc + b.pct, 0);
    return (sum / bars.length).toFixed(1);
  }, [bars]);

  const handleExportCsv = () => {
    const header = "Date,Programme,Present,Total,Percentage";
    const rows = bars.map(
      (b) => `"${b.dateLabel}","${b.programme}",${b.present},${b.total},${b.pct}%`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `samajam-attendance-${timeframe}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToastMessage("Exported attendance overview CSV");
  };

  const handleCreateProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progTitle.trim()) return;
    const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(progDate.trim())
      ? progDate.trim()
      : "2026-12-29";
    try {
      const { programme } = await createProgrammeMutation.mutateAsync({
        title: progTitle.trim(),
        date: isoDate,
        type: progType,
        teamId: progType === "team" ? teams[0]?.id : undefined,
      });
      setLocalActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          actor: "Main Admin",
          action: "Scheduled Tuesday programme",
          detail: `${programme.title} (${programme.dateDisplay})`,
          timeAgo: "Just now",
        },
        ...prev.slice(0, 4),
      ]);
      setProgTitle("");
      setScheduleModalOpen(false);
      showToastMessage(`Scheduled "${programme.title}"`);
    } catch (err) {
      showToastMessage(
        err instanceof Error ? err.message : "Failed to schedule programme"
      );
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentAdmNo.trim()) return;
    const chosenTeam = teams.find((t) => t.id === studentTeamId);
    try {
      const { student } = await createStudentMutation.mutateAsync({
        name: studentName.trim(),
        admissionNo: studentAdmNo.trim().toUpperCase(),
        className: studentClass,
        teamId: studentTeamId,
      });
      setLocalActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          actor: "Main Admin",
          action: "Added student",
          detail: `${student.name} (${student.admissionNo}, ${student.className}) → ${
            chosenTeam?.name ?? "Team"
          }`,
          timeAgo: "Just now",
        },
        ...prev.slice(0, 4),
      ]);
      setStudentName("");
      setStudentAdmNo(`KS-${301 + students.length + 1}`);
      setStudentModalOpen(false);
      showToastMessage(`Added ${student.name} to ${chosenTeam?.name ?? "team"}`);
    } catch (err) {
      showToastMessage(
        err instanceof Error ? err.message : "Failed to add student"
      );
    }
  };

  // Tooltip horizontal percentage clamped so bubble stays inside chart card
  const rawPct =
    bars.length > 1 ? (safeSelectedIdx / (bars.length - 1)) * 100 : 50;
  const clampedLeftPct = Math.min(84, Math.max(16, rawPct));

  const xLabels = useMemo(() => {
    if (bars.length === 0) return [];
    if (bars.length <= 8) return bars.map((b) => b.dateLabel);
    const step = Math.ceil((bars.length - 1) / 6);
    return bars
      .filter(
        (_, idx) => idx === 0 || idx === bars.length - 1 || idx % step === 0
      )
      .map((b) => b.dateLabel);
  }, [bars]);

  const handleSidebarSelectTeam = (teamId: string) => {
    setSelectedTeamId(teamId);
    if (teamId === "all") {
      showToastMessage("Showing all teams for Term 2");
    } else {
      const t = teams.find((item) => item.id === teamId);
      if (t) showToastMessage(`Highlighted ${t.name} (${t.statusNote})`);
    }
  };

  return (
    <AdminShell
      activeNavId="overview"
      teams={teams}
      selectedTeamId={selectedTeamId}
      onSelectTeam={handleSidebarSelectTeam}
      onOpenSchedule={() => setScheduleModalOpen(true)}
      toastMessage={toast}
      onShowToast={showToastMessage}
    >
            {/* Hero Section */}
            <section className="mt-9 grid items-center gap-8 lg:grid-cols-12">
              {/* Left Headline & Pill CTAs */}
              <div className="lg:col-span-7 space-y-5">
                <div className="space-y-2">
                  <p className="text-sm font-normal text-white/75">
                    Plan every Tuesday, track team attendance, and organize student
                    programmes
                  </p>
                  <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[42px] sm:leading-[1.12]">
                    Lead a Better Samajam!
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setScheduleModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
                  >
                    <CalendarDays className="h-4 w-4 text-sky-300" aria-hidden="true" />
                    Schedule Programme
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
                  >
                    <PlusCircle className="h-4 w-4 text-slate-700" aria-hidden="true" />
                    Add Student
                  </button>
                </div>
              </div>

              {/* Right Stacked 3-Layer Frosted Glass Hero Card */}
              <div className="lg:col-span-5 flex lg:justify-end">
                <div className="relative w-full max-w-[500px] pt-4 lg:ml-auto">
                  {/* Layer 3 (furthest back) */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-7 top-0 h-10 rounded-[22px] border border-white/15 bg-white/10"
                  />
                  {/* Layer 2 (middle) */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-3.5 top-2 h-10 rounded-[23px] border border-white/20 bg-white/15"
                  />

                  {/* Front Frosted Glass Card */}
                  <div className="relative rounded-[24px] border border-white/30 bg-gradient-to-br from-sky-300/35 via-sky-400/25 to-blue-600/30 p-6 text-white shadow-xl shadow-blue-950/15 backdrop-blur-xl">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold uppercase tracking-wider text-white/95">
                          TUESDAY CYCLE
                        </span>
                        <span className="font-medium uppercase tracking-wider text-white/60">
                          24 WEEKS
                        </span>
                      </div>
                      <span className="font-mono text-base font-medium tabular-nums text-white">
                        {overallPct}%
                      </span>
                    </div>

                    <div className="my-5 text-center">
                      <p className="font-sans text-[32px] font-medium tracking-tight tabular-nums text-white sm:text-[36px]">
                        {totalPresent}{" "}
                        <span className="text-white/60">/ {totalStudents}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-white/85">
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-white/85"
                        aria-hidden="true"
                      />
                      <span>On track this Tuesday</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Main Bento Grid — Row 1 */}
            <section
              aria-label="Team attendance and weekly overview"
              className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-12"
            >
              {/* Left 2x2 Team Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
                {teams.slice(0, 4).map((team) => {
                  const isHighlighted = selectedTeamId === team.id;
                  const isDimmed =
                    selectedTeamId !== "all" && selectedTeamId !== team.id;
                  return (
                    <article
                      key={team.id}
                      className={`flex flex-col justify-between rounded-[24px] bg-white p-5 transition ${isHighlighted
                        ? "ring-2 ring-sky-400 shadow-lg shadow-blue-950/10"
                        : isDimmed
                          ? "opacity-70 shadow-sm shadow-blue-950/5"
                          : "shadow-sm shadow-blue-950/5"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-[15px] font-medium leading-snug text-slate-800">
                          {team.name.split(" ")[0]}
                          <br />
                          {team.name.split(" ").slice(1).join(" ")}
                        </h2>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100">
                          <TeamIcon icon={team.icon} />
                        </span>
                      </div>

                      <div className="mt-6">
                        <p className="text-[24px] font-semibold tracking-tight tabular-nums text-slate-900">
                          {team.present}{" "}
                          <span className="text-lg font-medium text-slate-400">
                            / {team.total}
                          </span>
                        </p>
                        <p className="mt-1 text-xs">
                          <span
                            className={`font-semibold ${team.statusTone === "good"
                              ? "text-emerald-600"
                              : "text-rose-500"
                              }`}
                          >
                            {team.statusNote}
                          </span>{" "}
                          <span className="text-slate-400">· {team.subtitle}</span>
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Right Large Weekly Attendance Overview Card */}
              <article className="flex flex-col justify-between rounded-[24px] bg-white p-6 shadow-sm shadow-blue-950/5 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      Weekly Attendance Overview
                    </p>
                    <p className="mt-1 text-[30px] font-semibold tracking-tight tabular-nums text-slate-900">
                      {avgTermPct}% avg{" "}
                      <span className="text-lg font-normal text-slate-400">
                        this {timeframe === "yearly" ? "year" : "term"}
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
                        const next = val as "yearly" | "term2";
                        setTimeframe(next);
                        setSelectedBarIdx(Math.max(0, bars.length - 1));
                      }}
                      className="w-28"
                      options={[
                        { value: "yearly", label: "Yearly" },
                        { value: "term2", label: "Term 2" },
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

                {/* Thin Vertical Bar Chart with Floating Black Speech-Bubble Tooltip */}
                <div className="relative mt-16 pt-6">
                  {/* Floating Dark Speech Bubble Tooltip */}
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

                  {/* Chart Plot Area */}
                  <div className="flex gap-3">
                    {/* Y-axis scale */}
                    <div className="flex h-40 flex-col justify-between pb-1 text-right font-mono text-[10px] text-slate-400 tabular-nums">
                      <span>{yAxisMax}</span>
                      <span>{Math.round(yAxisMax * 0.75)}</span>
                      <span>{Math.round(yAxisMax * 0.5)}</span>
                      <span>{Math.round(yAxisMax * 0.25)}</span>
                      <span>0</span>
                    </div>

                    {/* Gridlines + Thin Vertical Bars */}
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
                        {isAttendanceLoading && bars.length === 0 ? (
                          Array.from({ length: 8 }).map((_, idx) => (
                            <div
                              key={idx}
                              className="flex h-full flex-1 items-end justify-center"
                            >
                              <span
                                className="w-[3px] animate-pulse rounded-full bg-slate-200"
                                style={{ height: `${40 + (idx % 4) * 14}%` }}
                              />
                            </div>
                          ))
                        ) : bars.length === 0 ? (
                          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                            No attendance sessions recorded yet.
                          </div>
                        ) : (
                          bars.map((bar, idx) => {
                          const isCenter = idx === safeSelectedIdx;
                          const isFlank = Math.abs(idx - safeSelectedIdx) === 1;
                          const heightPct = Math.max(
                            18,
                            Math.min(100, Math.round((bar.present / yAxisMax) * 100))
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
                                className={`w-[3px] rounded-full transition-colors ${isCenter || isFlank
                                  ? "bg-[#11151C]"
                                  : "bg-slate-200 group-hover:bg-slate-400"
                                  }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </button>
                          );
                        })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* X-axis Labels */}
                  {xLabels.length > 0 && (
                    <div className="mt-2.5 flex justify-between pl-8 pr-1 text-[10px] font-medium text-slate-400">
                      {xLabels.map((m, i) => (
                        <span key={`${m}-${i}`}>{m}</span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            </section>

            {/* Main Bento Grid — Row 2 */}
            <section
              aria-label="Cycle progress and upcoming programmes"
              className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12"
            >
              {/* Left Cycle Goal Progress (Clone of Savings Goal Progress) */}
              <article className="flex flex-col justify-between rounded-[24px] bg-white p-6 shadow-sm shadow-blue-950/5 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-medium text-slate-700">
                    Cycle Goal Progress
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      showToastMessage(
                        "Cycle settings (CAL-07) — default: 2 General → 1 Team"
                      )
                    }
                    className="text-xs font-medium text-slate-400 transition hover:text-slate-700"
                  >
                    Manage Cycle
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-12 items-end gap-3">
                  <div className="col-span-5">
                    <p className="text-[28px] font-semibold tracking-tight tabular-nums text-slate-900">
                      {cycleGoalStats.completed}{" "}
                      <span className="text-lg font-medium text-slate-400">
                        / {cycleGoalStats.total}
                      </span>
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Tuesday sessions completed
                    </p>
                  </div>

                  {/* Clean SVG Spline Curve with Dots */}
                  <div className="col-span-7">
                    <svg
                      viewBox="0 0 220 90"
                      className="h-24 w-full overflow-visible"
                      role="img"
                      aria-label={`${cycleGoalStats.completed} of ${cycleGoalStats.total} Tuesday sessions completed curve`}
                    >
                      <defs>
                        <linearGradient
                          id="cycleFill"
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
                        d={cycleGoalStats.areaD}
                        fill="url(#cycleFill)"
                      />
                      <path
                        d={cycleGoalStats.lineD}
                        fill="none"
                        stroke="#cbd5e1"
                        strokeWidth="2"
                      />
                      {cycleGoalStats.pts.map((pt, i) => (
                        <circle
                          key={CYCLE_CURVE_POINTS[i]?.label ?? pt.label ?? i}
                          cx={pt.cx}
                          cy={pt.cy}
                          r="3.2"
                          fill="#11151C"
                        />
                      ))}
                    </svg>
                  </div>
                </div>
              </article>

              {/* Right Upcoming Programmes (Clone of Upcoming Bills) */}
              <article className="flex flex-col justify-between rounded-[24px] bg-white p-6 shadow-sm shadow-blue-950/5 lg:col-span-7">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-[15px] font-medium text-slate-700">
                    Upcoming Programmes
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      showToastMessage(
                        "Full Tuesday Calendar & Shift Engine (CAL-01) is next on the roadmap"
                      )
                    }
                    className="text-xs font-medium text-slate-400 transition hover:text-slate-700"
                  >
                    View Calendar
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {isProgrammesLoading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                      <div
                        key={`ov-prog-skel-${idx}`}
                        className="flex animate-pulse items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="h-10 w-10 rounded-full bg-slate-200" />
                          <div className="space-y-1.5">
                            <div className="h-3.5 w-40 rounded bg-slate-200" />
                            <div className="h-3 w-28 rounded bg-slate-100" />
                          </div>
                        </div>
                        <div className="h-4 w-20 rounded bg-slate-200" />
                      </div>
                    ))
                  ) : upcoming.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                          {item.type === "team" ? (
                            <Users className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <CalendarDays className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-400">{item.dateLabel}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${item.badge === "Special"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-sky-100 text-sky-700"
                            }`}
                        >
                          {item.badge}
                        </span>
                        <span className="min-w-24 text-right text-sm font-semibold tabular-nums text-slate-900">
                          {item.rightPrimary}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </section>

            {/* Full-Width Attendance & Participation Forecast Section */}
            <AttendanceForecastSection config={forecastConfig} />

            {/* Row 3 — Recent Activity Feed (ADM-01 requirement) */}
            <section
              aria-labelledby="recent-activity-heading"
              className="mt-5 rounded-[24px] bg-white/90 p-6 shadow-sm shadow-blue-950/5 backdrop-blur-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h2
                  id="recent-activity-heading"
                  className="flex items-center gap-2 text-[15px] font-medium text-slate-700"
                >
                  <Activity className="h-4 w-4 text-sky-600" aria-hidden="true" />
                  Recent Samajam Activity
                </h2>
                <span className="text-xs text-slate-400">
                  Latest updates across teams
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {activities.slice(0, 4).map((act) => (
                  <div
                    key={act.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="truncate font-medium text-slate-600">
                        {act.actor}
                      </span>
                      <span className="shrink-0">{act.timeAgo}</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-900">
                      {act.action}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                      {act.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

      {/* Schedule Programme Modal */}
      <AdminModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Schedule Tuesday Programme"
        subtitle="Add a planned slot to the Upcoming Programmes list."
      >
        <form onSubmit={handleCreateProgramme} className="space-y-4">
          <div>
            <label
              htmlFor="prog-title"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Programme Name
            </label>
            <input
              id="prog-title"
              type="text"
              required
              value={progTitle}
              onChange={(e) => setProgTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="prog-date"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Tuesday Date &amp; Slot
              </label>
              <input
                id="prog-date"
                type="text"
                required
                value={progDate}
                onChange={(e) => setProgDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="prog-type"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Programme Type
              </label>
              <CustomSelect
                id="prog-type"
                ariaLabel="Programme Type"
                size="md"
                rounded="xl"
                direction="up"
                value={progType}
                onChange={(val) =>
                  setProgType(val as "general" | "team" | "special")
                }
                options={[
                  { value: "general", label: "General Group Samajam" },
                  { value: "team", label: "Team Main Programme" },
                  { value: "special", label: "Special Programme" },
                ]}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setScheduleModalOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Add to Schedule
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Add Student Modal */}
      <AdminModal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        title="Add Student"
        subtitle="Only Name, Admission Number, and Class are required (no email)."
      >
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div>
            <label
              htmlFor="st-name"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Student Name
            </label>
            <input
              id="st-name"
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="e.g. Fathima Nida / ഫാത്തിമ നിദ"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="st-adm"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Admission No
              </label>
              <input
                id="st-adm"
                type="text"
                required
                value={studentAdmNo}
                onChange={(e) => setStudentAdmNo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="st-class"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Class
              </label>
              <CustomSelect
                id="st-class"
                ariaLabel="Student Class"
                value={studentClass}
                onChange={setStudentClass}
                options={STUDENT_CLASSES.map((c) => ({ value: c, label: c }))}
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="st-team"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Assign Team
            </label>
            <CustomSelect
              id="st-team"
              ariaLabel="Assign Team"
              size="md"
              rounded="xl"
              direction="up"
              value={studentTeamId}
              onChange={setStudentTeamId}
              options={teams.map((t) => {
                const liveTeam = teamsData?.teams.find((lt) => lt.id === t.id);
                return {
                  value: t.id,
                  label: t.name,
                  dotClass: liveTeam
                    ? getTeamDotClass(liveTeam.color)
                    : "bg-slate-400",
                  dotColor: liveTeam
                    ? getTeamColorHex(liveTeam.color)
                    : undefined,
                };
              })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStudentModalOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Save Student
            </button>
          </div>
        </form>
      </AdminModal>
    </AdminShell>
  );
}
