"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  FileImage,
  List,
  ListChecks,
  PauseCircle,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import {
  addDaysISO,
  CALENDAR_TEAMS,
  formatTuesdayDisplay,
  generateDefaultSchedule,
  INITIAL_CALENDAR_EVENTS,
  nextOrSameTuesdayISO,
  previewEditSlot,
  previewInsertSpecial,
  previewPostponeOrCancel,
  toISODateUTC,
  type CalendarEvent,
  type CalendarEventStatus,
  type CalendarEventType,
  type ShiftPreviewRow,
  type TeamCycleInfo,
} from "@/lib/calendar-engine";
import {
  useCalendarQuery,
  useSaveCalendarMutation,
} from "@/lib/hooks/useCalendar";
import { useProgrammesQuery } from "@/lib/hooks/useProgrammes";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import type { TeamPortalSection } from "@/lib/team-portal-data";
import { getTeamColorHex, getTeamDotClass, type ManagedTeam } from "@/lib/teams-mock-data";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type StatusFilter = "all" | "planned" | "done" | "shifted";

function StatusBadge({ status }: { status: CalendarEventStatus }) {
  switch (status) {
    case "done":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Completed
        </span>
      );
    case "planned":
      return (
        <span className="inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200">
          Planned
        </span>
      );
    case "postponed":
      return (
        <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
          Postponed
        </span>
      );
    case "cancelled":
      return (
        <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
          Cancelled
        </span>
      );
  }
}

