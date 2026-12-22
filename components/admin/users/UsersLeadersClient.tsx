"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Download,
  Laptop,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import { useCreateUserMutation, useUsersQuery } from "@/lib/hooks/useUsers";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";
import { type UserAccountRole } from "@/lib/users-leaders-data";

type DirectoryFilter = "all" | "main_admin" | "team_leader" | "suspended";

export function UsersLeadersClient() {
  const router = useRouter();
  const {
    data: users = [],
    isLoading,
    isFetching,
    isError,
    error: queryError,
    refetch,
  } = useUsersQuery();
  const { data: teamsData } = useTeamsQuery();
  const createUserMutation = useCreateUserMutation();

  const dynamicTeams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);

  const [roleFilter, setRoleFilter] = useState<DirectoryFilter>("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Add Account Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<UserAccountRole>("team_leader");
  const [newTeamId, setNewTeamId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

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

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === "suspended") {
        if (u.status !== "suspended") return false;
      } else {
        if (roleFilter === "main_admin" && u.role !== "main_admin") return false;
        if (roleFilter === "team_leader" && u.role !== "team_leader")
          return false;
      }
      if (teamFilter !== "all" && u.teamId !== teamFilter) return false;
      if (q) {
        const hay = `${u.name} ${u.email} ${u.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, roleFilter, teamFilter, search]);

  const stats = useMemo(() => {
    const total = users.length;
    const leaders = users.filter((u) => u.role === "team_leader").length;
    const activeDevices = users.reduce((sum, u) => sum + u.devices.length, 0);
    const verified = users.filter((u) => u.googleVerified).length;
    return { total, leaders, activeDevices, verified };
  }, [users]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) {
      setFormError("Name and email are required.");
      return;
    }
    setFormError(null);
    try {
      const { user } = await createUserMutation.mutateAsync({
        name: newName.trim(),
        email: newEmail.trim().toLowerCase(),
        role: newRole,
        teamId: newRole === "team_leader" ? newTeamId : undefined,
      });
      setNewName("");
      setNewEmail("");
      setAddOpen(false);
      showToast(`Added ${user.name} (${user.email})`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to create leader account"
      );
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Name",
      "Email",
      "Role",
      "Team",
      "Status",
      "Logged Devices",
      "Last Active",
    ];
    const rows = filteredUsers.map((u) => {
      const teamName =
        dynamicTeams.find((t) => t.id === u.teamId)?.name ??
        "All Teams";
      return [
        `"${u.name.replace(/"/g, '""')}"`,
        u.email,
        u.role === "main_admin" ? "Main Admin" : "Team Leader",
        `"${teamName}"`,
        u.status,
        String(u.devices.length),
        `"${u.lastLoginLabel}"`,
      ].join(",");
    });
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "samajam-users-leaders.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredUsers.length} user accounts to CSV`);
  };

  return (
    <AdminShell
      activeNavId="users"
      selectedTeamId={teamFilter}
      onSelectTeam={setTeamFilter}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Hero Header */}
      <section className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-normal text-white/75">
            Manage Main Admins, 12 Google-verified Team Leaders, permissions, and
            logged devices
          </p>
          <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
            Users &amp; Leaders
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            Invite User / Leader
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

      {/* 4 KPI Cards */}
      <section
        aria-label="Users & Leaders summary"
        className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Accounts
            </span>
            <Users className="h-4 w-4 text-sky-600" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-950">
            {stats.total}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Main Admins &amp; Team Leaders
          </p>
        </article>

        <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Team Leaders
            </span>
            <ShieldCheck
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-950">
            {stats.leaders}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            3 leaders assigned per house team
          </p>
        </article>

        <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Logged Devices
            </span>
            <Laptop className="h-4 w-4 text-[#234B84]" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-950">
            {stats.activeDevices}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Active &amp; trusted sessions
          </p>
        </article>

        <article className="rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Google Verified
            </span>
            <BadgeCheck
              className="h-4 w-4 text-[#2563EB]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-950">
            {stats.verified}/{stats.total}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Email-verified portal access
          </p>
        </article>
      </section>

      {/* Main Directory Table Card */}
      <section className="mt-6 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter accounts by role"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            {(
              [
                { id: "all", label: "All Accounts" },
                { id: "main_admin", label: "Main Admins" },
                { id: "team_leader", label: "Team Leaders" },
                { id: "suspended", label: "Suspended" },
              ] as const
            ).map((tab) => {
              const active = roleFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRoleFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-white text-slate-950 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-40">
              <CustomSelect
                ariaLabel="Filter accounts by team"
                value={teamFilter}
                onChange={setTeamFilter}
                options={[
                  { value: "all", label: "All Teams" },
                  ...dynamicTeams.map((t) => ({
                    value: t.id,
                    label: t.name,
                    dotClass: getTeamDotClass(t.color),
                    dotColor: getTeamColorHex(t.color),
                  })),
                ]}
                size="sm"
              />
            </div>

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              aria-label="Refresh leaders"
              title="Refresh leaders"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-200">
                Syncing
              </span>
            )}

            <div className="relative min-w-[210px] flex-1 sm:flex-initial">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email..."
                aria-label="Search users and leaders"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th scope="col" className="py-3 pl-5 pr-3 sm:pl-7">
                  User / Leader
                </th>
                <th scope="col" className="px-3 py-3">
                  Role
                </th>
                <th scope="col" className="px-3 py-3">
                  Team Scope
                </th>
                <th scope="col" className="px-3 py-3">
                  Logged Devices
                </th>
                <th scope="col" className="px-3 py-3">
                  Last Active
                </th>
                <th scope="col" className="px-3 py-3">
                  Status
                </th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right sm:pr-7">
                  Manage
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isError && (
                <tr>
                  <td colSpan={7} className="px-6 py-4">
                    <div
                      role="alert"
                      className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700"
                    >
                      <span className="inline-flex items-center gap-2 font-medium">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {queryError instanceof Error
                          ? queryError.message
                          : "Failed to load leaders."}
                      </span>
                      <button
                        type="button"
                        onClick={() => refetch()}
                        className="rounded-lg bg-white px-3 py-1 font-semibold ring-1 ring-rose-200 hover:bg-rose-100"
                      >
                        Retry
                      </button>
                    </div>
                  </td>
                </tr>
              )}
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={`usr-skel-${idx}`} className="animate-pulse">
                    <td className="py-3.5 pl-5 pr-3 sm:pl-7">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-slate-200" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-32 rounded bg-slate-200" />
                          <div className="h-3 w-44 rounded bg-slate-100" />
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5"><div className="h-5 w-24 rounded-full bg-slate-200" /></td>
                    <td className="px-3 py-3.5"><div className="h-5 w-20 rounded-full bg-slate-200" /></td>
                    <td className="px-3 py-3.5"><div className="h-5 w-20 rounded-full bg-slate-200" /></td>
                    <td className="px-3 py-3.5"><div className="h-3 w-24 rounded bg-slate-200" /></td>
                    <td className="px-3 py-3.5"><div className="h-5 w-16 rounded-full bg-slate-200" /></td>
                    <td className="py-3.5 pl-3 pr-5 text-right sm:pr-7"><div className="ml-auto h-7 w-20 rounded-lg bg-slate-200" /></td>
                  </tr>
                ))
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-10 text-center text-xs text-slate-500"
                  >
                    No accounts match the current filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const team = dynamicTeams.find(
                    (t) => t.id === u.teamId
                  );
                  return (
                    <tr
                      key={u.id}
                      onClick={() => router.push(`/admin/users/${u.id}`)}
                      className="cursor-pointer transition hover:bg-sky-50/35"
                    >
                      <td className="py-3.5 pl-5 pr-3 sm:pl-7">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={u.name}
                            src={u.avatarUrl}
                            size="md"
                            fallbackGradient={u.avatarGradient}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-slate-900">
                                {u.name}
                              </span>
                              {u.googleVerified && (
                                <BadgeCheck
                                  className="h-4 w-4 shrink-0 fill-[#2563EB] text-white"
                                  aria-label="Verified Google Account"
                                />
                              )}
                            </div>
                            <p className="flex items-center gap-1 truncate font-mono text-[11px] text-slate-500">
                              <Mail
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.role === "main_admin"
                              ? "bg-[#12161E] text-white"
                              : "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80"
                          }`}
                        >
                          {u.role === "main_admin"
                            ? "Main Admin"
                            : "Team Leader"}
                        </span>
                      </td>

                      <td className="px-3 py-3.5">
                        {team ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            <span
                              className={`h-2 w-2 rounded-full ${getTeamDotClass(
                                team.color
                              )}`}
                              style={{
                                backgroundColor: getTeamColorHex(team.color),
                              }}
                            />
                            {team.shortName}
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-500">
                            All 4 Teams
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
                          <Laptop
                            className="h-3.5 w-3.5 text-slate-500"
                            aria-hidden="true"
                          />
                          {u.devices.length} device
                          {u.devices.length === 1 ? "" : "s"}
                        </span>
                      </td>

                      <td className="px-3 py-3.5 text-xs text-slate-500">
                        {u.lastLoginLabel}
                      </td>

                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.status === "active"
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80"
                              : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              u.status === "active"
                                ? "bg-emerald-500"
                                : "bg-rose-500"
                            }`}
                          />
                          {u.status === "active" ? "Active" : "Suspended"}
                        </span>
                      </td>

                      <td
                        className="py-3.5 pl-3 pr-5 text-right sm:pr-7"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-sky-300 hover:bg-sky-50 hover:text-[#234B84]"
                        >
                          Settings &amp; Devices
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Invite User / Leader Modal */}
      <AdminModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Invite User or Team Leader"
        subtitle="Creates a Google-verified portal account with team-scoped permissions."
        size="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-3.5">
          <div>
            <label
              htmlFor="new-usr-name"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Full Name
            </label>
            <input
              id="new-usr-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Ashfaq N"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-usr-email"
              className="mb-1 block text-xs font-medium text-slate-600"
            >
              Google Login Email
            </label>
            <input
              id="new-usr-email"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="name@samajam.org"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-usr-role"
                className="mb-1 block text-xs font-medium text-slate-600"
              >
                Account Role
              </label>
              <CustomSelect
                id="new-usr-role"
                ariaLabel="Account role"
                value={newRole}
                onChange={(v) => setNewRole(v as UserAccountRole)}
                options={[
                  { value: "team_leader", label: "Team Leader" },
                  { value: "main_admin", label: "Main Admin" },
                ]}
                size="md"
              />
            </div>

            {newRole === "team_leader" && (
              <div>
                <label
                  htmlFor="new-usr-team"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Assigned House Team
                </label>
                <CustomSelect
                  id="new-usr-team"
                  ariaLabel="Assigned house team"
                  value={newTeamId}
                  onChange={setNewTeamId}
                  options={dynamicTeams.map((t) => ({
                    value: t.id,
                    label: t.name,
                    dotClass: getTeamDotClass(t.color),
                    dotColor: getTeamColorHex(t.color),
                  }))}
                  size="md"
                />
              </div>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              disabled={createUserMutation.isPending}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createUserMutation.isPending}
              className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {createUserMutation.isPending ? "Creating..." : "Create Account"}
            </button>
          </div>
        </form>
      </AdminModal>
    </AdminShell>
  );
}
