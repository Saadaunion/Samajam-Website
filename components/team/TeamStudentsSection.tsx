"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownUp,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  GraduationCap,
  Lock,
  Pencil,
  Plus,
  Search,
  Table2,
  Triangle,
  User,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import { StudentAvatarPicker } from "@/components/admin/shared/StudentAvatarPicker";
import {
  STUDENT_CLASSES,
  type StudentRecord,
} from "@/lib/students-mock-data";
import type { TeamPortalSection } from "@/lib/team-portal-data";
import {
  getTeamColorHex,
  getTeamDotClass,
  type ManagedTeam,
} from "@/lib/teams-mock-data";

type RosterTab = "all" | "watchlist" | "healthy" | "inactive";

const TAB_OPTIONS: { id: RosterTab; label: string }[] = [
  { id: "all", label: "All Students" },
  { id: "watchlist", label: "Watchlist" },
  { id: "healthy", label: "Healthy" },
  { id: "inactive", label: "Inactive" },
];

export function TeamStudentsSection({
  team,
  students,
  isLoading = false,
  isFetching = false,
  onCreateStudent,
  onUpdateStudent,
  onSetStudentsActive,
  onIncrementRole,
  onShowToast,
  onNavigate,
}: {
  team: ManagedTeam;
  students: StudentRecord[];
  isLoading?: boolean;
  isFetching?: boolean;
  onCreateStudent: (input: {
    name: string;
    admissionNo: string;
    className: string;
    avatarUrl?: string;
  }) => void;
  onUpdateStudent: (
    studentId: string,
    patch: {
      name?: string;
      admissionNo?: string;
      className?: string;
      avatarUrl?: string | null;
    }
  ) => void;
  onSetStudentsActive: (studentIds: string[], active: boolean) => void;
  onIncrementRole: (studentId: string) => void;
  onShowToast: (message: string) => void;
  onNavigate: (section: TeamPortalSection) => void;
}) {
  const teamStudents = useMemo(
    () => students.filter((s) => s.teamId === team.id),
    [students, team.id]
  );

  const activeStudents = useMemo(
    () => teamStudents.filter((s) => s.active),
    [teamStudents]
  );

  const [activeTab, setActiveTab] = useState<RosterTab>("all");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedPath, setCopiedPath] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [admInput, setAdmInput] = useState("");
  const [classInput, setClassInput] = useState<string>(STUDENT_CLASSES[2]);
  const [avatarInput, setAvatarInput] = useState<string>("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return teamStudents.filter((student) => {
      if (activeTab === "inactive") {
        if (student.active) return false;
      } else {
        if (!student.active) return false;
        if (activeTab === "watchlist" && student.attendancePct >= 75) {
          return false;
        }
        if (activeTab === "healthy" && student.attendancePct < 85) {
          return false;
        }
      }
      if (classFilter !== "all" && student.className !== classFilter) {
        return false;
      }
      if (query) {
        const hay = `${student.admissionNo} ${student.name} ${student.className}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [teamStudents, activeTab, classFilter, search]);

  const avgAttendance = useMemo(() => {
    if (activeStudents.length === 0) return team.attendancePct;
    return Math.round(
      activeStudents.reduce((sum, s) => sum + s.attendancePct, 0) /
        activeStudents.length
    );
  }, [activeStudents, team.attendancePct]);

  const watchlistCount = useMemo(
    () => activeStudents.filter((s) => s.attendancePct < 75).length,
    [activeStudents]
  );

  const totalRoles = useMemo(
    () => activeStudents.reduce((sum, s) => sum + s.rolesCount, 0),
    [activeStudents]
  );

  const allVisibleSelected =
    filtered.length > 0 &&
    filtered.every((student) => selectedIds.includes(student.id));

  const toggleSelectAll = () => {
    const visibleIds = filtered.map((s) => s.id);
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const toggleSelect = (studentId: string) => {
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/team/students");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1600);
      onShowToast("Copied route /team/students");
    } catch {
      onShowToast("Route: /team/students");
    }
  };

  const handleExportCsv = (scope: "filtered" | "selected" = "filtered") => {
    const rows =
      scope === "selected"
        ? teamStudents.filter((s) => selectedIds.includes(s.id))
        : filtered;
    const header =
      "Admission No,Name,Class,Team,Attendance %,Days Present,Total Days,Stage Roles,Status";
    const csv = [
      header,
      ...rows.map((s) =>
        [
          `"${s.admissionNo}"`,
          `"${s.name.replace(/"/g, '""')}"`,
          `"${s.className}"`,
          `"${team.name}"`,
          `${s.attendancePct}%`,
          String(s.daysPresent),
          String(s.totalDays),
          String(s.rolesCount),
          `"${s.active ? "Active" : "Inactive"}"`,
        ].join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${team.id}-team-roster.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    onShowToast(`Exported ${rows.length} ${team.shortName} member(s)`);
  };

  const openAddModal = () => {
    setEditing(null);
    setNameInput("");
    setAdmInput(`KS-${130 + students.length + 1}`);
    setClassInput(STUDENT_CLASSES[2]);
    setAvatarInput("");
    setFormOpen(true);
  };

  const openEditModal = (student: StudentRecord) => {
    setEditing(student);
    setNameInput(student.name);
    setAdmInput(student.admissionNo);
    setClassInput(student.className);
    setAvatarInput(student.avatarUrl ?? "");
    setFormOpen(true);
  };

  const handleSaveStudent = (event: React.FormEvent) => {
    event.preventDefault();
    if (!nameInput.trim() || !admInput.trim()) return;
    const trimmedAvatar = avatarInput.trim();

    if (editing) {
      onUpdateStudent(editing.id, {
        name: nameInput.trim(),
        admissionNo: admInput.trim().toUpperCase(),
        className: classInput,
        avatarUrl: trimmedAvatar || null,
      });
    } else {
      onCreateStudent({
        name: nameInput.trim(),
        admissionNo: admInput.trim().toUpperCase(),
        className: classInput,
        avatarUrl: trimmedAvatar || undefined,
      });
    }
    setFormOpen(false);
  };

  const handleBulkStatus = (makeActive: boolean) => {
    if (selectedIds.length === 0) return;
    onSetStudentsActive(selectedIds, makeActive);
    setSelectedIds([]);
  };

  return (
    <div className="mt-7 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
      {/* Breadcrumb Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-700">Leader</span>
          <span className="text-slate-300" aria-hidden="true">
            ›
          </span>
          <span>{team.shortName}</span>
          <span className="text-slate-300" aria-hidden="true">
            ›
          </span>
          <span>Directory</span>
          <span className="text-slate-300" aria-hidden="true">
            ›
          </span>
          <span className="font-mono font-medium text-slate-800">
            /team/students
          </span>
          <button
            type="button"
            onClick={handleCopyPath}
            aria-label="Copy students route path"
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

        <div className="flex items-center gap-2">
          {isFetching && !isLoading && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-[#234B84] ring-1 ring-sky-200/80">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
              Syncing
            </span>
          )}
          <button
            type="button"
            onClick={() => handleExportCsv("filtered")}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Student
          </button>
        </div>
      </div>

      {/* Title, Subtitle & Stat Pills */}
      <div className="px-5 pb-5 pt-6 sm:px-7">
        <div className="flex items-center gap-2.5">
          <h1
            id="team-students-table-title"
            className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]"
          >
            Student Management System
          </h1>
          <Lock
            className="h-4 w-4 text-slate-400"
            aria-label="Team Leader Access"
          />
        </div>
        <p className="mt-1.5 text-sm text-slate-500">
          {team.name} roster for admission numbers, classes, and weekly
          attendance. Students do not require an email.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs">
            <span
              className={`h-2.5 w-2.5 rounded-full ${getTeamDotClass(team.color)}`}
              style={{ backgroundColor: getTeamColorHex(team.color) }}
              aria-hidden="true"
            />
            {team.name}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
            <Table2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {activeStudents.length} active records
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
            <Triangle className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            {avgAttendance}% avg attendance
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
            <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {watchlistCount} on watchlist
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
            <CheckCircle2
              className="h-3.5 w-3.5 text-sky-500"
              aria-hidden="true"
            />
            {totalRoles} stage roles
          </span>
        </div>

        {/* Segmented Tabs + Search / Class Filter Row */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Filter students by roster status"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1"
          >
            {TAB_OPTIONS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-60 sm:flex-initial">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or admission..."
                aria-label="Search team students"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
              />
            </div>

            <CustomSelect
              ariaLabel="Filter by class"
              size="sm"
              rounded="xl"
              value={classFilter}
              onChange={setClassFilter}
              className="w-36"
              options={[
                { value: "all", label: "All Classes" },
                ...STUDENT_CLASSES.map((className) => ({
                  value: className,
                  label: className,
                })),
              ]}
            />

            <button
              type="button"
              onClick={() => handleExportCsv("filtered")}
              aria-label="Export students CSV"
              title="Export CSV"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bulk Selection Action Strip */}
        {selectedIds.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-2 text-xs">
            <span className="font-semibold tabular-nums text-sky-900">
              {selectedIds.length} student(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportCsv("selected")}
                className="rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Export
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatus(true)}
                className="rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
              >
                Activate
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatus(false)}
                className="rounded-lg bg-white px-2.5 py-1 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
              >
                Deactivate
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 font-medium text-slate-500 hover:text-slate-800"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Spreadsheet-Style Table */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="team-students-table-title"
          className="table-wrapper mt-4 rounded-2xl border border-slate-200/90"
        >
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-xs font-medium text-slate-500">
              <tr>
                <th className="w-40 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                  <div className="flex items-center gap-3">
                    <RoundCheckbox
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      ariaLabel="Select all visible students"
                    />
                    <span>Admission No</span>
                  </div>
                </th>
                <th className="min-w-48 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                  <div className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>Student Name</span>
                  </div>
                </th>
                <th className="min-w-44 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                  <div className="flex items-center gap-1.5">
                    <Building2
                      className="h-3.5 w-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                    <span>Team</span>
                  </div>
                </th>
                <th className="min-w-32 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap
                      className="h-3.5 w-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                    <span>Class</span>
                  </div>
                </th>
                <th className="min-w-36 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                    <span>Attendance</span>
                  </div>
                </th>
                <th className="min-w-36 border-b border-slate-200/80 px-4 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="bg-white text-[13px]">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="border-b border-r border-slate-200/70 px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-4 w-4 rounded-full bg-slate-200" />
                        <div className="h-3.5 w-14 rounded bg-slate-200" />
                      </div>
                    </td>
                    <td className="border-b border-r border-slate-200/70 px-4 py-3">
                      <div className="h-3.5 w-36 rounded bg-slate-200" />
                    </td>
                    <td className="border-b border-r border-slate-200/70 px-4 py-3">
                      <div className="h-5 w-16 rounded-full bg-slate-100" />
                    </td>
                    <td className="border-b border-r border-slate-200/70 px-4 py-3">
                      <div className="h-3.5 w-12 rounded bg-slate-100" />
                    </td>
                    <td className="border-b border-r border-slate-200/70 px-4 py-3">
                      <div className="h-3.5 w-20 rounded bg-slate-100" />
                    </td>
                    <td className="border-b border-slate-200/70 px-4 py-3 text-right">
                      <div className="ml-auto h-6 w-20 rounded-lg bg-slate-100" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    No students match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((student) => {
                  const isChecked = selectedIds.includes(student.id);
                  return (
                    <tr
                      key={student.id}
                      className={`group transition hover:bg-sky-50/35 ${
                        isChecked ? "bg-sky-50/50" : ""
                      }`}
                    >
                      <th className="border-b border-r border-slate-200/70 px-4 py-2 font-mono text-xs font-semibold text-slate-700 group-last:border-b-0">
                        <div className="flex items-center gap-3">
                          <RoundCheckbox
                            checked={isChecked}
                            onChange={() => toggleSelect(student.id)}
                            ariaLabel={`Select ${student.name}`}
                          />
                          <Link
                            href={`/team/students/${student.id}`}
                            className="transition hover:text-[#234B84] hover:underline"
                          >
                            {student.admissionNo}
                          </Link>
                        </div>
                      </th>

                      <td className="border-b border-r border-slate-200/70 px-4 py-2 font-medium text-slate-900 group-last:border-b-0">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/team/students/${student.id}`}
                            className="flex min-w-0 items-center gap-2.5 transition hover:text-[#234B84] hover:underline"
                          >
                            <Avatar
                              name={student.name}
                              src={student.avatarUrl}
                              size="sm"
                              className="shrink-0"
                            />
                            <span className="truncate">
                              {student.name.replace(/ \(.*\)$/, "")}
                            </span>
                          </Link>
                          {!student.active && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                              Inactive
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="border-b border-r border-slate-200/70 px-4 py-2 group-last:border-b-0">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                          <span
                            className={`h-2 w-2 rounded-full ${getTeamDotClass(
                              team.color
                            )}`}
                            style={{ backgroundColor: getTeamColorHex(team.color) }}
                          />
                          {team.shortName}
                        </span>
                      </td>

                      <td className="border-b border-r border-slate-200/70 px-4 py-2 text-slate-600 group-last:border-b-0">
                        {student.className}
                      </td>

                      <td className="border-b border-r border-slate-200/70 px-4 py-2 tabular-nums group-last:border-b-0">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              student.attendancePct >= 80
                                ? "text-emerald-500"
                                : "text-amber-500"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-semibold text-slate-800">
                            {student.attendancePct}%
                          </span>
                          <span className="text-xs text-slate-400">
                            ({student.daysPresent}/{student.totalDays})
                          </span>
                        </div>
                      </td>

                      <td className="border-b border-slate-200/70 px-4 py-2 text-right group-last:border-b-0">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/team/students/${student.id}`}
                            aria-label={`View ${student.name} profile`}
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200/80 bg-sky-50/70 px-2.5 py-1 text-xs font-medium text-[#234B84] transition hover:bg-sky-100"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            Profile
                          </Link>
                          <button
                            type="button"
                            onClick={() => onIncrementRole(student.id)}
                            aria-label={`Log a stage role for ${student.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            Role
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            aria-label={`Edit ${student.name}`}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSetStudentsActive([student.id], !student.active)
                            }
                            aria-label={
                              student.active
                                ? `Deactivate ${student.name}`
                                : `Activate ${student.name}`
                            }
                            title={student.active ? "Deactivate" : "Reactivate"}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            {student.active ? (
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

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50/80 px-4 py-3 text-[11.5px] text-slate-500 ring-1 ring-slate-100">
          <ArrowDownUp
            className="h-3.5 w-3.5 text-slate-400"
            aria-hidden="true"
          />
          Need to fix absences?{" "}
          <button
            type="button"
            onClick={() => onNavigate("attendance")}
            className="font-semibold text-[#234B84] hover:underline"
          >
            Mark this week&apos;s attendance
          </button>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      <AdminModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Add New Student"}
        subtitle="Only Name, Admission Number, and Class are required. Email is not needed."
      >
        <form onSubmit={handleSaveStudent} className="space-y-4">
          <StudentAvatarPicker
            name={nameInput}
            value={avatarInput}
            onChange={setAvatarInput}
          />
          <div>
            <label
              htmlFor="team-st-form-name"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Student Name
            </label>
            <input
              id="team-st-form-name"
              type="text"
              required
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              placeholder="e.g. Fathima Nida / ഫാത്തിമ നിദ"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="team-st-form-adm"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Admission No
              </label>
              <input
                id="team-st-form-adm"
                type="text"
                required
                value={admInput}
                onChange={(event) => setAdmInput(event.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="team-st-form-class"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Class
              </label>
              <CustomSelect
                id="team-st-form-class"
                ariaLabel="Student Class"
                size="md"
                rounded="xl"
                value={classInput}
                onChange={setClassInput}
                options={STUDENT_CLASSES.map((className) => ({
                  value: className,
                  label: className,
                }))}
              />
            </div>
          </div>
          <div className="rounded-xl bg-sky-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-[#234B84]">
            This student will be enrolled in {team.name}. Their ADNO and class
            are enough to start marking attendance and participation.
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {editing ? "Save Changes" : "Add Student"}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
