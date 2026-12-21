"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  Eye,
  Mic2,
  Plus,
  Search,
  UserCheck,
  UserX,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import { useTeamAdmin } from "@/components/team-admin/TeamAdminProvider";
import { TeamAdminShell } from "@/components/team-admin/TeamAdminShell";
import {
  buildStudentAttendanceLedger,
  buildStudentParticipations,
} from "@/lib/student-profile-data";
import { STUDENT_CLASSES, type StudentRecord } from "@/lib/students-mock-data";

const ROLE_CHOICES = [
  "Speaker",
  "Anchor",
  "Chair",
  "Inaugurator",
  "Vote of Thanks",
] as const;

export function TeamAdminStudentsClient() {
  const {
    activeTeam,
    houseTheme,
    teamStudents,
    programmeDetails,
    addTeamStudent,
    toggleStudentActive,
    assignProgrammeRole,
    showToast,
  } = useTeamAdmin();

  const [tab, setTab] = useState<"active" | "watchlist" | "inactive">("active");
  const [classFilter, setClassFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Add Student Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newAdno, setNewAdno] = useState("");
  const [newClass, setNewClass] = useState<string>(STUDENT_CLASSES[2]);

  // Student Profile & Speeches Modal
  const [profileStudent, setProfileStudent] = useState<StudentRecord | null>(
    null
  );

  // Assign Role Modal
  const [roleStudent, setRoleStudent] = useState<StudentRecord | null>(null);
  const [roleProgId, setRoleProgId] = useState(
    () =>
      programmeDetails.find((p) => p.status === "planned")?.id ??
      programmeDetails[0]?.id ??
      "cal-25"
  );
  const [roleName, setRoleName] = useState<string>("Speaker");
  const [speechTopic, setSpeechTopic] = useState("");

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teamStudents.filter((s) => {
      if (tab === "inactive") {
        if (s.active) return false;
      } else {
        if (!s.active) return false;
        if (tab === "watchlist" && s.attendancePct >= 75) return false;
      }
      if (classFilter !== "all" && s.className !== classFilter) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.admissionNo.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [teamStudents, tab, classFilter, search]);

  const activeCount = useMemo(
    () => teamStudents.filter((s) => s.active).length,
    [teamStudents]
  );

  const watchlistCount = useMemo(
    () =>
      teamStudents.filter((s) => s.active && s.attendancePct < 75).length,
    [teamStudents]
  );

  const avgPct = useMemo(() => {
    const active = teamStudents.filter((s) => s.active);
    if (active.length === 0) return 0;
    return Math.round(
      active.reduce((sum, s) => sum + s.attendancePct, 0) / active.length
    );
  }, [teamStudents]);

  const handleToggleAll = () => {
    const visible = filteredStudents.map((s) => s.id);
    const allChecked =
      visible.length > 0 && visible.every((id) => selectedIds.includes(id));
    if (allChecked) {
      setSelectedIds((prev) => prev.filter((id) => !visible.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visible])));
    }
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addTeamStudent({
      name: newName,
      admissionNo: newAdno,
      className: newClass,
    });
    setNewName("");
    setNewAdno("");
    setAddOpen(false);
  };

  const handleAssignRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleStudent) return;
    assignProgrammeRole({
      programmeId: roleProgId,
      role: roleName,
      studentId: roleStudent.id,
      speechTitle: speechTopic,
    });
    setSpeechTopic("");
    setRoleStudent(null);
  };

  const handleExportCsv = () => {
    const headers = [
      "Admission No",
      "Name",
      "Class",
      "Team",
      "Attendance %",
      "Days Present",
      "Total Days",
      "Stage Roles",
      "Status",
    ];
    const rows = filteredStudents.map((s) => [
      s.admissionNo,
      `"${s.name.replace(/"/g, '""')}"`,
      s.className,
      `"${activeTeam.name}"`,
      `${s.attendancePct}%`,
      String(s.daysPresent),
      String(s.totalDays),
      String(s.rolesCount),
      s.active ? "Active" : "Inactive",
    ]);
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeTeam.id}-students.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredStudents.length} ${activeTeam.shortName} students`);
  };

  const profileParticipations = useMemo(
    () => (profileStudent ? buildStudentParticipations(profileStudent) : []),
    [profileStudent]
  );

  const profileLedger = useMemo(
    () => (profileStudent ? buildStudentAttendanceLedger(profileStudent) : []),
    [profileStudent]
  );

  return (
    <TeamAdminShell activeNavId="students">
      {/* Hero Header */}
      <section className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-white/75">
            {activeTeam.name} Roster · Scoped to your house unit (no student
            email required)
          </p>
          <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
            {activeTeam.shortName} Students
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            Add Student
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
          >
            <Download
              className="h-3.5 w-3.5 text-[#234B84]"
              aria-hidden="true"
            />
            Export CSV
          </button>
        </div>
      </section>

      {/* Main Floating White Roster Card */}
      <section className="mt-7 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Summary & Filter Toolbar */}
        <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter team students"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
            >
              {[
                { id: "active" as const, label: `Active (${activeCount})` },
                {
                  id: "watchlist" as const,
                  label: `Watchlist (${watchlistCount})`,
                },
                { id: "inactive" as const, label: "Inactive" },
              ].map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTab(item.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-white text-slate-950 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold tabular-nums text-slate-700">
              Avg {avgPct}%
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-36">
              <CustomSelect
                ariaLabel="Filter students by class"
                value={classFilter}
                onChange={setClassFilter}
                options={[
                  { value: "all", label: "All Classes" },
                  ...STUDENT_CLASSES.map((c) => ({ value: c, label: c })),
                ]}
                size="sm"
              />
            </div>

            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or KS-..."
                aria-label="Search team students"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Students Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th scope="col" className="w-12 py-3 pl-5 pr-2 sm:pl-7">
                  <RoundCheckbox
                    checked={
                      filteredStudents.length > 0 &&
                      filteredStudents.every((s) => selectedIds.includes(s.id))
                    }
                    onChange={handleToggleAll}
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
                  Roles Held
                </th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right sm:pr-7">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-10 text-center text-xs text-slate-500"
                  >
                    No {activeTeam.shortName} students match the current filter.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st) => {
                  const isChecked = selectedIds.includes(st.id);
                  const isWatchlist = st.attendancePct < 75;
                  const dots = 16;
                  const filled = Math.round((st.attendancePct / 100) * dots);
                  return (
                    <tr
                      key={st.id}
                      className={`transition hover:bg-slate-50/80 ${
                        isChecked ? "bg-sky-50/40" : ""
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-2 sm:pl-7">
                        <RoundCheckbox
                          checked={isChecked}
                          onChange={() =>
                            setSelectedIds((prev) =>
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
                            fallbackGradient={houseTheme.avatarGradient}
                          />
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {st.name}
                            </p>
                            {isWatchlist && st.active && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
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
                      <td className="w-52 px-3 py-3.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold tabular-nums text-slate-900">
                            {st.attendancePct}%
                          </span>
                          <span className="text-[11px] tabular-nums text-slate-400">
                            {st.daysPresent}/{st.totalDays} Tue
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-[3px]">
                          {Array.from({ length: dots }).map((_, idx) => (
                            <span
                              key={idx}
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                idx < filled
                                  ? isWatchlist
                                    ? "bg-rose-500"
                                    : houseTheme.barClass
                                  : "bg-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-800">
                          {st.rolesCount} roles
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right sm:pr-7">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setProfileStudent(st)}
                            className="inline-flex items-center gap-1 rounded-full border border-sky-200/80 bg-sky-50/70 px-2.5 py-1 text-xs font-semibold text-[#234B84] transition hover:bg-sky-100"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            Profile
                          </button>
                          <button
                            type="button"
                            onClick={() => setRoleStudent(st)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            <Mic2 className="h-3 w-3 text-sky-600" aria-hidden="true" />
                            Assign Role
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStudentActive(st.id)}
                            aria-label={
                              st.active
                                ? `Deactivate ${st.name}`
                                : `Activate ${st.name}`
                            }
                            title={st.active ? "Deactivate" : "Reactivate"}
                            className="rounded-full border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            {st.active ? (
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <UserCheck
                                className="h-3.5 w-3.5 text-emerald-600"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal 1: Add Student to Team */}
      <AdminModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={`Enroll Student in ${activeTeam.name}`}
        subtitle="Only Name, Admission Number, and Class are required (no email)."
        size="md"
      >
        <form onSubmit={handleAddStudent} className="space-y-3.5">
          <div>
            <label
              htmlFor="ta-st-name"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Student Full Name
            </label>
            <input
              id="ta-st-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Hiba Mariyam"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ta-st-adno"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Admission Number
              </label>
              <input
                id="ta-st-adno"
                type="text"
                value={newAdno}
                onChange={(e) => setNewAdno(e.target.value)}
                placeholder="KS-125"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ta-st-class"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Class
              </label>
              <CustomSelect
                id="ta-st-class"
                ariaLabel="Student class"
                value={newClass}
                onChange={setNewClass}
                options={STUDENT_CLASSES.map((c) => ({ value: c, label: c }))}
                size="md"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Add to {activeTeam.shortName}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Modal 2: Assign Role to Upcoming Programme */}
      <AdminModal
        open={Boolean(roleStudent)}
        onClose={() => setRoleStudent(null)}
        title={`Assign Stage Role · ${roleStudent?.name ?? ""}`}
        subtitle="Select a Tuesday programme, role, and optional speech topic."
        size="md"
      >
        <form onSubmit={handleAssignRoleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="ta-role-prog"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Tuesday Programme
            </label>
            <CustomSelect
              id="ta-role-prog"
              ariaLabel="Target Tuesday programme"
              value={roleProgId}
              onChange={setRoleProgId}
              options={programmeDetails.map((p) => ({
                value: p.id,
                label: `#${p.sequenceNo} · ${p.dateDisplay} · ${p.title}`,
              }))}
              size="md"
            />
          </div>

          <div>
            <label
              htmlFor="ta-role-name"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Stage Role
            </label>
            <CustomSelect
              id="ta-role-name"
              ariaLabel="Stage role"
              value={roleName}
              onChange={setRoleName}
              options={ROLE_CHOICES.map((r) => ({ value: r, label: r }))}
              size="md"
            />
          </div>

          <div>
            <label
              htmlFor="ta-role-topic"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Speech Topic (optional)
            </label>
            <input
              id="ta-role-topic"
              type="text"
              value={speechTopic}
              onChange={(e) => setSpeechTopic(e.target.value)}
              placeholder="e.g., ഹരിത വിദ്യാലയം (Green School)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRoleStudent(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Assignment
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Modal 3: Student Profile & Speech History */}
      <AdminModal
        open={Boolean(profileStudent)}
        onClose={() => setProfileStudent(null)}
        title={profileStudent?.name ?? "Student Profile"}
        subtitle={
          profileStudent
            ? `${profileStudent.admissionNo} · ${profileStudent.className} · ${activeTeam.name}`
            : undefined
        }
        size="lg"
      >
        {profileStudent && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Attendance
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                  {profileStudent.attendancePct}%
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Stage Roles
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                  {profileParticipations.length}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Recent Tuesdays
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                  {profileLedger.slice(0, 4).filter((e) => e.status === "present").length}/4
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Speech Topics &amp; Roles Held
              </h3>
              <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200/80">
                {profileParticipations.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {p.speechTopic ?? p.programmeTitle}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        #{p.sequenceNo} · {p.dateDisplay}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#12161E] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      {p.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </AdminModal>
    </TeamAdminShell>
  );
}
