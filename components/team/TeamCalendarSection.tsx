"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Flag,
  Image as ImageIcon,
  LayoutList,
  Mic2,
  Sparkles,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import {
  PortalCard,
  formatIsoVerbose,
} from "@/components/team/portal-ui";
import type { CalendarEvent } from "@/lib/calendar-engine";
import {
  getTeamPortalStyle,
  type TeamPortalSection,
} from "@/lib/team-portal-data";
import type { ManagedTeam } from "@/lib/teams-mock-data";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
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
] as const;

type CalendarKind = "own" | "general" | "other" | "special";

function kindOf(event: CalendarEvent, teamId: string): CalendarKind {
  if (event.type === "special") return "special";
  if (event.type === "general") return "general";
  return event.teamId === teamId ? "own" : "other";
}

const KIND_META: Record<
  CalendarKind,
  {
    label: string;
    pillClass: string;
    dotClass: string;
    cellClass: string;
  }
> = {
  own: {
    label: "Your team",
    pillClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dotClass: "bg-emerald-500",
    cellClass: "bg-emerald-50/60 ring-emerald-200/70",
  },
  general: {
    label: "General",
    pillClass: "bg-slate-100 text-slate-600 ring-slate-200/80",
    dotClass: "bg-slate-400",
    cellClass: "bg-slate-50/70 ring-slate-200/70",
  },
  other: {
    label: "Other team",
    pillClass: "bg-sky-50 text-[#234B84] ring-sky-200/80",
    dotClass: "bg-sky-500",
    cellClass: "bg-sky-50/50 ring-sky-200/70",
  },
  special: {
    label: "Special",
    pillClass: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
    dotClass: "bg-indigo-500",
    cellClass: "bg-indigo-50/60 ring-indigo-200/70",
  },
};

