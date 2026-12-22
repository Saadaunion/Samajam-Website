"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  Link2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Triangle,
  Upload,
  User,
  UserCheck,
  UserX,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import { StudentAvatarPicker } from "@/components/admin/shared/StudentAvatarPicker";
import {
  useBulkImportStudentsMutation,
  useBulkStudentStatusMutation,
  useCreateStudentMutation,
  useStudentsQuery,
  useUpdateStudentMutation,
} from "@/lib/hooks/useStudents";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import {
  SAMPLE_STUDENTS_CSV,
  STUDENT_CLASSES,
  type StudentRecord,
} from "@/lib/students-mock-data";
import {
  getTeamColorHex,
  getTeamDotClass,
  INITIAL_LEADERS,
} from "@/lib/teams-mock-data";

type SheetTab = "all" | "inactive" | string;

export function StudentsManagementClient() {
  const {
    data: students = [],
    isLoading,
    isFetching,
    isError,
    error: queryError,
    refetch,
  } = useStudentsQuery();
  const { data: teamsData, isLoading: isTeamsLoading } = useTeamsQuery();
  const dynamicTeams = useMemo(
    () => teamsData?.teams ?? [],
    [teamsData?.teams]
  );

  const tabOptions = useMemo<{ id: SheetTab; label: string }[]>(
    () => [
      { id: "all", label: "All Students" },
      ...dynamicTeams.map((t) => ({ id: t.id, label: t.shortName })),
      { id: "inactive", label: "Inactive" },
    ],
    [dynamicTeams]
  );

  const teamDotClass = (teamId: string): string => {
    const found = dynamicTeams.find((t) => t.id === teamId);
    return found ? getTeamDotClass(found.color) : "bg-slate-400";
  };

  const teamColorHex = (teamId: string): string | undefined => {
    const found = dynamicTeams.find((t) => t.id === teamId);
    return found ? getTeamColorHex(found.color) : undefined;
  };

  const teamShortName = (teamId: string): string => {
    if (!teamId) return "Unassigned";
    const found = dynamicTeams.find((t) => t.id === teamId);
    return found ? found.shortName : "Unassigned";
  };

  const createStudentMutation = useCreateStudentMutation();
  const bulkImportMutation = useBulkImportStudentsMutation();
  const updateStudentMutation = useUpdateStudentMutation();
  const bulkStatusMutation = useBulkStudentStatusMutation();

  const [activeTab, setActiveTab] = useState<SheetTab>("all");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Add / Edit Student Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [admInput, setAdmInput] = useState("");
  const [classInput, setClassInput] = useState<string>(STUDENT_CLASSES[2]);
  const [teamInput, setTeamInput] = useState<string>("");
  const [avatarInput, setAvatarInput] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (formOpen && !editing && !teamInput && dynamicTeams.length > 0) {
      setTeamInput(dynamicTeams[0].id);
    }
  }, [formOpen, editing, teamInput, dynamicTeams]);

  // Bulk CSV Import Modal
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_STUDENTS_CSV);
  const [csvError, setCsvError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (activeTab === "inactive") {
        if (s.active) return false;
      } else {
        if (!s.active) return false;
        if (activeTab !== "all" && s.teamId !== activeTab) return false;
      }
      if (classFilter !== "all" && s.className !== classFilter) return false;
      if (q) {
        const hay = `${s.admissionNo} ${s.name} ${s.className} ${teamShortName(
          s.teamId
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, activeTab, classFilter, search]);

  const activeStudentsCount = useMemo(
    () => students.filter((s) => s.active).length,
    [students]
  );

  const avgAttendance = useMemo(() => {
    const active = students.filter((s) => s.active);
    if (active.length === 0) return 0;
    const sum = active.reduce((acc, s) => acc + s.attendancePct, 0);
    return Math.round(sum / active.length);
  }, [students]);

  const allFilteredSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((s) => selectedIds.includes(s.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const visibleSet = new Set(filteredStudents.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => {
        const merged = new Set([...prev, ...filteredStudents.map((s) => s.id)]);
        return Array.from(merged);
      });
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkStatus = async (makeActive: boolean) => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    try {
      await bulkStatusMutation.mutateAsync({
        ids: selectedIds,
        active: makeActive,
      });
      showToast(
        `${count} student(s) marked ${makeActive ? "Active" : "Inactive"}`
      );
      setSelectedIds([]);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update student status"
      );
    }
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/admin/students");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1600);
      showToast("Copied route /admin/students");
    } catch {
      showToast("Route: /admin/students");
    }
  };

  const openAddModal = () => {
    setEditing(null);
    setFormError(null);
    setNameInput("");
    setAdmInput(`KS-${101 + students.length}`);
    setClassInput("FS1");
    setTeamInput(
      activeTab !== "all" && activeTab !== "inactive"
        ? activeTab
        : (dynamicTeams[0]?.id ?? "")
    );
    setAvatarInput("");
    setFormOpen(true);
  };

  const openEditModal = (s: StudentRecord) => {
    setEditing(s);
    setFormError(null);
    setNameInput(s.name);
    setAdmInput(s.admissionNo);
    setClassInput(s.className);
    setTeamInput(s.teamId);
    setAvatarInput(s.avatarUrl ?? "");
    setFormOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameInput.trim();
    const normalizedAdm = admInput.trim().toUpperCase();
    const trimmedClass = classInput.trim();
    const trimmedAvatar = avatarInput.trim();

    if (!trimmedName || !normalizedAdm || !trimmedClass) {
      setFormError("Name, Admission No, and Class are required.");
      return;
    }

    setFormError(null);

    try {
      if (editing) {
        await updateStudentMutation.mutateAsync({
          id: editing.id,
          name: trimmedName,
          admissionNo: normalizedAdm,
          className: trimmedClass,
          teamId: teamInput,
          avatarUrl: trimmedAvatar || null,
        });
        showToast(`Updated ${trimmedName}`);
      } else {
        const { student } = await createStudentMutation.mutateAsync({
          name: trimmedName,
          admissionNo: normalizedAdm,
          className: trimmedClass,
          teamId: teamInput,
          avatarUrl: trimmedAvatar || undefined,
        });
        showToast(`Added ${student.name} (${student.admissionNo})`);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save student"
      );
    }
  };

  const handleToggleSingleStatus = async (s: StudentRecord) => {
    try {
      await updateStudentMutation.mutateAsync({
        id: s.id,
        active: !s.active,
      });
      showToast(`${s.name} marked ${s.active ? "Inactive" : "Active"}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update student status"
      );
    }
  };

  const existingAdmissionSet = useMemo(
    () => new Set(students.map((s) => s.admissionNo.trim().toUpperCase())),
    [students]
  );

  const parsedCsvRows = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return [];
    const startIdx = lines[0].toLowerCase().includes("admission") ? 1 : 0;
    const seenInCsv = new Set<string>();

    return lines.slice(startIdx).map((line, idx) => {
      const [
        rawName = "",
        rawAdm = "",
        rawClass = "FS1",
        rawTeam = "",
        rawAvatar = "",
      ] = line.split(",").map((c) => c.trim());
      const normalizedAdm = rawAdm.toUpperCase();
      const matchedTeam =
        dynamicTeams.find(
          (t) =>
            t.name.toLowerCase() === rawTeam.toLowerCase() ||
            t.shortName.toLowerCase() === rawTeam.toLowerCase() ||
            t.id === rawTeam
        ) ?? dynamicTeams[0];

      const hasRequired = Boolean(rawName && normalizedAdm && rawClass);
      const isDuplicate =
        Boolean(normalizedAdm) &&
        (existingAdmissionSet.has(normalizedAdm) ||
          seenInCsv.has(normalizedAdm));

      if (normalizedAdm) {
        seenInCsv.add(normalizedAdm);
      }

      const valid = hasRequired && !isDuplicate;
      return {
        key: idx,
        name: rawName,
        admissionNo: normalizedAdm,
        className: rawClass,
        teamId: matchedTeam?.id ?? "",
        teamLabel: matchedTeam ? matchedTeam.shortName : "Unassigned",
        avatarUrl: rawAvatar || undefined,
        hasRequired,
        isDuplicate,
        valid,
      };
    });
  }, [csvText, existingAdmissionSet, dynamicTeams]);

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_STUDENTS_CSV], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "samajam-students-sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async () => {
    const valid = parsedCsvRows.filter((r) => r.valid);
    if (valid.length === 0) return;

    setCsvError(null);
    try {
      const result = await bulkImportMutation.mutateAsync(
        valid.map((r) => ({
          admissionNo: r.admissionNo,
          name: r.name,
          className: r.className,
          teamId: r.teamId,
          avatarUrl: r.avatarUrl,
        }))
      );
      setCsvOpen(false);
      if (result.skippedCount > 0) {
        showToast(
          `Imported ${result.insertedCount} students (${result.skippedCount} duplicate skipped)`
        );
      } else {
        showToast(`Imported ${result.insertedCount} students from CSV`);
      }
    } catch (err) {
      setCsvError(
        err instanceof Error ? err.message : "Failed to import CSV students"
      );
    }
  };

  const handleExportStudentsCsv = () => {
    const header = "Admission No,Name,Class,Team,Attendance %,Status";
    const rows = filteredStudents.map(
      (s) =>
        `"${s.admissionNo}","${s.name.replace(/"/g, '""')}","${s.className
        }","${teamShortName(s.teamId)}",${s.attendancePct}%,"${s.active ? "Active" : "Inactive"
        }"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "samajam-students-directory.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredStudents.length} student rows`);
  };

  const handleSidebarTeamSelect = (teamId: string) => {
    if (
      teamId === "team-haritha" ||
      teamId === "team-neela" ||
      teamId === "team-surya" ||
      teamId === "team-aruna"
    ) {
      setActiveTab(teamId);
    } else {
      setActiveTab("all");
    }
  };

  return (
    <AdminShell
      activeNavId="students"
      selectedTeamId={activeTab.startsWith("team-") ? activeTab : "all"}
      onSelectTeam={handleSidebarTeamSelect}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Floating White Spreadsheet Sheet over .samajam-admin-bg Gradient */}
      <div className="mt-7 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Breadcrumb Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Admin</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>...</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>Directory</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span className="font-mono font-medium text-slate-800">
              /students-management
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
            <button
              type="button"
              onClick={() => {
                setCsvError(null);
                setCsvOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              Bulk CSV Import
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

        {/* Title, Subtitle & 3 Stat Pills */}
        <div className="px-5 pt-6 pb-5 sm:px-7">
          <div className="flex items-center gap-2.5">
            <h1
              id="students-table-title"
              className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]"
            >
              Student Management System
            </h1>
            <Lock
              className="h-4 w-4 text-slate-400"
              aria-label="Admin & Leader Access"
            />
          </div>
          <p className="mt-1.5 text-sm text-slate-500">
            Student directory for admission numbers, classes, teams, and weekly
            attendance. Students do not require an email.
          </p>

          {/* 3 Rounded Pills matching reference ("10 contributors", "1,230 records", "144 upvotes") */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs">
              <span className="flex -space-x-1.5" aria-hidden="true">
                {INITIAL_LEADERS.slice(0, 3).map((ldr) => (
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
              12 team leaders
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
              <Table2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {isLoading ? (
                <span className="h-3 w-20 animate-pulse rounded bg-slate-200" />
              ) : (
                `${activeStudentsCount} active records`
              )}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs tabular-nums">
              <Triangle
                className="h-3 w-3 text-emerald-600"
                aria-hidden="true"
              />
              {isLoading ? (
                <span className="h-3 w-24 animate-pulse rounded bg-slate-200" />
              ) : (
                `${avgAttendance}% avg attendance`
              )}
            </span>

            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/90 bg-sky-50/80 px-2.5 py-1 text-[11px] font-medium text-sky-700">
                <RefreshCw
                  className="h-3 w-3 animate-spin"
                  aria-hidden="true"
                />
                Syncing
              </span>
            )}
          </div>

          {/* Segmented Tabs + Search / Class Filter Row */}
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter students by team or status"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1"
            >
              {tabOptions.map((tab) => {
                const isActive = activeTab === tab.id;
                const isTeamTab = tab.id !== "all" && tab.id !== "inactive";
                const hex = isTeamTab ? teamColorHex(tab.id) : undefined;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${isActive
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-900"
                      }`}
                  >
                    {isTeamTab && (
                      <span
                        className={`h-2 w-2 rounded-full ${teamDotClass(tab.id)}`}
                        style={hex ? { backgroundColor: hex } : undefined}
                        aria-hidden="true"
                      />
                    )}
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
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name or admission..."
                  aria-label="Search students"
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
                  ...STUDENT_CLASSES.map((c) => ({ value: c, label: c })),
                ]}
              />

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                aria-label="Refresh students"
                title="Refresh students"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={handleExportStudentsCsv}
                aria-label="Export students CSV"
                title="Export CSV"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {isError && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {queryError instanceof Error
                  ? queryError.message
                  : "Failed to load students."}
              </span>
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-lg bg-white px-3 py-1 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          )}

          {/* Bulk Selection Action Strip */}
          {selectedIds.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-2 text-xs">
              <span className="font-semibold text-sky-900 tabular-nums">
                {selectedIds.length} student(s) selected
              </span>
              <div className="flex items-center gap-2">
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
            aria-labelledby="students-table-title"
            className="table-wrapper mt-4 rounded-2xl border border-slate-200/90"
          >
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-medium text-slate-500">
                <tr>
                  <th className="w-24 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                    <div className="flex items-center gap-3">
                      <RoundCheckbox
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        ariaLabel="Select all visible students"
                      />
                      <span>SL No</span>
                    </div>
                  </th>
                  <th className="w-36 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                    Admission No
                  </th>
                  <th className="min-w-48 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>Student Name</span>
                    </div>
                  </th>
                  <th className="min-w-44 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <Building2
                          className="h-3.5 w-3.5 text-slate-400"
                          aria-hidden="true"
                        />
                        <span>Team</span>
                      </span>
                      <span className="group relative inline-flex items-center">
                        <Link2
                          className="h-3.5 w-3.5 text-slate-400"
                          aria-hidden="true"
                        />
                        <span className="pointer-events-none absolute right-0 top-6 z-20 hidden whitespace-nowrap rounded-full bg-[#11151C] px-2.5 py-1 text-[11px] font-medium text-white shadow-lg group-hover:inline-flex items-center gap-1">
                          Linked records ›
                        </span>
                      </span>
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
                  Array.from({ length: 8 }).map((_, idx) => (
                    <tr key={`skeleton-${idx}`} className="animate-pulse">
                      <td className="border-b border-r border-slate-200/70 px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-4 w-4 rounded-full bg-slate-200" />
                          <div className="h-3.5 w-6 rounded bg-slate-200" />
                        </div>
                      </td>
                      <td className="border-b border-r border-slate-200/70 px-4 py-3">
                        <div className="h-3.5 w-16 rounded bg-slate-200" />
                      </td>
                      <td className="border-b border-r border-slate-200/70 px-4 py-3">
                        <div className="h-3.5 w-36 rounded bg-slate-200" />
                      </td>
                      <td className="border-b border-r border-slate-200/70 px-4 py-3">
                        <div className="h-5 w-20 rounded-full bg-slate-200" />
                      </td>
                      <td className="border-b border-r border-slate-200/70 px-4 py-3">
                        <div className="h-3.5 w-14 rounded bg-slate-200" />
                      </td>
                      <td className="border-b border-r border-slate-200/70 px-4 py-3">
                        <div className="h-3.5 w-24 rounded bg-slate-200" />
                      </td>
                      <td className="border-b border-slate-200/70 px-4 py-3 text-right">
                        <div className="ml-auto h-6 w-28 rounded-lg bg-slate-200" />
                      </td>
                    </tr>
                  ))
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-sm text-slate-500"
                    >
                      No students match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s, idx) => {
                    const isChecked = selectedIds.includes(s.id);
                    return (
                      <tr
                        key={s.id}
                        className={`group transition hover:bg-sky-50/35 ${isChecked ? "bg-sky-50/50" : ""
                          }`}
                      >
                        <td className="border-b border-r border-slate-200/70 px-4 py-2 font-mono text-xs font-medium text-slate-500 group-last:border-b-0">
                          <div className="flex items-center gap-3">
                            <RoundCheckbox
                              checked={isChecked}
                              onChange={() => toggleRow(s.id)}
                              ariaLabel={`Select ${s.name}`}
                            />
                            <span>{idx + 1}</span>
                          </div>
                        </td>
                        <th className="border-b border-r border-slate-200/70 px-4 py-2 font-mono text-xs font-semibold text-slate-700 group-last:border-b-0">
                          <Link
                            href={`/admin/students/${s.id}`}
                            className="transition hover:text-[#234B84] hover:underline"
                          >
                            {s.admissionNo}
                          </Link>
                        </th>

                        <td className="border-b border-r border-slate-200/70 px-4 py-2 font-medium text-slate-900 group-last:border-b-0">
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/admin/students/${s.id}`}
                              className="flex min-w-0 items-center gap-2.5 transition hover:text-[#234B84] hover:underline"
                            >
                              <Avatar
                                name={s.name}
                                src={s.avatarUrl}
                                size="sm"
                                className="shrink-0"
                              />
                              <span className="truncate">{s.name}</span>
                            </Link>
                            {!s.active && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                Inactive
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="border-b border-r border-slate-200/70 px-4 py-2 group-last:border-b-0">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                            <span
                              className={`h-2 w-2 rounded-full ${teamDotClass(
                                s.teamId
                              )}`}
                              style={
                                teamColorHex(s.teamId)
                                  ? { backgroundColor: teamColorHex(s.teamId) }
                                  : undefined
                              }
                            />
                            {teamShortName(s.teamId)}
                          </span>
                        </td>

                        <td className="border-b border-r border-slate-200/70 px-4 py-2 text-slate-600 group-last:border-b-0">
                          {s.className}
                        </td>

                        <td className="border-b border-r border-slate-200/70 px-4 py-2 tabular-nums group-last:border-b-0">
                          <div className="flex items-center gap-2">
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${s.attendancePct >= 80
                                ? "text-emerald-500"
                                : "text-amber-500"
                                }`}
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-slate-800">
                              {s.attendancePct}%
                            </span>
                            <span className="text-xs text-slate-400">
                              ({s.daysPresent}/{s.totalDays})
                            </span>
                          </div>
                        </td>

                        <td className="border-b border-slate-200/70 px-4 py-2 text-right group-last:border-b-0">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Link
                              href={`/admin/students/${s.id}`}
                              aria-label={`View ${s.name} profile`}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-200/80 bg-sky-50/70 px-2.5 py-1 text-xs font-medium text-[#234B84] transition hover:bg-sky-100"
                            >
                              <Eye className="h-3 w-3" aria-hidden="true" />
                              Profile
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditModal(s)}
                              aria-label={`Edit ${s.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                              <Pencil className="h-3 w-3" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSingleStatus(s)}
                              aria-label={
                                s.active
                                  ? `Deactivate ${s.name}`
                                  : `Activate ${s.name}`
                              }
                              title={s.active ? "Deactivate" : "Reactivate"}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                            >
                              {s.active ? (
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
          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}
          <StudentAvatarPicker
            name={nameInput}
            value={avatarInput}
            onChange={setAvatarInput}
            disabled={
              createStudentMutation.isPending || updateStudentMutation.isPending
            }
          />
          <div>
            <label
              htmlFor="st-form-name"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Student Name
            </label>
            <input
              id="st-form-name"
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g. Fathima Nida / ഫാത്തിമ നിദ"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-sky-600 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="st-form-adm"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Admission No
              </label>
              <input
                id="st-form-adm"
                type="text"
                required
                value={admInput}
                onChange={(e) => setAdmInput(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="st-form-class"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Class
              </label>
              <CustomSelect
                id="st-form-class"
                ariaLabel="Student Class"
                size="md"
                rounded="xl"
                value={classInput}
                onChange={setClassInput}
                options={STUDENT_CLASSES.map((c) => ({ value: c, label: c }))}
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="st-form-team"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Team
            </label>
            <CustomSelect
              id="st-form-team"
              ariaLabel="Assign Team"
              size="md"
              rounded="xl"
              direction="up"
              value={teamInput}
              onChange={setTeamInput}
              options={
                dynamicTeams.length > 0
                  ? [
                    ...dynamicTeams.map((t) => ({
                      value: t.id,
                      label: t.name,
                      dotClass: getTeamDotClass(t.color),
                      dotColor: getTeamColorHex(t.color),
                    })),
                    { value: "", label: "Unassigned" },
                  ]
                  : [
                    {
                      value: "",
                      label: isTeamsLoading
                        ? "Loading teams..."
                        : "Unassigned",
                    },
                  ]
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={
                createStudentMutation.isPending || updateStudentMutation.isPending
              }
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                createStudentMutation.isPending || updateStudentMutation.isPending
              }
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {createStudentMutation.isPending || updateStudentMutation.isPending
                ? editing
                  ? "Saving..."
                  : "Adding..."
                : editing
                  ? "Save Changes"
                  : "Add Student"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Bulk CSV Import Modal */}
      <AdminModal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        title="Bulk CSV Student Import"
        subtitle="Upload a .csv file or paste rows (Name, Admission No, Class, Team)."
      >
        <div className="space-y-4">
          {csvError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{csvError}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              Choose CSV File
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileUpload}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={handleDownloadSampleCsv}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Sample CSV
            </button>
          </div>

          <div>
            <label
              htmlFor="csv-import-box"
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              CSV Rows
            </label>
            <textarea
              id="csv-import-box"
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 font-mono text-xs focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div className="max-h-40 overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Adm No</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Team</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedCsvRows.map((row) => (
                  <tr key={row.key}>
                    <td className="px-3 py-1.5 font-medium text-slate-900">
                      {row.name || "—"}
                    </td>
                    <td className="px-3 py-1.5 font-mono">
                      {row.admissionNo || "—"}
                    </td>
                    <td className="px-3 py-1.5">{row.className}</td>
                    <td className="px-3 py-1.5">{row.teamLabel}</td>
                    <td className="px-3 py-1.5">
                      {row.valid ? (
                        <span className="font-semibold text-emerald-700">
                          Ready
                        </span>
                      ) : row.isDuplicate ? (
                        <span className="font-semibold text-amber-600">
                          Duplicate
                        </span>
                      ) : (
                        <span className="font-semibold text-rose-600">
                          Missing
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCsvOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImportCsv}
              disabled={
                bulkImportMutation.isPending ||
                parsedCsvRows.filter((r) => r.valid).length === 0
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              {bulkImportMutation.isPending
                ? "Importing..."
                : `Import ${parsedCsvRows.filter((r) => r.valid).length} Students`}
            </button>
          </div>
        </div>
      </AdminModal>
    </AdminShell>
  );
}