export function CalendarManagementClient({
  variant = "admin",
  team,
  onShowToast,
  onNavigate,
}: {
  variant?: "admin" | "team";
  team?: ManagedTeam;
  onShowToast?: (message: string) => void;
  onNavigate?: (section: TeamPortalSection) => void;
} = {}) {
  const isTeam = variant === "team";
  const {
    data: remoteEvents,
    isLoading: isCalendarLoading,
    isFetching: isCalendarFetching,
    isError: isCalendarError,
    error: calendarError,
    refetch: refetchCalendar,
  } = useCalendarQuery(true);
  const saveCalendarMutation = useSaveCalendarMutation();
  const { data: teamsData } = useTeamsQuery();
  const { data: programmesData } = useProgrammesQuery();

  const resolveProgrammeHref = (ev: CalendarEvent) => {
    const matched = (programmesData ?? []).find(
      (p) =>
        p.id === ev.id ||
        p.sequenceNo === ev.sequenceNo ||
        (p.date === ev.date && p.title === ev.title)
    );
    const targetId = matched?.id ?? ev.id;
    return isTeam
      ? `/team/programmes/${targetId}`
      : `/admin/programmes/${targetId}`;
  };

  const calendarTeams = useMemo<TeamCycleInfo[]>(() => {
    const live = teamsData?.teams;
    if (live && live.length > 0) {
      return [...live]
        .sort((a, b) => a.rotationOrder - b.rotationOrder)
        .map((t) => ({
          id: t.id,
          name: t.name,
          shortName: t.shortName,
          dotClass: getTeamDotClass(t.color),
          colorHex: getTeamColorHex(t.color),
          rotationOrder: t.rotationOrder,
        }));
    }
    return CALENDAR_TEAMS;
  }, [teamsData?.teams]);

  const getTeam = (teamId?: string) =>
    calendarTeams.find((t) => t.id === teamId);

  const [viewMode, setViewMode] = useState<"list" | "month">("list");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [generalWeeksPerCycle, setGeneralWeeksPerCycle] = useState(2);

  const events = useMemo(() => {
    if (remoteEvents && remoteEvents.length > 0) {
      return remoteEvents;
    }
    return generateDefaultSchedule({
      startDate: nextOrSameTuesdayISO(toISODateUTC(new Date())),
      weeks: 24,
      generalWeeksPerCycle,
      teams: calendarTeams,
    });
  }, [remoteEvents, generalWeeksPerCycle, calendarTeams]);
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [monthYear, setMonthYear] = useState({ year: 2026, month: 11 }); // Dec 2026

  // Shift Preview Confirmation state
  const [pendingShift, setPendingShift] = useState<{
    title: string;
    subtitle: string;
    nextEvents: CalendarEvent[];
    preview: ShiftPreviewRow[];
    toastText: string;
  } | null>(null);

  // Generate Default Schedule Modal
  const [genOpen, setGenOpen] = useState(false);
  const [genStartDate, setGenStartDate] = useState("2027-02-02");
  const [genWeeks, setGenWeeks] = useState("6");
  const [genGeneralCycle, setGenGeneralCycle] = useState("2");
  const [genMode, setGenMode] = useState<"append" | "replace_planned">(
    "append"
  );

  // Edit Slot Modal
  const [editTarget, setEditTarget] = useState<CalendarEvent | null>(null);
  const [editType, setEditType] = useState<CalendarEventType>("general");
  const [editTeamId, setEditTeamId] = useState<string>(
    calendarTeams[0]?.id ?? ""
  );
  const [editTitle, setEditTitle] = useState("");
  const [editTopic, setEditTopic] = useState("");
  const [continueRotation, setContinueRotation] = useState(true);

  // Postpone / Cancel Holiday Modal
  const [postponeTarget, setPostponeTarget] = useState<CalendarEvent | null>(
    null
  );
  const [postponeMode, setPostponeMode] = useState<"postponed" | "cancelled">(
    "postponed"
  );
  const [postponeReason, setPostponeReason] = useState("Public Holiday");

  // Insert Special Programme Modal
  const [specialOpen, setSpecialOpen] = useState(false);
  const [specialTargetId, setSpecialTargetId] = useState("");
  const [specialTitle, setSpecialTitle] = useState(
    "Annual Day Special Samajam"
  );
  const [specialTopic, setSpecialTopic] = useState(
    "Guest Talk & Cultural Showcase"
  );
  const [specialTeamId, setSpecialTeamId] = useState("none");

  // Request-change modal (team leaders cannot edit the cycle directly)
  const [requestTarget, setRequestTarget] = useState<CalendarEvent | null>(
    null
  );
  const [requestNote, setRequestNote] = useState("");

  const showToast = (msg: string) => {
    onShowToast?.(msg);
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const routePath = isTeam ? "/team/calendar" : "/admin/calendar";

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => a.date.localeCompare(b.date)),
    [events]
  );

  const plannedEvents = useMemo(
    () => sortedEvents.filter((e) => e.status === "planned"),
    [sortedEvents]
  );

  const nextUpcomingId = plannedEvents[0]?.id ?? "";

  const doneCount = useMemo(
    () => sortedEvents.filter((e) => e.status === "done").length,
    [sortedEvents]
  );

  const filteredEvents = useMemo(() => {
    return sortedEvents.filter((ev) => {
      if (statusFilter === "planned" && ev.status !== "planned") return false;
      if (statusFilter === "done" && ev.status !== "done") return false;
      if (
        statusFilter === "shifted" &&
        ev.status !== "postponed" &&
        ev.status !== "cancelled"
      ) {
        return false;
      }
      if (teamFilter !== "all" && ev.teamId !== teamFilter) return false;
      return true;
    });
  }, [sortedEvents, statusFilter, teamFilter]);

  const monthCells = useMemo(() => {
    const first = new Date(Date.UTC(monthYear.year, monthYear.month, 1));
    const startDay = first.getUTCDay();
    const totalDays = new Date(
      Date.UTC(monthYear.year, monthYear.month + 1, 0)
    ).getUTCDate();

    const cells: {
      day: number | null;
      iso?: string;
      events: CalendarEvent[];
    }[] = [];

    for (let i = 0; i < startDay; i++) {
      cells.push({ day: null, events: [] });
    }
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${monthYear.year}-${String(monthYear.month + 1).padStart(
        2,
        "0"
      )}-${String(d).padStart(2, "0")}`;
      cells.push({
        day: d,
        iso,
        events: sortedEvents.filter((e) => e.date === iso),
      });
    }
    return cells;
  }, [monthYear, sortedEvents]);

  const shiftMonth = (delta: number) => {
    setMonthYear((prev) => {
      const d = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText(routePath);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1600);
      showToast(`Copied route ${routePath}`);
    } catch {
      showToast(`Route: ${routePath}`);
    }
  };

  const openRequestModal = (ev: CalendarEvent) => {
    setRequestTarget(ev);
    setRequestNote("");
  };

  const handleSubmitRequest = (event: React.FormEvent) => {
    event.preventDefault();
    if (!requestTarget) return;
    showToast(`Change request sent for ${requestTarget.title}`);
    setRequestTarget(null);
    setRequestNote("");
  };

  const openEditModal = (ev: CalendarEvent) => {
    setEditTarget(ev);
    setEditType(ev.type);
    setEditTeamId(ev.teamId ?? calendarTeams[0]?.id ?? "");
    setEditTitle(ev.title);
    setEditTopic(ev.topic);
    setContinueRotation(true);
  };

  const openSpecialModal = (preselectedEventId?: string) => {
    setSpecialTargetId(
      preselectedEventId || plannedEvents[0]?.id || sortedEvents[0]?.id || ""
    );
    setSpecialOpen(true);
  };

  const handlePreviewEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const { nextEvents, preview } = previewEditSlot(
      sortedEvents,
      editTarget.id,
      {
        type: editType,
        teamId: editType === "team" ? editTeamId : undefined,
        title: editTitle,
        topic: editTopic,
      },
      continueRotation,
      calendarTeams
    );
    setEditTarget(null);
    setPendingShift({
      title: "Preview Slot Edit & Team Rotation",
      subtitle:
        "Review affected Tuesdays before saving. Linked roles, attendance, and posters remain intact.",
      nextEvents,
      preview,
      toastText: `Updated ${formatTuesdayDisplay(editTarget.date)}`,
    });
  };

  const handlePreviewPostpone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postponeTarget) return;
    const { nextEvents, preview } = previewPostponeOrCancel(
      sortedEvents,
      postponeTarget.id,
      postponeMode,
      postponeReason,
    );
    setPostponeTarget(null);
    setPendingShift({
      title: "Shift Preview — Holiday / Postpone Rule",
      subtitle:
        "The programme moves to the next Tuesday and all later programmes shift forward +1 week. Attendance lists, assigned roles, and posters follow automatically.",
      nextEvents,
      preview,
      toastText: `Shifted ${preview.length} Tuesday programme(s) forward by 1 week`,
    });
  };

  const handlePreviewInsertSpecial = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = specialTargetId || plannedEvents[0]?.id;
    if (!targetId) return;
    const { nextEvents, preview } = previewInsertSpecial(
      sortedEvents,
      targetId,
      specialTitle,
      specialTopic,
      specialTeamId === "none" ? undefined : specialTeamId
    );
    setSpecialOpen(false);
    setPendingShift({
      title: "Shift Preview — Insert Special Programme",
      subtitle:
        "The original programme on this Tuesday and every later planned programme shift +1 week while preserving team rotation order.",
      nextEvents,
      preview,
      toastText: `Inserted "${specialTitle}" and shifted ${
        preview.length - 1
      } programme(s)`,
    });
  };

  const handleGenerateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const weeksNum = Number(genWeeks) || 6;
    const cycleGeneralNum = Number(genGeneralCycle) || 2;
    setGeneralWeeksPerCycle(cycleGeneralNum);

    const kept =
      genMode === "replace_planned"
        ? sortedEvents.filter((ev) => ev.status === "done")
        : sortedEvents;

    const lastDate = kept[kept.length - 1]?.date;
    const start =
      genMode === "append" && lastDate
        ? addDaysISO(lastDate, 7)
        : nextOrSameTuesdayISO(genStartDate);

    const nextSeq = (kept[kept.length - 1]?.sequenceNo ?? 0) + 1;
    const doneTeamCount = kept.filter((ev) => ev.type === "team").length;

    const generated = generateDefaultSchedule({
      startDate: start,
      weeks: weeksNum,
      generalWeeksPerCycle: cycleGeneralNum,
      teams: calendarTeams,
      startSequenceNo: nextSeq,
      initialTeamIndex: doneTeamCount,
    });

    const combined = [...kept, ...generated].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    if (isTeam) {
      setGenOpen(false);
      showToast("Only Main Admin can modify the master calendar");
      return;
    }

    try {
      await saveCalendarMutation.mutateAsync(combined);
      setGenOpen(false);
      showToast(
        `Generated ${generated.length} Tuesday slots (${cycleGeneralNum} General → 1 Team)`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save schedule"
      );
    }
  };

  const handleConfirmShift = async () => {
    if (!pendingShift) return;
    if (isTeam) {
      setPendingShift(null);
      showToast("Only Main Admin can modify the master calendar");
      return;
    }

    try {
      await saveCalendarMutation.mutateAsync(pendingShift.nextEvents);
      showToast(pendingShift.toastText);
      setPendingShift(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save calendar shift"
      );
    }
  };

  const workspace = (
    <>
      {/* Hero Section (Matching Overview Gradient + Stacked Glass Card) */}
      <section
        className={`grid items-center gap-8 lg:grid-cols-12 ${
          isTeam ? "mt-1" : "mt-9"
        }`}
      >
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <p className="text-sm font-normal text-white/75">
              {isTeam && team
                ? `${team.name} rotation slot in the Tuesday sequence · ${generalWeeksPerCycle} General Group Samajam → 1 Team Programme`
                : `Every Tuesday is a slot in sequence · ${generalWeeksPerCycle} General Group Samajam → 1 Team Programme`}
            </p>
            <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
              Tuesday Samajam Calendar
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isTeam ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const target =
                      sortedEvents.find(
                        (ev) =>
                          ev.status === "planned" && ev.teamId === team?.id
                      ) ?? plannedEvents[0];
                    if (target) {
                      openRequestModal(target);
                    } else {
                      showToast("No upcoming slot to request a change for");
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
                >
                  <CalendarPlus
                    className="h-4 w-4 text-sky-300"
                    aria-hidden="true"
                  />
                  Request schedule change
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.("todos")}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
                >
                  <ListChecks
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  Open prep checklist
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setGenOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
                >
                  <CalendarPlus
                    className="h-4 w-4 text-sky-300"
                    aria-hidden="true"
                  />
                  Generate Schedule
                </button>
                <button
                  type="button"
                  onClick={() => openSpecialModal()}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
                >
                  <Sparkles
                    className="h-4 w-4 text-amber-500"
                    aria-hidden="true"
                  />
                  Insert Special
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right Stacked 3-Layer Frosted Glass Cycle Card */}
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
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-semibold uppercase tracking-wider text-white/95">
                    ROTATION CYCLE
                  </span>
                  <span className="font-medium uppercase tracking-wider text-white/65">
                    {generalWeeksPerCycle} GEN → 1 TEAM
                  </span>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-white">
                  {plannedEvents.length} upcoming
                </span>
              </div>

              <div className="my-4 flex flex-wrap items-center justify-center gap-1.5">
                {calendarTeams.map((t, idx) => (
                  <React.Fragment key={t.id}>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                      <span
                        className={`h-2 w-2 rounded-full ${t.dotClass}`}
                        style={
                          t.colorHex ? { backgroundColor: t.colorHex } : undefined
                        }
                        aria-hidden="true"
                      />
                      {t.shortName}
                    </span>
                    {idx < calendarTeams.length - 1 && (
                      <ArrowRight
                        className="h-3 w-3 text-white/60"
                        aria-hidden="true"
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-white/85">
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Attendance, roles &amp; posters follow shifted slots</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Floating White Calendar Workspace */}
      <div className="mt-7 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Breadcrumb & View Mode Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">
              {isTeam ? "Leader" : "Admin"}
            </span>
            <ChevronRight
              className="h-3.5 w-3.5 text-slate-300"
              aria-hidden="true"
            />
            <span>{isTeam && team ? team.shortName : "Schedule"}</span>
            <ChevronRight
              className="h-3.5 w-3.5 text-slate-300"
              aria-hidden="true"
            />
            <span className="font-mono font-medium text-slate-800">
              {isTeam ? routePath : "/tuesday-calendar"}
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              aria-label="Copy calendar route path"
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

          <div
            role="group"
            aria-label="Calendar view mode"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === "list"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Sequence List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("month")}
              aria-pressed={viewMode === "month"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === "month"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Month Grid
            </button>
          </div>
        </div>

        {/* Sheet Body */}
        <div className="px-5 py-6 sm:px-7">
          {/* Toolbar: Status Pills & Team Filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter calendar slots by status"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1"
              >
                {(
                  [
                    { id: "all", label: `All (${sortedEvents.length})` },
                    { id: "planned", label: `Upcoming (${plannedEvents.length})` },
                    { id: "done", label: `Completed (${doneCount})` },
                    { id: "shifted", label: "Holiday / Shifted" },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <CustomSelect
              ariaLabel="Filter by team"
              size="sm"
              rounded="xl"
              value={teamFilter}
              onChange={setTeamFilter}
              className="w-44"
              options={[
                { value: "all", label: "All Teams" },
                ...calendarTeams.map((t) => ({
                  value: t.id,
                  label: t.name,
                  dotClass: t.dotClass,
                  dotColor: t.colorHex,
                })),
              ]}
            />
            {!isTeam && (
              <button
                type="button"
                onClick={() => refetchCalendar()}
                disabled={isCalendarFetching}
                aria-label="Refresh calendar"
                title="Refresh calendar"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isCalendarFetching ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
            )}
            {!isTeam && isCalendarFetching && !isCalendarLoading && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-200">
                Syncing
              </span>
            )}
          </div>

          {viewMode === "list" ? (
            <div
              tabIndex={0}
              role="region"
              aria-label="Tuesday Samajam schedule"
              className="table-wrapper mt-4 rounded-2xl border border-slate-200/90"
            >
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/90 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-20 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Slot
                    </th>
                    <th className="min-w-44 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Tuesday Date
                    </th>
                    <th className="min-w-64 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Programme &amp; Linked Data
                    </th>
                    <th className="min-w-44 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Type / Team
                    </th>
                    <th className="min-w-32 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Status
                    </th>
                    <th className="min-w-48 border-b border-slate-200/80 px-4 py-3 text-right font-medium">
                      Shift Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white text-[13px]">
                  {!isTeam && isCalendarError && (
                    <tr>
                      <td colSpan={6} className="px-4 py-4">
                        <div
                          role="alert"
                          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700"
                        >
                          <span>
                            {calendarError instanceof Error
                              ? calendarError.message
                              : "Failed to load calendar."}
                          </span>
                          <button
                            type="button"
                            onClick={() => refetchCalendar()}
                            className="rounded-lg bg-white px-3 py-1 font-semibold ring-1 ring-rose-200 hover:bg-rose-100"
                          >
                            Retry
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                  {!isTeam && isCalendarLoading ? (
                    Array.from({ length: 6 }).map((_, idx) => (
                      <tr key={`cal-skel-${idx}`} className="animate-pulse">
                        <td className="border-b border-r border-slate-200/70 px-4 py-3">
                          <div className="h-3.5 w-8 rounded bg-slate-200" />
                        </td>
                        <td className="border-b border-r border-slate-200/70 px-4 py-3">
                          <div className="h-3.5 w-32 rounded bg-slate-200" />
                        </td>
                        <td className="border-b border-r border-slate-200/70 px-4 py-3">
                          <div className="space-y-1.5">
                            <div className="h-3.5 w-48 rounded bg-slate-200" />
                            <div className="h-3 w-36 rounded bg-slate-100" />
                          </div>
                        </td>
                        <td className="border-b border-r border-slate-200/70 px-4 py-3">
                          <div className="h-5 w-24 rounded-full bg-slate-200" />
                        </td>
                        <td className="border-b border-r border-slate-200/70 px-4 py-3">
                          <div className="h-5 w-20 rounded-full bg-slate-200" />
                        </td>
                        <td className="border-b border-slate-200/70 px-4 py-3 text-right">
                          <div className="ml-auto h-6 w-28 rounded-lg bg-slate-200" />
                        </td>
                      </tr>
                    ))
                  ) : filteredEvents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-12 text-center text-sm text-slate-500"
                      >
                        No Tuesday programmes match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredEvents.map((ev) => {
                      const eventTeam = getTeam(ev.teamId);
                      const isNext = ev.id === nextUpcomingId;
                      const isEditable = ev.status === "planned";
                      const isShiftedMarker =
                        ev.status === "postponed" || ev.status === "cancelled";

                      return (
                        <tr
                          key={ev.id}
                          className={`group transition hover:bg-sky-50/35 ${
                            isShiftedMarker ? "bg-slate-50/60 opacity-75" : ""
                          }`}
                        >
                          <th className="border-b border-r border-slate-200/70 px-4 py-3 font-mono text-xs font-semibold text-slate-600 group-last:border-b-0">
                            #{ev.sequenceNo}
                          </th>

                          <td className="border-b border-r border-slate-200/70 px-4 py-3 whitespace-nowrap group-last:border-b-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-slate-900">
                                {ev.date}
                              </span>
                              {isNext && (
                                <span className="rounded-full bg-[#11151C] px-2 py-0.5 text-[10px] font-semibold text-white">
                                  Next Up
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {formatTuesdayDisplay(ev.date)}
                            </p>
                          </td>

                          <td className="border-b border-r border-slate-200/70 px-4 py-3 group-last:border-b-0">
                            {!isShiftedMarker ? (
                              <Link
                                href={resolveProgrammeHref(ev)}
                                className="font-semibold text-slate-900 transition hover:text-[#234B84] hover:underline"
                              >
                                {ev.title}
                              </Link>
                            ) : (
                              <p className="font-semibold text-slate-900">
                                {ev.title}
                              </p>
                            )}
                            {ev.topic && (
                              <p className="mt-0.5 text-xs text-slate-500">
                                {ev.topic}
                              </p>
                            )}
                            {!isShiftedMarker && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                                <span className="inline-flex items-center gap-1">
                                  <Users
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  {ev.rolesCount} roles
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <FileImage
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  {ev.posterReady
                                    ? "Poster ready"
                                    : "Poster pending"}
                                </span>
                                {ev.attendanceCount !== undefined && (
                                  <span className="font-medium text-emerald-600 tabular-nums">
                                    · {ev.attendanceCount} present
                                  </span>
                                )}
                                <Link
                                  href={resolveProgrammeHref(ev)}
                                  className="inline-flex items-center gap-0.5 font-semibold text-[#234B84] transition hover:text-sky-600 hover:underline"
                                >
                                  {isTeam && team && ev.teamId !== team.id
                                    ? "View detail"
                                    : "Open detail"}
                                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                </Link>
                              </div>
                            )}
                          </td>

                          <td className="border-b border-r border-slate-200/70 px-4 py-3 group-last:border-b-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {ev.type === "general" && (
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                  General Samajam
                                </span>
                              )}
                              {ev.type === "special" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                                  <Sparkles
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Special
                                </span>
                              )}
                              {eventTeam && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                                  <span
                                    className={`h-2 w-2 rounded-full ${eventTeam.dotClass}`}
                                    style={
                                      eventTeam.colorHex
                                        ? { backgroundColor: eventTeam.colorHex }
                                        : undefined
                                    }
                                  />
                                  {eventTeam.shortName}
                                </span>
                              )}
                              {isTeam && team && ev.teamId === team.id && (
                                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                  Your team
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="border-b border-r border-slate-200/70 px-4 py-3 group-last:border-b-0">
                            <StatusBadge status={ev.status} />
                          </td>

                          <td className="border-b border-slate-200/70 px-4 py-3 text-right group-last:border-b-0">
                            {isTeam ? (
                              !isShiftedMarker ? (
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  <Link
                                    href={resolveProgrammeHref(ev)}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                      team && ev.teamId === team.id
                                        ? "bg-[#12161E] text-white hover:bg-slate-800"
                                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                    }`}
                                  >
                                    {team && ev.teamId === team.id
                                      ? "Open detail"
                                      : "View detail"}
                                    <ArrowRight
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                  </Link>
                                  {ev.status === "planned" &&
                                    team &&
                                    ev.teamId === team.id && (
                                      <button
                                        type="button"
                                        onClick={() => onNavigate?.("todos")}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                                      >
                                        <ListChecks
                                          className="h-3 w-3"
                                          aria-hidden="true"
                                        />
                                        Prep
                                      </button>
                                    )}
                                  {ev.status === "planned" && (
                                    <button
                                      type="button"
                                      onClick={() => openRequestModal(ev)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50/70 px-2.5 py-1 text-xs font-medium text-sky-800 transition hover:bg-sky-100"
                                    >
                                      <Edit3
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                      Request change
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">
                                  Shifted
                                </span>
                              )
                            ) : isEditable ? (
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(ev)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                                >
                                  <Edit3
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPostponeTarget(ev);
                                    setPostponeMode("postponed");
                                    setPostponeReason("Public Holiday");
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-xs font-medium text-amber-800 transition hover:bg-amber-100"
                                >
                                  <PauseCircle
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                  Postpone
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {ev.status === "done" ? "Locked" : "Shifted"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* Month Grid View */
            <div className="mt-4 rounded-2xl border border-slate-200/90 p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  {MONTH_NAMES[monthYear.month]} {monthYear.year}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-slate-400">
                <div>Sun</div>
                <div>Mon</div>
                <div className="font-semibold text-sky-700">Tue (Samajam)</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {monthCells.map((cell, idx) => {
                  const isTue = idx % 7 === 2;
                  return (
                    <div
                      key={idx}
                      className={`min-h-24 rounded-xl border p-2 ${
                        cell.day === null
                          ? "border-transparent bg-slate-50/40"
                          : isTue
                          ? "border-sky-200 bg-sky-50/45"
                          : "border-slate-100 bg-white"
                      }`}
                    >
                      {cell.day !== null && (
                        <span className="text-xs font-semibold tabular-nums text-slate-700">
                          {cell.day}
                        </span>
                      )}

                      <div className="mt-1 space-y-1">
                        {cell.events.map((ev) => {
                          const eventTeam = getTeam(ev.teamId);
                          const detailHref = resolveProgrammeHref(ev);
                          const isClickable =
                            ev.status === "planned" || ev.status === "done";
                          const isOwnTeamEvent =
                            isTeam && Boolean(team && ev.teamId === team.id);
                          return (
                            <Link
                              key={ev.id}
                              href={isClickable ? detailHref : "#"}
                              onClick={(e) => {
                                if (!isClickable) {
                                  e.preventDefault();
                                  showToast(`${ev.title} (${ev.status})`);
                                }
                              }}
                              className={`block w-full rounded-lg border p-1.5 text-left shadow-2xs transition ${
                                isOwnTeamEvent
                                  ? "border-emerald-300 bg-emerald-50/40 hover:border-emerald-500 hover:bg-emerald-50/70"
                                  : "border-slate-200/80 bg-white hover:border-sky-400 hover:bg-sky-50/40"
                              }`}
                            >
                              <div className="flex items-center gap-1">
                                {eventTeam && (
                                  <span
                                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${eventTeam.dotClass}`}
                                    style={
                                      eventTeam.colorHex
                                        ? { backgroundColor: eventTeam.colorHex }
                                        : undefined
                                    }
                                  />
                                )}
                                <p className="truncate text-[11px] font-semibold text-slate-800">
                                  {ev.title}
                                </p>
                              </div>
                              <p className="mt-0.5 flex items-center justify-between gap-1 text-[10px] capitalize text-slate-400">
                                <span>
                                  #{ev.sequenceNo} · {ev.status}
                                </span>
                                {isTeam && (
                                  <span
                                    className={
                                      isOwnTeamEvent
                                        ? "font-semibold text-emerald-700"
                                        : "text-slate-400"
                                    }
                                  >
                                    {isOwnTeamEvent ? "Edit" : "View"}
                                  </span>
                                )}
                              </p>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Generate Default Schedule Modal */}
      <AdminModal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate Tuesday Schedule"
        subtitle="Creates Tuesday slots following your configurable General → Team rotation."
      >
        <form onSubmit={handleGenerateSchedule} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="gen-start"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Start Date (snaps to Tue)
              </label>
              <CustomDatePicker
                id="gen-start"
                ariaLabel="Start Date"
                size="md"
                value={genStartDate}
                onChange={setGenStartDate}
                highlightTuesdays
              />
            </div>
            <div>
              <label
                htmlFor="gen-weeks"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Number of Tuesdays
              </label>
              <CustomSelect
                id="gen-weeks"
                ariaLabel="Number of Tuesdays"
                size="md"
                value={genWeeks}
                onChange={setGenWeeks}
                options={[
                  { value: "6", label: "6 Tuesdays" },
                  { value: "9", label: "9 Tuesdays" },
                  { value: "12", label: "12 Tuesdays" },
                  { value: "18", label: "18 Tuesdays" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="gen-cycle"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                General Weeks / Cycle
              </label>
              <CustomSelect
                id="gen-cycle"
                ariaLabel="General weeks per cycle"
                size="md"
                value={genGeneralCycle}
                onChange={setGenGeneralCycle}
                options={[
                  { value: "1", label: "1 General → 1 Team" },
                  { value: "2", label: "2 General → 1 Team" },
                  { value: "3", label: "3 General → 1 Team" },
                ]}
              />
            </div>
            <div>
              <label
                htmlFor="gen-mode"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Schedule Mode
              </label>
              <CustomSelect
                id="gen-mode"
                ariaLabel="Schedule mode"
                size="md"
                value={genMode}
                onChange={(val) =>
                  setGenMode(val as "append" | "replace_planned")
                }
                options={[
                  { value: "append", label: "Append after last" },
                  { value: "replace_planned", label: "Regenerate upcoming" },
                ]}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGenOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Generate {genWeeks} Tuesdays
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Edit Slot Modal */}
      <AdminModal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit Slot · ${
          editTarget ? formatTuesdayDisplay(editTarget.date) : ""
        }`}
        subtitle="Change this Tuesday's type or team and preview any rotation impact."
      >
        <form onSubmit={handlePreviewEdit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-type"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Programme Type
              </label>
              <CustomSelect
                id="edit-type"
                ariaLabel="Programme Type"
                size="md"
                value={editType}
                onChange={(val) => setEditType(val as CalendarEventType)}
                options={[
                  { value: "general", label: "General Group Samajam" },
                  { value: "team", label: "Team Main Programme" },
                  { value: "special", label: "Special Programme" },
                ]}
              />
            </div>

            {editType === "team" && (
              <div>
                <label
                  htmlFor="edit-team"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Presenting Team
                </label>
                <CustomSelect
                  id="edit-team"
                  ariaLabel="Presenting Team"
                  size="md"
                  value={editTeamId}
                  onChange={(id) => {
                    setEditTeamId(id);
                    const t = getTeam(id);
                    if (t) setEditTitle(`${t.name} Main Programme`);
                  }}
                  options={calendarTeams.map((t) => ({
                    value: t.id,
                    label: t.name,
                    dotClass: t.dotClass,
                  dotColor: t.colorHex,
                  }))}
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="edit-title"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Programme Title
            </label>
            <input
              id="edit-title"
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-topic"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Topic / Theme
            </label>
            <input
              id="edit-topic"
              type="text"
              value={editTopic}
              onChange={(e) => setEditTopic(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          {editType === "team" && (
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <div className="pt-0.5">
                <RoundCheckbox
                  checked={continueRotation}
                  onChange={() => setContinueRotation((prev) => !prev)}
                  ariaLabel="Continue team rotation from here"
                />
              </div>
              <div className="text-xs">
                <p className="font-semibold text-slate-900">
                  Continue team rotation from here
                </p>
                <p className="mt-0.5 text-slate-500">
                  Automatically updates upcoming planned team slots to follow
                  this team in order.
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Preview Changes
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Postpone / Cancel Holiday Modal */}
      <AdminModal
        open={Boolean(postponeTarget)}
        onClose={() => setPostponeTarget(null)}
        title={`Postpone / Holiday · ${
          postponeTarget ? formatTuesdayDisplay(postponeTarget.date) : ""
        }`}
        subtitle={`Moves "${postponeTarget?.title ?? ""}" to next Tuesday and shifts later slots +1 week.`}
      >
        <form onSubmit={handlePreviewPostpone} className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPostponeMode("postponed")}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                postponeMode === "postponed"
                  ? "border-amber-500 bg-amber-50/80 font-semibold text-amber-950"
                  : "border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              Postpone Slot
              <span className="mt-0.5 block font-normal text-slate-500">
                Moves programme to next Tuesday
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPostponeMode("cancelled")}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                postponeMode === "cancelled"
                  ? "border-rose-500 bg-rose-50/80 font-semibold text-rose-950"
                  : "border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              Cancel / Holiday
              <span className="mt-0.5 block font-normal text-slate-500">
                Marks holiday &amp; shifts schedule
              </span>
            </button>
          </div>

          <div>
            <label
              htmlFor="postpone-reason"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Reason
            </label>
            <input
              id="postpone-reason"
              type="text"
              required
              value={postponeReason}
              onChange={(e) => setPostponeReason(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["Public Holiday", "Exam Week", "School Vacation"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPostponeReason(preset)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPostponeTarget(null)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-amber-600 px-5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Preview Shift
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Insert Special Programme Modal */}
      <AdminModal
        open={specialOpen}
        onClose={() => setSpecialOpen(false)}
        title="Insert Special Programme"
        subtitle="Inserts a special programme on the chosen Tuesday and shifts existing + later slots forward +1 week."
      >
        <form onSubmit={handlePreviewInsertSpecial} className="space-y-4">
          <div>
            <label
              htmlFor="sp-target"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Target Tuesday Slot
            </label>
            <CustomSelect
              id="sp-target"
              ariaLabel="Target Tuesday slot"
              size="md"
              value={specialTargetId}
              onChange={setSpecialTargetId}
              options={plannedEvents.map((ev) => ({
                value: ev.id,
                label: `${ev.date} — ${ev.title}`,
              }))}
            />
          </div>

          <div>
            <label
              htmlFor="sp-title"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Special Programme Title
            </label>
            <input
              id="sp-title"
              type="text"
              required
              value={specialTitle}
              onChange={(e) => setSpecialTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sp-topic"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Topic / Notes
              </label>
              <input
                id="sp-topic"
                type="text"
                value={specialTopic}
                onChange={(e) => setSpecialTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="sp-team"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Host Team (Optional)
              </label>
              <CustomSelect
                id="sp-team"
                ariaLabel="Host Team"
                size="md"
                direction="up"
                value={specialTeamId}
                onChange={setSpecialTeamId}
                options={[
                  { value: "none", label: "All Samajam (General)" },
                  ...calendarTeams.map((t) => ({
                    value: t.id,
                    label: t.name,
                    dotClass: t.dotClass,
                  dotColor: t.colorHex,
                  })),
                ]}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSpecialOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Preview Shift
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Mandatory Shift Preview Confirmation Modal */}
      <AdminModal
        open={Boolean(pendingShift)}
        onClose={() => setPendingShift(null)}
        size="lg"
        title={pendingShift?.title ?? "Shift Preview"}
        subtitle={pendingShift?.subtitle}
      >
        {pendingShift && (
          <div className="space-y-4">
            <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2.5 text-xs text-sky-900">
              <strong>{pendingShift.preview.length}</strong> slot(s) will update.
              Attendance lists, assigned roles, and posters stay attached to each
              moved programme.
            </div>

            <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className="px-3 py-2 font-medium">Programme</th>
                    <th className="px-3 py-2 font-medium">Old Date</th>
                    <th className="px-1 py-2"></th>
                    <th className="px-3 py-2 font-medium">New Date</th>
                    <th className="px-3 py-2 font-medium">Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {pendingShift.preview.map((row) => {
                    const team = getTeam(row.teamId);
                    return (
                      <tr key={`${row.eventId}-${row.newDate}`}>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">
                          <div className="flex items-center gap-1.5">
                            {team && (
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${team.dotClass}`}
                                style={
                                  team.colorHex
                                    ? { backgroundColor: team.colorHex }
                                    : undefined
                                }
                              />
                            )}
                            <span>{row.title}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-500">
                          {row.oldDate}
                        </td>
                        <td className="px-1 py-2.5 text-slate-400">
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </td>
                        <td className="px-3 py-2.5 font-mono font-semibold text-sky-700">
                          {row.newDate}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {row.changeNote}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                autoFocus
                onClick={() => setPendingShift(null)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmShift}
                className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Confirm &amp; Apply Shift
              </button>
            </div>
          </div>
        )}
      </AdminModal>

      {/* Request-Change Modal (team leaders) */}
      <AdminModal
        open={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        title="Request a schedule change"
        subtitle={
          requestTarget
            ? `${requestTarget.title} · ${formatTuesdayDisplay(requestTarget.date)}`
            : undefined
        }
      >
        {requestTarget && (
          <form onSubmit={handleSubmitRequest} className="space-y-4">
            <div className="rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Slot details
              </p>
              <p className="mt-1 text-[13px] font-medium text-slate-800">
                #{requestTarget.sequenceNo} · {requestTarget.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {requestTarget.type === "general"
                  ? "General Samajam"
                  : requestTarget.type === "special"
                    ? "Special programme"
                    : "Team programme"}
                {requestTarget.teamId
                  ? ` · ${getTeam(requestTarget.teamId)?.shortName ?? requestTarget.teamId}`
                  : ""}
              </p>
            </div>

            <div>
              <label
                htmlFor="team-calendar-request-note"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                What should change?
              </label>
              <textarea
                id="team-calendar-request-note"
                value={requestNote}
                onChange={(event) => setRequestNote(event.target.value)}
                rows={3}
                placeholder="e.g. Swap the topic with the next general slot, or move this programme to 15 Dec"
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800 ring-1 ring-amber-100">
              Date and cycle changes are confirmed by the main admin. Your note
              is sent along with this slot request.
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="rounded-full px-3.5 py-2 text-[11.5px] font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#12161E] px-4 py-2 text-[11.5px] font-semibold text-white transition hover:bg-slate-800"
              >
                Send request
              </button>
            </div>
          </form>
        )}
      </AdminModal>
    </>
  );

  if (isTeam) {
    return <div className="mt-2">{workspace}</div>;
  }

  return (
    <AdminShell
      activeNavId="calendar"
      selectedTeamId={teamFilter}
      onSelectTeam={setTeamFilter}
      onOpenSchedule={() => setGenOpen(true)}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {workspace}
    </AdminShell>
  );
}