function isoOf(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(
    day
  ).padStart(2, "0")}`;
}

export function TeamCalendarSection({
  team,
  events,
  onNavigate,
  onShowToast,
}: {
  team: ManagedTeam;
  events: CalendarEvent[];
  onNavigate: (section: TeamPortalSection) => void;
  onShowToast: (message: string) => void;
}) {
  const style = getTeamPortalStyle(team.color);

  const [cursor, setCursor] = useState<{ year: number; monthIndex: number }>(
    () => ({ year: 2026, monthIndex: 11 })
  );
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [jumpDate, setJumpDate] = useState("2026-12-08");

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => a.date.localeCompare(b.date)),
    [events]
  );

  const upcoming = useMemo(
    () =>
      sortedEvents
        .filter((event) => event.status === "planned")
        .slice(0, 5),
    [sortedEvents]
  );

  const ownNext = useMemo(
    () =>
      sortedEvents.find(
        (event) =>
          event.status === "planned" && event.teamId === team.id
      ),
    [sortedEvents, team.id]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of sortedEvents) {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }
    return map;
  }, [sortedEvents]);

  const cells = useMemo(() => {
    const daysInMonth = new Date(
      Date.UTC(cursor.year, cursor.monthIndex + 1, 0)
    ).getUTCDate();
    const firstWeekday = new Date(
      Date.UTC(cursor.year, cursor.monthIndex, 1)
    ).getUTCDay();
    const result: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) result.push(null);
    for (let day = 1; day <= daysInMonth; day++) result.push(day);
    while (result.length % 7 !== 0) result.push(null);
    return result;
  }, [cursor]);

  const selectedEvent =
    sortedEvents.find((event) => event.id === selectedEventId) ?? null;

  const moveMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(Date.UTC(prev.year, prev.monthIndex + delta, 1));
      return { year: next.getUTCFullYear(), monthIndex: next.getUTCMonth() };
    });
  };

  const handleJumpDate = (iso: string) => {
    setJumpDate(iso);
    const [yearStr, monthStr] = iso.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (Number.isFinite(year) && Number.isFinite(month)) {
      setCursor({ year, monthIndex: month - 1 });
    }
    const dayEvents = eventsByDate.get(iso) ?? [];
    if (dayEvents.length > 0) {
      setSelectedEventId(dayEvents[0].id);
    } else {
      onShowToast(`No programme scheduled on ${formatIsoVerbose(iso)}`);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Date",
      "Sequence",
      "Type",
      "Team",
      "Title",
      "Topic",
      "Status",
      "Roles",
      "Poster",
    ];
    const csv = [
      headers.join(","),
      ...sortedEvents.map((event) =>
        [
          event.date,
          String(event.sequenceNo),
          event.type,
          event.teamId ?? "general",
          `"${event.title.replace(/"/g, '""')}"`,
          `"${event.topic.replace(/"/g, '""')}"`,
          event.status,
          String(event.rolesCount),
          event.posterReady ? "ready" : "pending",
        ].join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${team.id}-tuesday-calendar.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    onShowToast("Exported the Tuesday calendar");
  };

  return (
    <div className="mt-6 space-y-4">
      <div className="grid gap-4 xl:grid-cols-3">
        <PortalCard className="p-5 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#234B84] to-[#4BA5E2] text-white shadow-sm">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                  {MONTH_NAMES[cursor.monthIndex]} {cursor.year}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Every Tuesday belongs to a general or team rotation slot.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="w-[150px]">
                <CustomDatePicker
                  id="team-calendar-jump"
                  ariaLabel="Jump to a calendar date"
                  value={jumpDate}
                  onChange={handleJumpDate}
                  size="sm"
                  rounded="full"
                  placeholder="Jump to date"
                />
              </div>
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setCursor({ year: 2026, monthIndex: 11 })}
                className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200"
              >
                Dec 2026
              </button>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                aria-label="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                CSV
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className={`pb-1 text-center text-[10px] font-semibold uppercase tracking-wide ${
                  day === "Tue" ? "text-[#234B84]" : "text-slate-400"
                }`}
              >
                {day}
              </div>
            ))}

            {cells.map((day, index) => {
              if (day === null) {
                return <div key={`empty-${index}`} className="min-h-[74px]" />;
              }
              const iso = isoOf(cursor.year, cursor.monthIndex, day);
              const dayEvents = eventsByDate.get(iso) ?? [];
              const dayKinds = dayEvents.map((event) => kindOf(event, team.id));
              const hasOwn = dayKinds.includes("own");
              const isTuesday =
                new Date(
                  Date.UTC(cursor.year, cursor.monthIndex, day)
                ).getUTCDay() === 2;

              return (
                <div
                  key={iso}
                  className={`min-h-[74px] rounded-xl border p-1.5 transition ${
                    hasOwn
                      ? `${KIND_META.own.cellClass} border-transparent`
                      : dayEvents.length > 0
                        ? "border-slate-200/70 bg-slate-50/60"
                        : "border-slate-100 bg-white"
                  } ${isTuesday ? "ring-1 ring-inset ring-slate-200/70" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        isTuesday
                          ? "text-[#234B84]"
                          : dayEvents.length > 0
                            ? "text-slate-700"
                            : "text-slate-400"
                      }`}
                    >
                      {day}
                    </span>
                    {isTuesday && (
                      <span className="h-1 w-1 rounded-full bg-[#234B84]/60" />
                    )}
                  </div>

                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 2).map((event) => {
                      const kind = kindOf(event, team.id);
                      const meta = KIND_META[kind];
                      return (
                        <button
                          key={event.id}
                          type="button"
                          onClick={() => setSelectedEventId(event.id)}
                          title={`${event.title} · ${meta.label}`}
                          className={`block w-full truncate rounded-md px-1 py-0.5 text-left text-[9px] font-semibold ring-1 ring-inset ${meta.pillClass}`}
                        >
                          {kind === "own" ? "★ " : ""}
                          {event.title.replace("Main Programme", "")}
                        </button>
                      );
                    })}
                    {dayEvents.length > 2 && (
                      <span className="block px-1 text-[9px] font-medium text-slate-400">
                        +{dayEvents.length - 2} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500">
            {(Object.keys(KIND_META) as CalendarKind[]).map((kind) => (
              <span
                key={kind}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2 py-1 font-medium ring-1 ring-slate-200/70"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${KIND_META[kind].dotClass}`}
                />
                {KIND_META[kind].label}
              </span>
            ))}
          </div>
        </PortalCard>

        <div className="space-y-4">
          <div
            className={`relative overflow-hidden rounded-[24px] bg-gradient-to-br ${style.bannerGradient} p-5 text-white shadow-xl shadow-blue-950/20`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/15 blur-2xl"
            />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold ring-1 ring-white/20 backdrop-blur-md">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Your rotation slot
              </span>
              {ownNext ? (
                <>
                  <p className="mt-3 text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/70">
                    {formatIsoVerbose(ownNext.date)}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold leading-snug">
                    {ownNext.title}
                  </h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-white/80">
                    {ownNext.topic}
                  </p>
                  <div className="mt-4 flex items-center gap-2 text-[10.5px]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 font-semibold">
                      <Mic2 className="h-3 w-3" aria-hidden="true" />
                      {ownNext.rolesCount} roles
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 font-semibold">
                      <ImageIcon className="h-3 w-3" aria-hidden="true" />
                      Poster {ownNext.posterReady ? "ready" : "pending"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate("todos")}
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white px-3 py-2 text-[11px] font-semibold text-slate-900 transition hover:bg-sky-50"
                  >
                    Open prep checklist
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : (
                <p className="mt-4 text-sm text-white/85">
                  No team rotation is scheduled yet.
                </p>
              )}
            </div>
          </div>

          <PortalCard className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-slate-900">
                Next up
              </h2>
              <LayoutList className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>
            <ul className="mt-3 space-y-2">
              {upcoming.map((event) => {
                const kind = kindOf(event, team.id);
                return (
                  <li key={event.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedEventId(event.id)}
                      className="flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-slate-50"
                    >
                      <span
                        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${KIND_META[kind].dotClass}`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] font-semibold text-slate-800">
                          {event.title}
                        </span>
                        <span className="block text-[10.5px] text-slate-500">
                          {formatIsoVerbose(event.date)}
                        </span>
                      </span>
                      <ChevronRight
                        className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-300"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </PortalCard>
        </div>
      </div>

      <AdminModal
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEventId(null)}
        title={selectedEvent?.title ?? "Programme"}
        subtitle={
          selectedEvent
            ? `${formatIsoVerbose(selectedEvent.date)} · Slot #${
                selectedEvent.sequenceNo
              }`
            : undefined
        }
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset ${
                  KIND_META[kindOf(selectedEvent, team.id)].pillClass
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    KIND_META[kindOf(selectedEvent, team.id)].dotClass
                  }`}
                />
                {KIND_META[kindOf(selectedEvent, team.id)].label}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-semibold text-slate-600">
                <Flag className="h-3 w-3" aria-hidden="true" />
                {selectedEvent.status}
              </span>
            </div>

            <div className="rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Weekly theme
              </p>
              <p className="mt-1 text-[13px] font-medium text-slate-800">
                {selectedEvent.topic}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-slate-200/80">
                <p className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
                  <Users className="h-3 w-3" aria-hidden="true" />
                  Roles assigned
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">
                  {selectedEvent.rolesCount}
                </p>
              </div>
              <div className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-slate-200/80">
                <p className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
                  <ImageIcon className="h-3 w-3" aria-hidden="true" />
                  Poster
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {selectedEvent.posterReady ? "Ready" : "Pending"}
                </p>
              </div>
            </div>

            {selectedEvent.note && (
              <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-800 ring-1 ring-amber-100">
                {selectedEvent.note}
              </p>
            )}

            {selectedEvent.teamId === team.id && (
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2.5 text-[11.5px] leading-relaxed text-emerald-800">
                This is {team.name}&apos;s programme. Coordinate roles, speech
                topics and the poster with your co-leaders.
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedEventId(null)}
                className="rounded-full px-3.5 py-2 text-[11.5px] font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedEventId(null);
                  onShowToast(
                    `Change request noted for ${selectedEvent.title}`
                  );
                }}
                className="rounded-full bg-[#12161E] px-4 py-2 text-[11.5px] font-semibold text-white transition hover:bg-slate-800"
              >
                Request change
              </button>
            </div>
          </div>
        )}
      </AdminModal>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white/70 px-4 py-3 text-[11.5px] text-slate-500 ring-1 ring-white/80 backdrop-blur-md">
        <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        Editing the cycle is a main-admin action.{" "}
        <span className="font-semibold text-slate-700">Request change</span>{" "}
        notifies the admin with your date and topic details.
      </div>
    </div>
  );
}
