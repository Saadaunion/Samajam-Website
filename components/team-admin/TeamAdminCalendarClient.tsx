"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Mic2,
  Plus,
  Trash2,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { useTeamAdmin } from "@/components/team-admin/TeamAdminProvider";
import { TeamAdminShell } from "@/components/team-admin/TeamAdminShell";
import { formatTuesdayDisplay, parseISODateUTC } from "@/lib/calendar-engine";

const ROLE_OPTIONS = [
  "Inaugurator",
  "Chair",
  "Anchor",
  "Speaker",
  "Vote of Thanks",
] as const;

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

export function TeamAdminCalendarClient() {
  const {
    activeTeam,
    houseTheme,
    teamStudents,
    calendarEvents,
    programmeDetails,
    assignProgrammeRole,
    removeProgrammeRole,
    updateProgrammeTopic,
  } = useTeamAdmin();

  const [viewMode, setViewMode] = useState<"list" | "month">("list");
  const [scopeFilter, setScopeFilter] = useState<"all" | "my-team">("all");
  const [monthCursor, setMonthCursor] = useState({ year: 2026, month: 11 }); // Dec 2026
  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    const firstTeamProg = calendarEvents.find(
      (e) => e.teamId === activeTeam.id && e.status === "planned"
    );
    return firstTeamProg?.id ?? "cal-25";
  });

  // Assign Role Modal
  const [assignOpen, setAssignOpen] = useState(false);
  const [roleChoice, setRoleChoice] = useState<string>("Speaker");
  const [studentChoice, setStudentChoice] = useState<string>(
    () => teamStudents.find((s) => s.active)?.id ?? ""
  );
  const [speechChoice, setSpeechChoice] = useState("");
  const [topicDraft, setTopicDraft] = useState<string | null>(null);

  const visibleEvents = useMemo(() => {
    return calendarEvents.filter((ev) => {
      if (scopeFilter === "my-team") {
        return ev.teamId === activeTeam.id;
      }
      return true;
    });
  }, [calendarEvents, scopeFilter, activeTeam.id]);

  const selectedEvent = useMemo(
    () =>
      calendarEvents.find((e) => e.id === selectedEventId) ??
      visibleEvents[0] ??
      calendarEvents[0],
    [calendarEvents, selectedEventId, visibleEvents]
  );

  const selectedProgramme = useMemo(
    () =>
      programmeDetails.find((p) => p.id === selectedEvent?.id) ??
      programmeDetails[0],
    [programmeDetails, selectedEvent]
  );

  const activeTeamStudents = useMemo(
    () => teamStudents.filter((s) => s.active),
    [teamStudents]
  );

  // Month grid cells
  const monthGridCells = useMemo(() => {
    const firstDay = new Date(
      Date.UTC(monthCursor.year, monthCursor.month, 1)
    );
    const startWeekday = firstDay.getUTCDay();
    const daysInMonth = new Date(
      Date.UTC(monthCursor.year, monthCursor.month + 1, 0)
    ).getUTCDate();

    const cells: {
      key: string;
      day: number | null;
      iso?: string;
      event?: (typeof calendarEvents)[number];
    }[] = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ key: `pad-${i}`, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(
        2,
        "0"
      )}-${String(d).padStart(2, "0")}`;
      const ev = calendarEvents.find((item) => item.date === iso);
      cells.push({ key: iso, day: d, iso, event: ev });
    }
    return cells;
  }, [monthCursor, calendarEvents]);

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetStudentId =
      studentChoice || activeTeamStudents[0]?.id || "";
    if (!targetStudentId || !selectedProgramme) return;
    assignProgrammeRole({
      programmeId: selectedProgramme.id,
      role: roleChoice,
      studentId: targetStudentId,
      speechTitle: speechChoice,
    });
    setSpeechChoice("");
    setAssignOpen(false);
  };

  const shiftMonth = (delta: number) => {
    setMonthCursor((prev) => {
      const dt = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() };
    });
  };

  const currentTopicValue =
    topicDraft !== null ? topicDraft : selectedProgramme?.topic ?? "";

  return (
    <TeamAdminShell activeNavId="calendar">
      {/* Hero Header */}
      <section className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-white/75">
            Tuesday Samajam Schedule · Assign {activeTeam.shortName} speakers,
            anchors &amp; bilingual topics
          </p>
          <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
            Calendar &amp; Stage Roles
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter Tuesday schedule"
            className="inline-flex items-center rounded-full bg-white/15 p-1 backdrop-blur-md"
          >
            {[
              { id: "all" as const, label: "All Tuesdays" },
              { id: "my-team" as const, label: `${activeTeam.shortName} Slots` },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={scopeFilter === opt.id}
                onClick={() => setScopeFilter(opt.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  scopeFilter === opt.id
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-white/80 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Calendar view mode"
            className="inline-flex items-center rounded-full bg-white/15 p-1 backdrop-blur-md"
          >
            <button
              type="button"
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                viewMode === "list"
                  ? "bg-[#12161E] text-white"
                  : "text-white/80 hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              List
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "month"}
              onClick={() => setViewMode("month")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                viewMode === "month"
                  ? "bg-[#12161E] text-white"
                  : "text-white/80 hover:text-white"
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Month
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <section className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Calendar List / Month Grid */}
        <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-7">
          {viewMode === "list" ? (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  Tuesday Cycle Slots ({visibleEvents.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Click any Tuesday to assign roles
                </span>
              </div>

              <div className="space-y-2.5">
                {visibleEvents.map((ev) => {
                  const isMyTeam = ev.teamId === activeTeam.id;
                  const isSelected = ev.id === selectedEvent?.id;
                  const prog = programmeDetails.find((p) => p.id === ev.id);
                  const roleCount = prog?.roles.length ?? ev.rolesCount;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setSelectedEventId(ev.id);
                        setTopicDraft(null);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                        isSelected
                          ? "border-sky-300 bg-sky-50/75 ring-1 ring-sky-200/70"
                          : "border-slate-200/80 bg-slate-50/55 hover:bg-slate-100/70"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                            #{ev.sequenceNo}
                          </span>
                          <span className="text-xs font-semibold text-slate-900">
                            {formatTuesdayDisplay(ev.date)}
                          </span>
                          {isMyTeam && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${houseTheme.softPillClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${houseTheme.dotClass}`}
                              />
                              {activeTeam.shortName} Main
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                          {ev.title}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {prog?.topic ?? ev.topic}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span className="inline-flex rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700 ring-1 ring-slate-200">
                          {roleCount} roles
                        </span>
                        <p className="mt-1 text-[10px] font-semibold capitalize text-slate-400">
                          {ev.status}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold tracking-tight text-slate-900">
                  {MONTH_NAMES[monthCursor.month]} {monthCursor.year}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <span key={d} className="py-1">
                    {d}
                  </span>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1.5">
                {monthGridCells.map((cell) => {
                  if (!cell.day) {
                    return <div key={cell.key} className="h-20 rounded-xl" />;
                  }
                  const ev = cell.event;
                  const isTuesday =
                    cell.iso && parseISODateUTC(cell.iso).getUTCDay() === 2;
                  const isSelected = ev?.id === selectedEvent?.id;
                  const isMyTeam = ev?.teamId === activeTeam.id;

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      disabled={!ev}
                      onClick={() => {
                        if (ev) {
                          setSelectedEventId(ev.id);
                          setTopicDraft(null);
                        }
                      }}
                      className={`flex h-20 flex-col justify-between rounded-2xl border p-2 text-left transition ${
                        isSelected
                          ? "border-[#2563EB] bg-sky-50 ring-1 ring-sky-200"
                          : ev
                          ? isMyTeam
                            ? "border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50"
                            : "border-slate-200/80 bg-slate-50/60 hover:bg-slate-100"
                          : isTuesday
                          ? "border-slate-100 bg-slate-50/30 text-slate-400"
                          : "border-transparent bg-white text-slate-400"
                      }`}
                    >
                      <span className="text-xs font-semibold tabular-nums text-slate-800">
                        {cell.day}
                      </span>
                      {ev && (
                        <span className="truncate rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-800 ring-1 ring-slate-200/80">
                          #{ev.sequenceNo}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </article>

        {/* Right: Selected Tuesday Roles & Topic Editor */}
        <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#234B84]">
                  Slot #{selectedEvent.sequenceNo} ·{" "}
                  {formatTuesdayDisplay(selectedEvent.date)}
                </span>
                <h2 className="mt-2 text-lg font-semibold tracking-tight text-slate-900">
                  {selectedEvent.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAssignOpen(true)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#12161E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                Assign Role
              </button>
            </div>

            {/* Editable Programme Topic */}
            {selectedProgramme && (
              <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <label
                  htmlFor="ta-prog-topic"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400"
                >
                  Session Theme / Speech Topic
                </label>
                <div className="flex gap-2">
                  <input
                    id="ta-prog-topic"
                    type="text"
                    value={currentTopicValue}
                    onChange={(e) => setTopicDraft(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateProgrammeTopic(
                        selectedProgramme.id,
                        currentTopicValue
                      );
                      setTopicDraft(null);
                    }}
                    className="rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            {/* Assigned Roles List */}
            <div className="mt-5">
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Assigned Stage Roles ({selectedProgramme?.roles.length ?? 0})
              </h3>

              {!selectedProgramme || selectedProgramme.roles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  No stage roles assigned yet. Click &ldquo;Assign Role&rdquo; to
                  add {activeTeam.shortName} students.
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedProgramme.roles.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-[#12161E] px-2 py-0.5 text-[10px] font-semibold text-white">
                            {r.role}
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-900">
                            {r.studentName}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {r.speechTitle
                            ? `Speech: ${r.speechTitle}`
                            : r.className}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          removeProgrammeRole(selectedProgramme.id, r.id)
                        }
                        aria-label={`Remove ${r.studentName} from ${r.role}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Mic2 className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              Poster form auto-syncs roles
            </span>
            <Link
              href="/admin/posters"
              className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-[#234B84] ring-1 ring-inset ring-sky-200/80 transition hover:bg-sky-100"
            >
              Open Poster Studio
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </section>

      {/* Assign Role Modal */}
      <AdminModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title={`Assign ${activeTeam.shortName} Student to Slot #${selectedEvent.sequenceNo}`}
        subtitle="Pick a stage role, team student, and optional speech topic."
        size="md"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="cal-role-type"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Stage Role
            </label>
            <CustomSelect
              id="cal-role-type"
              ariaLabel="Stage role"
              value={roleChoice}
              onChange={setRoleChoice}
              options={ROLE_OPTIONS.map((r) => ({ value: r, label: r }))}
              size="md"
            />
          </div>

          <div>
            <label
              htmlFor="cal-role-stu"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              {activeTeam.name} Student
            </label>
            <CustomSelect
              id="cal-role-stu"
              ariaLabel="Select team student"
              value={studentChoice}
              onChange={setStudentChoice}
              options={activeTeamStudents.map((s) => ({
                value: s.id,
                label: `${s.admissionNo} · ${s.name} (${s.className})`,
              }))}
              size="md"
            />
          </div>

          <div>
            <label
              htmlFor="cal-role-speech"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Speech Topic (for Speakers)
            </label>
            <input
              id="cal-role-speech"
              type="text"
              value={speechChoice}
              onChange={(e) => setSpeechChoice(e.target.value)}
              placeholder="e.g., മഴയും മണ്ണും (Rain & Soil)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Assign to Programme
            </button>
          </div>
        </form>
      </AdminModal>
    </TeamAdminShell>
  );
}
