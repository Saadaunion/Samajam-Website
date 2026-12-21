"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCheck,
  CheckCircle2,
  Download,
  Search,
  Send,
} from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { useTeamAdmin } from "@/components/team-admin/TeamAdminProvider";
import { TeamAdminShell } from "@/components/team-admin/TeamAdminShell";
import {
  isAttendedStatus,
  type AttendanceStatus,
} from "@/lib/attendance-mock-data";

const STATUS_BUTTONS: {
  id: AttendanceStatus;
  label: string;
  activeClass: string;
  dotClass: string;
}[] = [
  {
    id: "present",
    label: "Present",
    activeClass: "bg-emerald-600 text-white shadow-2xs",
    dotClass: "bg-emerald-500",
  },
  {
    id: "late",
    label: "Late",
    activeClass: "bg-amber-500 text-white shadow-2xs",
    dotClass: "bg-amber-500",
  },
  {
    id: "excused",
    label: "Excused",
    activeClass: "bg-[#2563EB] text-white shadow-2xs",
    dotClass: "bg-sky-500",
  },
  {
    id: "absent",
    label: "Absent",
    activeClass: "bg-rose-600 text-white shadow-2xs",
    dotClass: "bg-rose-500",
  },
];

export function TeamAdminAttendanceClient() {
  const {
    activeLeader,
    activeTeam,
    houseTheme,
    teamStudents,
    attendanceSessions,
    submittedSessionIds,
    markStudentAttendance,
    markAllTeamPresent,
    setAttendanceNote,
    submitTeamSession,
    showToast,
  } = useTeamAdmin();

  const orderedSessions = useMemo(
    () =>
      [...attendanceSessions].sort((a, b) => b.sequenceNo - a.sequenceNo),
    [attendanceSessions]
  );

  const [selectedSessionId, setSelectedSessionId] = useState(
    () => orderedSessions[0]?.id ?? "cal-25"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | AttendanceStatus>(
    "all"
  );
  const [search, setSearch] = useState("");

  const activeSession = useMemo(
    () =>
      orderedSessions.find((s) => s.id === selectedSessionId) ??
      orderedSessions[0],
    [orderedSessions, selectedSessionId]
  );

  const activeTeamStudents = useMemo(
    () => teamStudents.filter((s) => s.active),
    [teamStudents]
  );

  const rows = useMemo(() => {
    const recMap = new Map(
      activeSession.records.map((r) => [r.studentId, r])
    );
    return activeTeamStudents.map((st) => {
      const rec = recMap.get(st.id);
      return {
        student: st,
        status: rec?.status ?? ("present" as AttendanceStatus),
        note: rec?.note ?? "",
      };
    });
  }, [activeSession, activeTeamStudents]);

  const counts = useMemo(() => {
    const present = rows.filter((r) => r.status === "present").length;
    const late = rows.filter((r) => r.status === "late").length;
    const excused = rows.filter((r) => r.status === "excused").length;
    const absent = rows.filter((r) => r.status === "absent").length;
    const total = rows.length;
    const attended = rows.filter((r) => isAttendedStatus(r.status)).length;
    const pct = total > 0 ? Math.round((attended / total) * 100) : 0;
    return { present, late, excused, absent, total, attended, pct };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (
        q &&
        !r.student.name.toLowerCase().includes(q) &&
        !r.student.admissionNo.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, statusFilter, search]);

  const isSubmitted = submittedSessionIds.includes(activeSession.id);

  const handleExportSessionCsv = () => {
    const headers = ["Admission No", "Name", "Class", "Status", "Note"];
    const csvRows = rows.map((r) => [
      r.student.admissionNo,
      `"${r.student.name.replace(/"/g, '""')}"`,
      r.student.className,
      r.status,
      `"${r.note.replace(/"/g, '""')}"`,
    ]);
    const blob = new Blob([[headers.join(","), ...csvRows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeTeam.id}-session-${activeSession.sequenceNo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported #${activeSession.sequenceNo} attendance sheet`);
  };

  return (
    <TeamAdminShell activeNavId="attendance">
      {/* Hero Header */}
      <section className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
              Slot #{activeSession.sequenceNo} · {activeSession.dateDisplay}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md ${
                isSubmitted
                  ? "bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/40"
                  : "bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/40"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isSubmitted
                ? `Submitted · ${activeLeader.name}`
                : "Pending Roll Call"}
            </span>
          </div>
          <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
            {activeTeam.shortName} Attendance
          </h1>
          <p className="text-sm text-white/80">
            {activeSession.title} — {activeSession.topic}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-60">
            <CustomSelect
              ariaLabel="Select Tuesday Samajam session"
              value={activeSession.id}
              onChange={setSelectedSessionId}
              options={orderedSessions.map((s) => ({
                value: s.id,
                label: `#${s.sequenceNo} · ${s.dateShort} (${
                  s.id === "cal-25" ? "Today" : "Passed"
                })`,
                dotClass: submittedSessionIds.includes(s.id)
                  ? "bg-emerald-500"
                  : "bg-amber-500",
              }))}
              size="sm"
              rounded="full"
              iconVariant="chevrons"
            />
          </div>

          <button
            type="button"
            onClick={() => markAllTeamPresent(activeSession.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark All Present
          </button>

          <button
            type="button"
            onClick={() => submitTeamSession(activeSession.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
          >
            <Send className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            {isSubmitted ? "Update Submission" : "Submit Roll Call"}
          </button>

          <button
            type="button"
            onClick={handleExportSessionCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
          >
            <Download
              className="h-3.5 w-3.5 text-[#234B84]"
              aria-hidden="true"
            />
            CSV
          </button>
        </div>
      </section>

      {/* 4 Live Status Summary Cards */}
      <section className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STATUS_BUTTONS.map((st) => (
          <article
            key={st.id}
            className="rounded-[22px] border border-white/80 bg-white p-4 shadow-xl shadow-blue-950/10"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {st.label}
              </span>
              <span className={`h-2.5 w-2.5 rounded-full ${st.dotClass}`} />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">
              {counts[st.id]}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              of {counts.total} {activeTeam.shortName} members
            </p>
          </article>
        ))}
      </section>

      {/* Fast Roll-Call Sheet */}
      <section className="mt-6 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              {activeTeam.name} Roll Call ({counts.attended}/{counts.total} ·{" "}
              {counts.pct}%)
            </h2>
            <div
              role="group"
              aria-label="Filter roll call by status"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
            >
              <button
                type="button"
                aria-pressed={statusFilter === "all"}
                onClick={() => setStatusFilter("all")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  statusFilter === "all"
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All
              </button>
              {STATUS_BUTTONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={statusFilter === st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    statusFilter === st.id
                      ? "bg-white text-slate-950 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative min-w-[210px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or KS-..."
              aria-label="Search team roll call"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100 px-5 py-2 sm:px-7">
          {filteredRows.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              No students match the selected status filter.
            </p>
          ) : (
            filteredRows.map(({ student, status, note }) => (
              <div
                key={student.id}
                className="flex flex-col justify-between gap-3 py-3.5 lg:flex-row lg:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    name={student.name}
                    src={student.avatarUrl}
                    size="sm"
                    fallbackGradient={houseTheme.avatarGradient}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {student.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {student.admissionNo} · {student.className}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) =>
                      setAttendanceNote(
                        activeSession.id,
                        student.id,
                        e.target.value
                      )
                    }
                    placeholder="Optional note (e.g. bus delay)..."
                    aria-label={`Attendance note for ${student.name}`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none sm:w-52"
                  />

                  <div
                    role="group"
                    aria-label={`Mark attendance for ${student.name}`}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-100 p-1"
                  >
                    {STATUS_BUTTONS.map((btn) => {
                      const active = status === btn.id;
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            markStudentAttendance(
                              activeSession.id,
                              student.id,
                              btn.id
                            )
                          }
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            active
                              ? btn.activeClass
                              : "text-slate-600 hover:bg-white hover:text-slate-900"
                          }`}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </TeamAdminShell>
  );
}
