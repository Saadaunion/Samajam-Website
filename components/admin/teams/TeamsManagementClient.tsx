"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Edit3,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import { TeamColorPicker } from "@/components/admin/shared/TeamColorPicker";
import { TeamWorkloadCard } from "@/components/admin/teams/TeamWorkloadCard";
import {
  useStudentsQuery,
  useUpdateStudentMutation,
} from "@/lib/hooks/useStudents";
import {
  useAssignTeamLeadersMutation,
  useCreateLeaderMutation,
  useCreateTeamMutation,
  useDeleteTeamMutation,
  useReorderTeamsMutation,
  useTeamsQuery,
  useUpdateTeamMutation,
} from "@/lib/hooks/useTeams";
import {
  getTeamColorHex,
  getTeamDotClass,
  type ManagedTeam,
  type TeamBadgeColor,
  type TeamLeaderProfile,
} from "@/lib/teams-mock-data";

export function TeamsManagementClient() {
  const router = useRouter();
  const {
    data: teamsData,
    isLoading,
    isFetching,
    isError,
    error: teamsError,
    refetch,
  } = useTeamsQuery();
  const { data: students = [] } = useStudentsQuery();

  const createTeamMutation = useCreateTeamMutation();
  const updateTeamMutation = useUpdateTeamMutation();
  const deleteTeamMutation = useDeleteTeamMutation();
  const reorderTeamsMutation = useReorderTeamsMutation();
  const assignLeadersMutation = useAssignTeamLeadersMutation();
  const createLeaderMutation = useCreateLeaderMutation();
  const updateStudentMutation = useUpdateStudentMutation();

  const teams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);
  const leaders = useMemo(() => teamsData?.leaders ?? [], [teamsData?.leaders]);

  const [focusedTeamId, setFocusedTeamId] = useState<string>("");
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Create / Edit Team Modal
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<ManagedTeam | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamColor, setTeamColor] = useState<TeamBadgeColor>("emerald");
  const [teamMotto, setTeamMotto] = useState("");
  const [teamFormError, setTeamFormError] = useState<string | null>(null);

  // Manage 3 Leaders Modal
  const [leadersModalTeam, setLeadersModalTeam] = useState<ManagedTeam | null>(
    null
  );
  const [selectedLeaderIds, setSelectedLeaderIds] = useState<string[]>([]);
  const [newLeaderName, setNewLeaderName] = useState("");
  const [newLeaderEmail, setNewLeaderEmail] = useState("");

  // Assign Students Modal
  const [studentsModalTeam, setStudentsModalTeam] =
    useState<ManagedTeam | null>(null);
  const [studentSearch, setStudentSearch] = useState("");

  // Rotation Order Modal
  const [rotationModalOpen, setRotationModalOpen] = useState(false);

  // Delete Team Confirmation Modal
  const [deletingTeam, setDeletingTeam] = useState<ManagedTeam | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const sortedTeams = useMemo(
    () => [...teams].sort((a, b) => a.rotationOrder - b.rotationOrder),
    [teams]
  );

  const activeTeam = useMemo(
    () =>
      sortedTeams.find((t) => t.id === focusedTeamId) ?? sortedTeams[0] ?? null,
    [sortedTeams, focusedTeamId]
  );

  const totalAssignedLeaders = useMemo(
    () => teams.reduce((sum, t) => sum + t.leaderIds.length, 0),
    [teams]
  );

  const totalActiveStudents = useMemo(
    () => students.filter((s) => s.active).length,
    [students]
  );

  const handleCopyPath = async () => {
    const path = activeTeam ? `/admin/teams/${activeTeam.id}` : "/admin/teams";
    try {
      await navigator.clipboard.writeText(path);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1600);
      showToast(`Copied route ${path}`);
    } catch {
      showToast(`Route: ${path}`);
    }
  };

  const handleViewFullTeam = (teamId: string) => {
    setFocusedTeamId(teamId);
    router.push(`/admin/teams/${teamId}`);
  };

  const openCreateTeam = () => {
    setEditingTeam(null);
    setTeamFormError(null);
    setTeamName("");
    setTeamColor("emerald");
    setTeamMotto("");
    setTeamModalOpen(true);
  };

  const openEditTeam = (team: ManagedTeam) => {
    setEditingTeam(team);
    setTeamFormError(null);
    setTeamName(team.name);
    setTeamColor(team.color);
    setTeamMotto(team.motto);
    setTeamModalOpen(true);
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = teamName.trim();
    if (!cleaned) {
      setTeamFormError("Team name is required.");
      return;
    }
    const short = cleaned.replace(/^Team\s+/i, "") || cleaned;
    const motto =
      teamMotto.trim() || "Weekly Kuttikal Samajam team unit";

    setTeamFormError(null);
    try {
      if (editingTeam) {
        await updateTeamMutation.mutateAsync({
          id: editingTeam.id,
          name: cleaned,
          shortName: short,
          color: teamColor,
          motto,
        });
        showToast(`Updated ${cleaned}`);
      } else {
        const { team } = await createTeamMutation.mutateAsync({
          name: cleaned,
          shortName: short,
          color: teamColor,
          motto,
        });
        setFocusedTeamId(team.id);
        showToast(`Created ${team.name}`);
      }
      setTeamModalOpen(false);
    } catch (err) {
      setTeamFormError(
        err instanceof Error ? err.message : "Could not save team"
      );
    }
  };

  const openDeleteTeam = (team: ManagedTeam) => {
    setDeletingTeam(team);
  };

  const handleConfirmDeleteTeam = async () => {
    if (!deletingTeam) return;
    const targetId = deletingTeam.id;
    const targetName = deletingTeam.name;

    try {
      await deleteTeamMutation.mutateAsync(targetId);

      if (focusedTeamId === targetId) {
        const nextTeam = sortedTeams.find((t) => t.id !== targetId);
        setFocusedTeamId(nextTeam?.id ?? "");
      }
      if (leadersModalTeam?.id === targetId) {
        setLeadersModalTeam(null);
      }
      if (studentsModalTeam?.id === targetId) {
        setStudentsModalTeam(null);
      }
      if (editingTeam?.id === targetId) {
        setTeamModalOpen(false);
        setEditingTeam(null);
      }

      setDeletingTeam(null);
      showToast(`Deleted ${targetName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not delete team");
    }
  };

  const openLeadersModal = (team: ManagedTeam) => {
    setLeadersModalTeam(team);
    setSelectedLeaderIds(team.leaderIds);
    setNewLeaderName("");
    setNewLeaderEmail("");
  };

  const toggleLeaderSelection = (leaderId: string) => {
    setSelectedLeaderIds((prev) => {
      if (prev.includes(leaderId)) {
        return prev.filter((id) => id !== leaderId);
      }
      if (prev.length >= 3) {
        showToast("Each team supports up to 3 Team Leaders");
        return prev;
      }
      return [...prev, leaderId];
    });
  };

  const handleAddInlineLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadersModalTeam || !newLeaderName.trim() || !newLeaderEmail.trim()) {
      return;
    }
    try {
      const { leader } = await createLeaderMutation.mutateAsync({
        name: newLeaderName.trim(),
        email: newLeaderEmail.trim().toLowerCase(),
        teamId: leadersModalTeam.id,
      });
      setSelectedLeaderIds((prev) =>
        prev.length < 3 ? [...prev, leader.id] : prev
      );
      setNewLeaderName("");
      setNewLeaderEmail("");
      showToast(`Created leader ${leader.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to create leader"
      );
    }
  };

  const handleSaveLeaders = async () => {
    if (!leadersModalTeam) return;
    const chosen = selectedLeaderIds.slice(0, 3);
    try {
      await assignLeadersMutation.mutateAsync({
        teamId: leadersModalTeam.id,
        leaderIds: chosen,
      });
      showToast(
        `Assigned ${chosen.length} leader(s) to ${leadersModalTeam.name}`
      );
      setLeadersModalTeam(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to assign leaders"
      );
    }
  };

  const handleMoveStudentToTeam = async (
    studentId: string,
    targetTeamId: string
  ) => {
    const targetTeam = teams.find((t) => t.id === targetTeamId);
    try {
      await updateStudentMutation.mutateAsync({
        id: studentId,
        teamId: targetTeamId,
      });
      if (targetTeam) {
        showToast(`Assigned student to ${targetTeam.name}`);
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to reassign student"
      );
    }
  };

  const moveTeamRotation = async (teamId: string, direction: "up" | "down") => {
    const list = [...sortedTeams];
    const idx = list.findIndex((t) => t.id === teamId);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (idx === -1 || swapIdx < 0 || swapIdx >= list.length) return;
    const temp = list[idx];
    list[idx] = list[swapIdx];
    list[swapIdx] = temp;
    try {
      await reorderTeamsMutation.mutateAsync(list.map((t) => t.id));
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to reorder rotation"
      );
    }
  };

  const activeTeamLeaders = useMemo(() => {
    if (!activeTeam) return [];
    return activeTeam.leaderIds
      .map((id) => leaders.find((l) => l.id === id))
      .filter((l): l is TeamLeaderProfile => Boolean(l));
  }, [activeTeam, leaders]);

  const activeTeamStudents = useMemo(() => {
    if (!activeTeam) return [];
    return students.filter((s) => s.active && s.teamId === activeTeam.id);
  }, [activeTeam, students]);

  return (
    <AdminShell
      activeNavId="teams"
      selectedTeamId={focusedTeamId}
      onSelectTeam={(id) => {
        if (id !== "all") setFocusedTeamId(id);
      }}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Hero Band matching Overview & Calendar */}
      <section className="mt-9 grid items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <p className="text-sm font-normal text-white/75">
              Create teams, assign students, set rotation order, and appoint 3
              email-verified leaders per team
            </p>
            <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
              Teams &amp; Leader Roster
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openCreateTeam}
              className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4 text-sky-300" aria-hidden="true" />
              Create Team
            </button>
            <button
              type="button"
              onClick={() => setRotationModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
            >
              <RefreshCw className="h-4 w-4 text-sky-600" aria-hidden="true" />
              Rotation Order
            </button>
          </div>
        </div>

        {/* Right Stacked 3-Layer Frosted Glass Hero Card */}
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
                    TEAM ROSTER
                  </span>
                  <span className="font-medium uppercase tracking-wider text-white/65">
                    {teams.length} TEAMS
                  </span>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-white">
                  {totalActiveStudents} students
                </span>
              </div>

              <div className="my-5 text-center">
                <p className="font-sans text-[32px] font-medium tracking-tight tabular-nums text-white sm:text-[36px]">
                  {totalAssignedLeaders}{" "}
                  <span className="text-white/60">/ {teams.length * 3}</span>
                </p>
                <p className="mt-0.5 text-xs text-white/75">
                  Team Leaders with login emails assigned
                </p>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-white/90">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>3-leader requirement active</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cloned Team Workload Cards Grid */}
      <section
        aria-label="Team workload and leader capacity"
        className="mt-7 grid grid-cols-1 gap-5 xl:grid-cols-2"
      >
        {isError && (
          <div
            role="alert"
            className="col-span-full flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
          >
            <span className="font-medium">
              {teamsError instanceof Error
                ? teamsError.message
                : "Failed to load teams."}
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

        {isFetching && !isLoading && (
          <div className="col-span-full flex items-center justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/85 px-3 py-1 text-[11px] font-medium text-sky-800 shadow-sm backdrop-blur">
              <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
              Syncing teams...
            </span>
          </div>
        )}

        {isLoading
          ? Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={`team-skeleton-${idx}`}
                className="animate-pulse rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-3 w-3 rounded-full bg-slate-200" />
                    <div className="h-5 w-36 rounded bg-slate-200" />
                  </div>
                  <div className="h-6 w-20 rounded-full bg-slate-200" />
                </div>
                <div className="mt-3 h-3.5 w-64 rounded bg-slate-100" />
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="h-14 rounded-2xl bg-slate-100" />
                  <div className="h-14 rounded-2xl bg-slate-100" />
                  <div className="h-14 rounded-2xl bg-slate-100" />
                </div>
                <div className="mt-5 flex items-center justify-between">
                  <div className="flex -space-x-2">
                    <div className="h-8 w-8 rounded-full bg-slate-200" />
                    <div className="h-8 w-8 rounded-full bg-slate-200" />
                    <div className="h-8 w-8 rounded-full bg-slate-200" />
                  </div>
                  <div className="h-8 w-28 rounded-full bg-slate-200" />
                </div>
              </div>
            ))
          : sortedTeams.map((team) => {
          const teamLeaders = team.leaderIds
            .map((id) => leaders.find((l) => l.id === id))
            .filter((l): l is TeamLeaderProfile => Boolean(l));
          const teamStudents = students.filter(
            (s) => s.active && s.teamId === team.id
          );
          const topStudent = [...teamStudents].sort(
            (a, b) => b.rolesCount - a.rolesCount
          )[0];

          return (
            <TeamWorkloadCard
              key={team.id}
              team={team}
              leaders={teamLeaders}
              studentCount={teamStudents.length}
              topStudent={topStudent}
              isSelected={activeTeam?.id === team.id}
              onViewFullTeam={() => handleViewFullTeam(team.id)}
              onEditTeam={() => openEditTeam(team)}
              onAssignLeaders={() => openLeadersModal(team)}
              onAssignStudents={() => {
                setStudentsModalTeam(team);
                setStudentSearch("");
              }}
              onDeleteTeam={() => openDeleteTeam(team)}
            />
          );
        })}
        {!isLoading && sortedTeams.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center rounded-[24px] border border-dashed border-slate-200 bg-white/90 px-6 py-12 text-center shadow-sm">
            <UsersRound className="h-8 w-8 text-slate-300" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No teams configured
            </h2>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Create a new Samajam team to assign leaders, students, and weekly
              rotation slots.
            </p>
            <button
              type="button"
              onClick={openCreateTeam}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              Create Team
            </button>
          </div>
        )}
      </section>

      {/* Full Team Detail, 3 Leaders & Student Roster Sheet */}
      {activeTeam && (
        <div className="mt-6 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
          {/* Breadcrumb Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 sm:px-7">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span className="font-medium text-slate-700">Admin</span>
              <ChevronRight
                className="h-3.5 w-3.5 text-slate-300"
                aria-hidden="true"
              />
              <span>Teams</span>
              <ChevronRight
                className="h-3.5 w-3.5 text-slate-300"
                aria-hidden="true"
              />
              <span className="font-mono font-medium text-slate-800">
                /team-{activeTeam.shortName.toLowerCase()}
              </span>
              <button
                type="button"
                onClick={handleCopyPath}
                aria-label="Copy teams route path"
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

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openEditTeam(activeTeam)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                Edit Team
              </button>
              <button
                type="button"
                onClick={() => openDeleteTeam(activeTeam)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/70 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                Delete
              </button>
              <button
                type="button"
                onClick={() => openLeadersModal(activeTeam)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <UserPlus className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                Manage 3 Leaders
              </button>
              <button
                type="button"
                onClick={() => {
                  setStudentsModalTeam(activeTeam);
                  setStudentSearch("");
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <UsersRound className="h-3.5 w-3.5" aria-hidden="true" />
                Assign Students
              </button>
              <Link
                href={`/admin/teams/${activeTeam.id}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-[#234B84] ring-1 ring-inset ring-sky-200/80 transition hover:bg-sky-100"
              >
                Open Full Detail Page
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="px-5 py-6 sm:px-7">
            {/* Segmented Team Selector Tabs */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Select team roster"
                className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1"
              >
                {sortedTeams.map((t) => {
                  const isActive = t.id === activeTeam.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setFocusedTeamId(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                        isActive
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${getTeamDotClass(
                          t.color
                        )}`}
                        style={{ backgroundColor: getTeamColorHex(t.color) }}
                      />
                      {t.shortName}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-slate-500">{activeTeam.motto}</p>
            </div>

            {/* 3 Team Leaders Strip */}
            <div className="mt-5">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {activeTeam.name} Leaders ({activeTeamLeaders.length}/3)
                </h3>
                {activeTeamLeaders.length < 3 && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    Requires {3 - activeTeamLeaders.length} more leader(s) with
                    email
                  </span>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                {activeTeamLeaders.length === 0 ? (
                  <div className="col-span-3 rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    No leaders assigned to {activeTeam.name} yet.
                  </div>
                ) : (
                  activeTeamLeaders.map((ldr) => (
                    <div
                      key={ldr.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          name={ldr.name}
                          src={ldr.avatarUrl}
                          size="md"
                          fallbackGradient={ldr.avatarGradient}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {ldr.name}
                          </p>
                          <p className="flex items-center gap-1 truncate font-mono text-[11px] text-slate-500">
                            <Mail
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            {ldr.email}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700 ring-1 ring-slate-200">
                        {ldr.availabilityPct}%
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Team Student Roster Table */}
            <div
              tabIndex={0}
              role="region"
              aria-label={`${activeTeam.name} student roster`}
              className="table-wrapper mt-5 rounded-2xl border border-slate-200/90"
            >
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/90 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="w-32 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Admission No
                    </th>
                    <th className="min-w-48 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Student Name
                    </th>
                    <th className="min-w-28 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Class
                    </th>
                    <th className="min-w-32 border-b border-r border-slate-200/80 px-4 py-3 font-medium">
                      Attendance
                    </th>
                    <th className="min-w-44 border-b border-slate-200/80 px-4 py-3 font-medium">
                      Move Team
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white text-[13px]">
                  {activeTeamStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-10 text-center text-sm text-slate-500"
                      >
                        No students assigned to {activeTeam.name} yet.
                      </td>
                    </tr>
                  ) : (
                    activeTeamStudents.map((s) => (
                      <tr
                        key={s.id}
                        className="group transition hover:bg-sky-50/35"
                      >
                        <th className="border-b border-r border-slate-200/70 px-4 py-3 font-mono text-xs font-semibold text-slate-700 group-last:border-b-0">
                          {s.admissionNo}
                        </th>
                        <td className="border-b border-r border-slate-200/70 px-4 py-3 font-medium text-slate-900 group-last:border-b-0">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              name={s.name}
                              src={s.avatarUrl}
                              size="sm"
                              fallbackGradient="from-slate-500 to-slate-700"
                            />
                            <span>{s.name}</span>
                          </div>
                        </td>
                        <td className="border-b border-r border-slate-200/70 px-4 py-3 text-slate-600 group-last:border-b-0">
                          {s.className}
                        </td>
                        <td className="border-b border-r border-slate-200/70 px-4 py-3 font-semibold tabular-nums text-slate-800 group-last:border-b-0">
                          {s.attendancePct}%{" "}
                          <span className="font-normal text-slate-400">
                            ({s.rolesCount} roles)
                          </span>
                        </td>
                        <td className="border-b border-slate-200/70 px-4 py-2 group-last:border-b-0">
                          <CustomSelect
                            ariaLabel={`Move ${s.name} to another team`}
                            size="sm"
                            value={s.teamId}
                            onChange={(val) =>
                              handleMoveStudentToTeam(s.id, val)
                            }
                            className="w-40"
                            options={sortedTeams.map((t) => ({
                              value: t.id,
                              label: t.name,
                              dotClass: getTeamDotClass(t.color),
                              dotColor: getTeamColorHex(t.color),
                            }))}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Team Modal */}
      <AdminModal
        open={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        title={editingTeam ? `Edit ${editingTeam.name}` : "Create New Team"}
        subtitle="Set team name, theme color, and motto."
      >
        <form onSubmit={handleSaveTeam} className="space-y-4">
          {teamFormError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {teamFormError}
            </div>
          )}
          <div>
            <label
              htmlFor="tm-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Team Name
            </label>
            <input
              id="tm-name"
              type="text"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g. Team Nilavu"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              Team Color
            </span>
            <TeamColorPicker value={teamColor} onChange={setTeamColor} />
          </div>
          <div>
            <label
              htmlFor="tm-motto"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Motto / Focus
            </label>
            <input
              id="tm-motto"
              type="text"
              value={teamMotto}
              onChange={(e) => setTeamMotto(e.target.value)}
              placeholder="Creativity, storytelling & unity"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div
            className={`flex items-center pt-2 ${
              editingTeam ? "justify-between" : "justify-end"
            }`}
          >
            {editingTeam && (
              <button
                type="button"
                onClick={() => {
                  const target = editingTeam;
                  setTeamModalOpen(false);
                  openDeleteTeam(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete Team
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTeamModalOpen(false)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  createTeamMutation.isPending || updateTeamMutation.isPending
                }
                className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {createTeamMutation.isPending || updateTeamMutation.isPending
                  ? "Saving..."
                  : editingTeam
                    ? "Save Team"
                    : "Create Team"}
              </button>
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Assign 3 Leaders Modal */}
      <AdminModal
        open={Boolean(leadersModalTeam)}
        onClose={() => setLeadersModalTeam(null)}
        size="lg"
        title={`Assign 3 Leaders · ${leadersModalTeam?.name ?? ""}`}
        subtitle={`Selected ${selectedLeaderIds.length} of 3 leaders. Every leader requires a login email.`}
      >
        <div className="space-y-4">
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
            {leaders.map((ldr) => {
              const checked = selectedLeaderIds.includes(ldr.id);
              const otherTeam =
                ldr.teamId !== leadersModalTeam?.id
                  ? teams.find((t) => t.id === ldr.teamId)?.shortName
                  : null;
              return (
                <div
                  key={ldr.id}
                  onClick={() => toggleLeaderSelection(ldr.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition ${
                    checked
                      ? "border-sky-400 bg-sky-50/70"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div onClick={(e) => e.stopPropagation()}>
                      <RoundCheckbox
                        checked={checked}
                        onChange={() => toggleLeaderSelection(ldr.id)}
                        ariaLabel={`Select leader ${ldr.name}`}
                      />
                    </div>
                    <Avatar
                      name={ldr.name}
                      src={ldr.avatarUrl}
                      size="sm"
                      fallbackGradient={ldr.avatarGradient}
                    />
                    <div>
                      <p className="font-semibold text-slate-900">{ldr.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {ldr.email}
                      </p>
                    </div>
                  </div>
                  {otherTeam && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                      Team {otherTeam}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Inline Create Leader (Email Required) */}
          <form
            onSubmit={handleAddInlineLeader}
            className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Add New Leader Account (Email Required)
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Leader full name"
                value={newLeaderName}
                onChange={(e) => setNewLeaderName(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
              <input
                type="email"
                required
                placeholder="leader@samajam.org"
                value={newLeaderEmail}
                onChange={(e) => setNewLeaderEmail(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={selectedLeaderIds.length >= 3}
              className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
            >
              + Create &amp; Select Leader
            </button>
          </form>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setLeadersModalTeam(null)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveLeaders}
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Leaders ({selectedLeaderIds.length}/3)
            </button>
          </div>
        </div>
      </AdminModal>

      {/* Assign Students Modal */}
      <AdminModal
        open={Boolean(studentsModalTeam)}
        onClose={() => setStudentsModalTeam(null)}
        size="lg"
        title={`Assign Students · ${studentsModalTeam?.name ?? ""}`}
        subtitle="Move active students into this team."
      >
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search student by name or admission no..."
              className="w-full rounded-xl border border-slate-200 py-1.5 pl-8 pr-3 text-xs focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200">
            {students
              .filter((s) => s.active)
              .filter(
                (s) =>
                  !studentSearch.trim() ||
                  s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
                  s.admissionNo
                    .toLowerCase()
                    .includes(studentSearch.toLowerCase())
              )
              .map((s) => {
                const isMember = s.teamId === studentsModalTeam?.id;
                const currTeam = teams.find((t) => t.id === s.teamId);
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between px-4 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {s.name}{" "}
                        <span className="font-mono font-normal text-slate-400">
                          ({s.admissionNo})
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {s.className} ·{" "}
                        {currTeam ? currTeam.name : "Unassigned"}
                      </p>
                    </div>
                    {isMember ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                        In Team
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          studentsModalTeam &&
                          handleMoveStudentToTeam(s.id, studentsModalTeam.id)
                        }
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Move Here
                      </button>
                    )}
                  </div>
                );
              })}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setStudentsModalTeam(null)}
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Done
            </button>
          </div>
        </div>
      </AdminModal>

      {/* Rotation Order Modal */}
      <AdminModal
        open={rotationModalOpen}
        onClose={() => setRotationModalOpen(false)}
        title="Team Rotation Order"
        subtitle="Controls which team presents next after every 2 General Samajam Tuesdays."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-50 p-3 text-xs">
            {sortedTeams.map((t, idx) => (
              <React.Fragment key={t.id}>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-medium text-slate-800 ring-1 ring-slate-200">
                  <span
                    className={`h-2 w-2 rounded-full ${getTeamDotClass(t.color)}`}
                    style={{ backgroundColor: getTeamColorHex(t.color) }}
                  />
                  {t.shortName}
                </span>
                {idx < sortedTeams.length - 1 && (
                  <ArrowRight
                    className="h-3 w-3 text-slate-400"
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
            {sortedTeams.map((t, idx) => (
              <div
                key={t.id}
                className="flex items-center justify-between px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-slate-400">
                    #{t.rotationOrder}
                  </span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${getTeamDotClass(
                      t.color
                    )}`}
                    style={{ backgroundColor: getTeamColorHex(t.color) }}
                  />
                  <span className="font-semibold text-slate-900">{t.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveTeamRotation(t.id, "up")}
                    aria-label={`Move ${t.name} up`}
                    className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedTeams.length - 1}
                    onClick={() => moveTeamRotation(t.id, "down")}
                    aria-label={`Move ${t.name} down`}
                    className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setRotationModalOpen(false)}
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Done
            </button>
          </div>
        </div>
      </AdminModal>

      {/* Delete Team Confirmation Modal */}
      <AdminModal
        open={Boolean(deletingTeam)}
        onClose={() => setDeletingTeam(null)}
        title={`Delete ${deletingTeam?.name ?? "Team"}?`}
        subtitle="This removes the team from the active rotation."
      >
        {deletingTeam && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-xs text-rose-900">
              <div className="flex items-center gap-2 font-semibold">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${getTeamDotClass(
                    deletingTeam.color
                  )}`}
                  style={{ backgroundColor: getTeamColorHex(deletingTeam.color) }}
                />
                <span>{deletingTeam.name}</span>
                <span className="text-rose-700/80">
                  · Rotation #{deletingTeam.rotationOrder}
                </span>
              </div>
              <p className="mt-2 leading-relaxed text-rose-800/90">
                {deletingTeam.leaderIds.length} assigned leader(s) and{" "}
                {
                  students.filter(
                    (s) => s.active && s.teamId === deletingTeam.id
                  ).length
                }{" "}
                active student(s) will be unassigned from this team (their
                profiles will be kept), and remaining teams will be re-indexed.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingTeam(null)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteTeam}
                disabled={deleteTeamMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {deleteTeamMutation.isPending ? "Deleting..." : "Delete Team"}
              </button>
            </div>
          </div>
        )}
      </AdminModal>
    </AdminShell>
  );
}
