"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Edit3,
  FileImage,
  GraduationCap,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { getTeamMetaMap } from "@/lib/analytics-mock-data";
import {
  useAssignProgrammeRoleMutation,
  useCreateProgrammeMutation,
  useProgrammesQuery,
  useRemoveProgrammeRoleMutation,
  useUpdateProgrammeMutation,
} from "@/lib/hooks/useProgrammes";
import { useStudentsQuery } from "@/lib/hooks/useStudents";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import { INITIAL_SETTINGS_STATE } from "@/lib/settings-mock-data";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";

type ProgrammeStatusFilter = "all" | "planned" | "done";

export function ProgrammesManagementClient() {
  const {
    data: programmes = [],
    isLoading,
    isFetching,
    isError,
    error: queryError,
    refetch,
  } = useProgrammesQuery();
  const { data: allStudents = [] } = useStudentsQuery();
  const { data: teamsData } = useTeamsQuery();

  const createProgrammeMutation = useCreateProgrammeMutation();
  const updateProgrammeMutation = useUpdateProgrammeMutation();
  const assignRoleMutation = useAssignProgrammeRoleMutation();
  const removeRoleMutation = useRemoveProgrammeRoleMutation();

  const dynamicTeams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);

  const [selectedId, setSelectedId] = useState<string>("");
  const [statusFilter, setStatusFilter] =
    useState<ProgrammeStatusFilter>("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Assign role bar state
  const [assignRole, setAssignRole] = useState<string>("Speaker");
  const [assignStudentId, setAssignStudentId] = useState<string>("");
  const [assignSpeechTopic, setAssignSpeechTopic] = useState<string>("");

  // Edit details modal
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editTopic, setEditTopic] = useState("");
  const [editType, setEditType] = useState<"general" | "team" | "special">(
    "team"
  );
  const [editTeamId, setEditTeamId] = useState("");
  const [editDate, setEditDate] = useState("2026-12-08");
  const [editVenue, setEditVenue] = useState("Main Samajam Hall");
  const [editNotes, setEditNotes] = useState("");

  // Add programme modal
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [newType, setNewType] = useState<"general" | "team" | "special">(
    "team"
  );
  const [newTeamId, setNewTeamId] = useState("");
  const [newDate, setNewDate] = useState("2027-02-02");
  const [newVenue, setNewVenue] = useState("Main Samajam Hall");
  const [newNotes, setNewNotes] = useState("");

  const teamMetaMap = useMemo(() => {
    const base = getTeamMetaMap();
    for (const t of dynamicTeams) {
      base[t.id] = {
        id: t.id,
        name: t.name,
        shortName: t.shortName,
        dotClass: getTeamDotClass(t.color),
        barClass: getTeamDotClass(t.color),
        strokeHex: "#0EA5E9",
        avatarGradient: "from-sky-500 to-blue-600",
      };
    }
    return base;
  }, [dynamicTeams]);

  const activeStudents = useMemo(
    () => allStudents.filter((s) => s.active),
    [allStudents]
  );

  useEffect(() => {
    if (!assignStudentId && activeStudents.length > 0) {
      setAssignStudentId(activeStudents[0].id);
    }
  }, [assignStudentId, activeStudents]);

  useEffect(() => {
    if (!newTeamId && dynamicTeams.length > 0) {
      setNewTeamId(dynamicTeams[0].id);
    }
  }, [newTeamId, dynamicTeams]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const filteredProgrammes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return programmes.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (teamFilter !== "all" && p.teamId !== teamFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.topic.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [programmes, statusFilter, teamFilter, search]);

  const activeProgramme = useMemo(() => {
    return (
      filteredProgrammes.find((p) => p.id === selectedId) ??
      filteredProgrammes[0] ??
      programmes[0]
    );
  }, [filteredProgrammes, programmes, selectedId]);

  const spotlightProgramme = programmes[0];

  const handleOpenEdit = () => {
    if (!activeProgramme) return;
    setEditTitle(activeProgramme.title);
    setEditTopic(activeProgramme.topic);
    setEditType(activeProgramme.type);
    setEditTeamId(activeProgramme.teamId ?? dynamicTeams[0]?.id ?? "");
    setEditDate(activeProgramme.date);
    setEditVenue(activeProgramme.venue);
    setEditNotes(activeProgramme.notes);
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProgramme || !editTitle.trim()) return;
    try {
      await updateProgrammeMutation.mutateAsync({
        id: activeProgramme.id,
        title: editTitle.trim(),
        topic: editTopic.trim() || activeProgramme.topic,
        type: editType,
        teamId: editType === "team" ? editTeamId : undefined,
        date: editDate || activeProgramme.date,
        venue: editVenue.trim() || "Main Samajam Hall",
      });
      setEditOpen(false);
      showToast("Updated programme details");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update programme"
      );
    }
  };

  const handleAddProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const { programme } = await createProgrammeMutation.mutateAsync({
        title: newTitle.trim(),
        topic: newTopic.trim() || "Weekly Samajam Theme",
        date: newDate || "2027-02-02",
        venue: newVenue.trim() || "Main Samajam Hall",
        type: newType,
        teamId: newType === "team" ? newTeamId : undefined,
      });
      setSelectedId(programme.id);
      setAddOpen(false);
      setNewTitle("");
      setNewTopic("");
      setNewNotes("");
      showToast(`Added "${programme.title}"`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to create programme"
      );
    }
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProgramme) return;
    const student =
      activeStudents.find((s) => s.id === assignStudentId) ?? activeStudents[0];
    if (!student) return;

    try {
      await assignRoleMutation.mutateAsync({
        programmeId: activeProgramme.id,
        role: assignRole,
        studentId: student.id,
        studentName: student.name,
        className: student.className,
        teamId: student.teamId,
        speechTitle: assignSpeechTopic.trim() || undefined,
      });
      setAssignSpeechTopic("");
      showToast(`Assigned ${assignRole} to ${student.name.split(" (")[0]}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to assign role"
      );
    }
  };

  const handleRemoveRole = async (roleId: string) => {
    if (!activeProgramme) return;
    try {
      await removeRoleMutation.mutateAsync({
        programmeId: activeProgramme.id,
        roleId,
      });
      showToast("Removed role assignment");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to remove role"
      );
    }
  };

  const handleTogglePosterReady = async () => {
    if (!activeProgramme) return;
    const nextReady = !activeProgramme.posterReady;
    try {
      await updateProgrammeMutation.mutateAsync({
        id: activeProgramme.id,
        posterReady: nextReady,
      });
      showToast(
        nextReady
          ? "Marked poster ready for distribution"
          : "Marked poster as pending"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update poster status"
      );
    }
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/admin/programmes");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
      showToast("Copied /admin/programmes");
    } catch {
      showToast("Route: /admin/programmes");
    }
  };

  const roleTarget = 6;
  const currentRolesCount = activeProgramme?.roles.length ?? 0;
  const readinessPct = Math.min(
    100,
    Math.round((currentRolesCount / roleTarget) * 100)
  );

  return (
    <AdminShell
      activeNavId="programmes"
      selectedTeamId={teamFilter}
      onSelectTeam={setTeamFilter}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Hero Strip */}
      <section className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-md ring-1 ring-white/20">
            <span
              className="h-2 w-2 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            PROGRAMMES &amp; ROLES · TUESDAY CYCLE
          </div>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Programmes &amp; Roles
          </h1>
          <p className="mt-2 max-w-xl text-sm text-sky-100/90">
            Manage Tuesday programme topics, assign inaugurators, chairpersons,
            anchors, speakers, and sync role lineups directly to Weekly Posters.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search programme or topic..."
                aria-label="Search Tuesday programmes"
                className="w-60 rounded-full border border-white/25 bg-white/15 py-2 pl-9 pr-4 text-sm text-white placeholder:text-white/65 backdrop-blur-md focus:border-white/50 focus:bg-white/20 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4 text-sky-300" aria-hidden="true" />
              Add Programme
            </button>
          </div>
        </div>

        {/* Right 3-Layer Stacked Frosted Glass Hero Card */}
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

            {spotlightProgramme ? (
              <div className="relative rounded-[24px] border border-white/30 bg-gradient-to-br from-sky-300/35 via-sky-400/25 to-blue-600/30 p-6 text-white shadow-xl shadow-blue-950/15 backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-white/95">
                    UPCOMING TUESDAY · SLOT #{spotlightProgramme.sequenceNo}
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white ring-1 ring-white/20">
                    {spotlightProgramme.dateDisplay}
                  </span>
                </div>

                <div className="my-4">
                  <p className="text-lg font-semibold tracking-tight text-white">
                    {spotlightProgramme.title}
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-sky-50/90">
                    {spotlightProgramme.topic}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-white/90">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {spotlightProgramme.roles.length} roles assigned
                  </span>
                  <Link
                    href={`/admin/programmes/${spotlightProgramme.id}`}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-900 shadow-sm transition hover:bg-sky-50"
                  >
                    Open Programme Detail
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="relative animate-pulse rounded-[24px] border border-white/30 bg-gradient-to-br from-sky-300/35 via-sky-400/25 to-blue-600/30 p-6 text-white shadow-xl shadow-blue-950/15 backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-3.5 w-40 rounded bg-white/30" />
                  <div className="h-5 w-24 rounded-full bg-white/25" />
                </div>
                <div className="my-5 space-y-2">
                  <div className="h-5 w-52 rounded bg-white/35" />
                  <div className="h-3 w-40 rounded bg-white/25" />
                </div>
                <div className="flex items-center justify-between">
                  <div className="h-3.5 w-28 rounded bg-white/25" />
                  <div className="h-7 w-36 rounded-full bg-white/40" />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Floating White Split Programmes Workspace */}
      <section className="mt-7 min-h-[calc(100dvh-8.5rem)] overflow-visible rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Breadcrumb & View Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Admin</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>Cycle</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span className="font-mono font-medium text-slate-800">
              /programmes
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              aria-label="Copy programmes route path"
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

          <div className="flex flex-wrap items-center gap-2">
            <CustomSelect
              ariaLabel="Select programme"
              size="sm"
              rounded="full"
              iconVariant="chevrons"
              className="w-full sm:w-72"
              value={activeProgramme?.id ?? ""}
              onChange={(programmeId) => setSelectedId(programmeId)}
              leftIcon={
                <CalendarDays
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              }
              options={filteredProgrammes.map((prog) => ({
                value: prog.id,
                label: `#${prog.sequenceNo} · ${prog.title}`,
                dotClass: prog.teamId
                  ? teamMetaMap[prog.teamId]?.dotClass ?? "bg-slate-400"
                  : "bg-slate-400",
              }))}
            />

            <div className="inline-flex items-center rounded-full bg-slate-100 p-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "planned", label: "Upcoming" },
                  { id: "done", label: "Completed" },
                ] as const
              ).map((t) => {
                const active = statusFilter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(t.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-white font-semibold text-slate-950 shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-200">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Syncing
              </span>
            )}
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-label="Refresh programmes"
              title="Refresh programmes"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
            <Link
              href="/admin/posters"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#234B84] transition hover:bg-sky-50"
            >
              <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
              Generate Poster
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Programme Detail & Role Assignments Inspector */}
        <div className="grid grid-cols-1">
          {isError && (
            <div
              role="alert"
              className="m-5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700"
            >
              <span>
                {queryError instanceof Error
                  ? queryError.message
                  : "Failed to load programmes."}
              </span>
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-lg bg-white px-3 py-1 font-semibold ring-1 ring-rose-200 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          )}

          {isLoading && (
            <div className="animate-pulse space-y-5 p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-4 w-32 rounded-full bg-slate-200" />
                  <div className="h-7 w-72 rounded bg-slate-200" />
                </div>
                <div className="h-9 w-32 rounded-full bg-slate-200" />
              </div>
              <div className="h-24 rounded-2xl bg-slate-100" />
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-xl bg-slate-100" />
                ))}
              </div>
            </div>
          )}

          {/* Right Programme Detail & Role Assignments Inspector */}
          {!isLoading && activeProgramme && (
            <div className="min-w-0 p-5 sm:p-7">
              {/* Top Programme Header */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      Slot #{activeProgramme.sequenceNo}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      {activeProgramme.dateDisplay} ·{" "}
                      {activeProgramme.meetingTime}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {activeProgramme.venue}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <h2
                      id="programme-roles-title"
                      className="text-2xl font-semibold tracking-tight text-slate-900"
                    >
                      {activeProgramme.title}
                    </h2>
                    <BadgeCheck
                      className="h-5 w-5 fill-[#2563EB] text-white"
                      aria-label="Programme Record"
                    />
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#234B84]">
                    Topic: {activeProgramme.topic}
                  </p>
                  {activeProgramme.notes && (
                    <p className="mt-1 text-xs text-slate-500">
                      {activeProgramme.notes}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/admin/programmes/${activeProgramme.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#234B84] transition hover:bg-sky-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Open Programme Detail
                  </Link>
                  <button
                    type="button"
                    onClick={handleOpenEdit}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Details
                  </button>
                  <Link
                    href="/admin/posters"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    Open in Poster Generator
                  </Link>
                </div>
              </div>

              {/* 3 Summary Metric Cards */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-500">
                      Role Readiness
                    </span>
                    <span className="font-semibold tabular-nums text-slate-900">
                      {currentRolesCount}/{roleTarget} assigned
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#234B84] to-[#4BA5E2] transition-all"
                      style={{ width: `${Math.max(8, readinessPct)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-500">
                      Attendance
                    </span>
                    <Link
                      href="/admin/attendance"
                      className="font-semibold text-[#234B84] hover:underline"
                    >
                      Quick Review →
                    </Link>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    {activeProgramme.attendanceLabel}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-500">
                      Weekly Poster
                    </span>
                    <button
                      type="button"
                      onClick={handleTogglePosterReady}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        activeProgramme.posterReady
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                      }`}
                    >
                      {activeProgramme.posterReady ? "Ready" : "Draft"}
                    </button>
                  </div>
                  <Link
                    href="/admin/posters"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-800 hover:text-[#234B84]"
                  >
                    Pre-fill in Poster Generator →
                  </Link>
                </div>
              </div>

              {/* Assign Role Bar */}
              <form
                onSubmit={handleAssignRole}
                className="mt-6 rounded-2xl border border-slate-200/85 bg-slate-50/60 p-4"
              >
                <p className="mb-2.5 text-xs font-semibold text-slate-800">
                  Assign Programme Role
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-3">
                    <CustomSelect
                      ariaLabel="Select role"
                      size="sm"
                      value={assignRole}
                      onChange={setAssignRole}
                      options={INITIAL_SETTINGS_STATE.rolePresets.map((r) => ({
                        value: r,
                        label: r,
                      }))}
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <CustomSelect
                      ariaLabel="Select student"
                      size="sm"
                      value={assignStudentId}
                      onChange={setAssignStudentId}
                      options={activeStudents.map((st) => ({
                        value: st.id,
                        label: `${st.name.split(" (")[0]} (${st.className})`,
                        dotClass: teamMetaMap[st.teamId]?.dotClass,
                      }))}
                    />
                  </div>
                  <input
                    type="text"
                    value={assignSpeechTopic}
                    onChange={(e) => setAssignSpeechTopic(e.target.value)}
                    placeholder="Speech title or cue (optional)"
                    aria-label="Speech title or cue"
                    className="sm:col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#12161E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Assign
                  </button>
                </div>
              </form>

              {/* Role Assignments Table */}
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="programme-roles-title"
                className="table-wrapper mt-4 rounded-2xl border border-slate-200/90"
              >
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="bg-slate-50/90 text-xs font-medium text-slate-500">
                    <tr>
                      <th
                        scope="col"
                        className="w-36 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                      >
                        Role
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
                        className="min-w-32 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                      >
                        <div className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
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
                        className="min-w-48 border-b border-r border-slate-200/80 px-4 py-3 font-medium"
                      >
                        Speech Topic / Cue
                      </th>
                      <th
                        scope="col"
                        className="w-20 border-b border-slate-200/80 px-4 py-3 text-right font-medium"
                      >
                        Remove
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white text-[13px]">
                    {activeProgramme.roles.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-10 text-center text-sm text-slate-500"
                        >
                          No roles assigned yet. Use the Assign Role bar above.
                        </td>
                      </tr>
                    ) : (
                      activeProgramme.roles.map((r) => {
                        const meta = teamMetaMap[r.teamId];
                        const studentObj = allStudents.find(
                          (st) => st.id === r.studentId
                        );
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="border-r border-slate-100 px-4 py-3">
                              <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-[#234B84] ring-1 ring-inset ring-sky-200/80">
                                {r.role}
                              </span>
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <Avatar
                                  name={r.studentName}
                                  src={studentObj?.avatarUrl}
                                  size="sm"
                                  fallbackGradient={
                                    meta?.avatarGradient ??
                                    "from-sky-500 to-blue-600"
                                  }
                                />
                                <span className="font-medium text-slate-900">
                                  {r.studentName}
                                </span>
                              </div>
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3">
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 shadow-2xs">
                                <span
                                  className={`h-2 w-2 rounded-full ${
                                    meta?.dotClass ?? "bg-slate-400"
                                  }`}
                                  aria-hidden="true"
                                />
                                {meta?.shortName ?? "Team"}
                              </span>
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3 text-slate-600">
                              {r.className}
                            </td>
                            <td className="border-r border-slate-100 px-4 py-3 text-slate-600">
                              {r.speechTitle ?? "—"}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveRole(r.id)}
                                aria-label={`Remove ${r.role} (${r.studentName})`}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Edit Programme Modal */}
      <AdminModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Programme Details"
        subtitle="Update Tuesday topic, presenting team, venue, or coordinator notes."
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Programme Type
              </label>
              <CustomSelect
                ariaLabel="Programme type"
                value={editType}
                onChange={(v) =>
                  setEditType(v as "general" | "team" | "special")
                }
                options={[
                  { value: "team", label: "Team Main Programme" },
                  { value: "general", label: "General Samajam" },
                  { value: "special", label: "Special Programme" },
                ]}
              />
            </div>

            {editType === "team" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Team
                </label>
                <CustomSelect
                  ariaLabel="Presenting team"
                  value={editTeamId}
                  onChange={setEditTeamId}
                  options={dynamicTeams.map((t) => ({
                    value: t.id,
                    label: t.name,
                    dotClass: getTeamDotClass(t.color),
                    dotColor: getTeamColorHex(t.color),
                  }))}
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Programme Title
            </label>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Topic / Theme (Malayalam &amp; English)
            </label>
            <input
              type="text"
              value={editTopic}
              onChange={(e) => setEditTopic(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tuesday Date
              </label>
              <CustomDatePicker
                ariaLabel="Programme date"
                value={editDate}
                onChange={setEditDate}
                highlightTuesdays
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Venue
              </label>
              <input
                type="text"
                value={editVenue}
                onChange={(e) => setEditVenue(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Coordinator Notes
            </label>
            <input
              type="text"
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Changes
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Add Programme Modal */}
      <AdminModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Tuesday Programme"
        subtitle="Create a new Samajam session slot and start assigning student roles."
      >
        <form onSubmit={handleAddProgramme} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Type
              </label>
              <CustomSelect
                ariaLabel="New programme type"
                value={newType}
                onChange={(v) =>
                  setNewType(v as "general" | "team" | "special")
                }
                options={[
                  { value: "team", label: "Team Main Programme" },
                  { value: "general", label: "General Samajam" },
                  { value: "special", label: "Special Programme" },
                ]}
              />
            </div>

            {newType === "team" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Team
                </label>
                <CustomSelect
                  ariaLabel="New programme team"
                  value={newTeamId}
                  onChange={setNewTeamId}
                  options={dynamicTeams.map((t) => ({
                    value: t.id,
                    label: t.name,
                    dotClass: getTeamDotClass(t.color),
                    dotColor: getTeamColorHex(t.color),
                  }))}
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Programme Title
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Team Haritha Eco Quiz"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Topic / Theme
            </label>
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Malayalam or English theme..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Date
              </label>
              <CustomDatePicker
                ariaLabel="New programme date"
                value={newDate}
                onChange={setNewDate}
                highlightTuesdays
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Venue
              </label>
              <input
                type="text"
                value={newVenue}
                onChange={(e) => setNewVenue(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Notes (optional)
            </label>
            <input
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Create Programme
            </button>
          </div>
        </form>
      </AdminModal>
    </AdminShell>
  );
}
