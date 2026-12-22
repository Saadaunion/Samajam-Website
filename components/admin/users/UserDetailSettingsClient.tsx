"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Check,
  KeyRound,
  LogOut,
  Monitor,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
} from "lucide-react";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import { useUpdateUserMutation, useUsersQuery } from "@/lib/hooks/useUsers";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";
import {
  INITIAL_MANAGED_USERS,
  type DevicePlatformType,
  type LoggedDeviceSession,
  type ManagedUserAccount,
  type UserAccountRole,
  type UserAccountStatus,
  type UserPermissions,
} from "@/lib/users-leaders-data";

type UserSectionTab = "settings" | "devices" | "activity";

function DeviceIcon({ type }: { type: DevicePlatformType }) {
  if (type === "mobile") {
    return <Smartphone className="h-5 w-5 text-[#234B84]" aria-hidden="true" />;
  }
  if (type === "tablet") {
    return <Tablet className="h-5 w-5 text-[#234B84]" aria-hidden="true" />;
  }
  return <Monitor className="h-5 w-5 text-[#234B84]" aria-hidden="true" />;
}

export function UserDetailSettingsClient({ userId }: { userId: string }) {
  const router = useRouter();

  const {
    data: remoteUsers,
    isLoading: isUsersLoading,
    isFetching: isUsersFetching,
    isError: isUsersError,
    error: usersError,
    refetch: refetchUsers,
  } = useUsersQuery();
  const { data: teamsData } = useTeamsQuery();
  const updateUserMutation = useUpdateUserMutation();

  const dynamicTeams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);

  const seedUser = useMemo(
    () =>
      (remoteUsers ?? INITIAL_MANAGED_USERS).find((u) => u.id === userId) ??
      (remoteUsers ?? INITIAL_MANAGED_USERS)[0],
    [remoteUsers, userId]
  );

  const user = seedUser;
  const [devices, setDevices] = useState<LoggedDeviceSession[]>(
    seedUser.devices
  );
  const [activeTab, setActiveTab] = useState<UserSectionTab>("settings");
  const [toast, setToast] = useState<string | null>(null);

  // Settings form drafts
  const [draftName, setDraftName] = useState(seedUser.name);
  const [draftEmail, setDraftEmail] = useState(seedUser.email);
  const [draftRole, setDraftRole] = useState<UserAccountRole>(seedUser.role);
  const [draftTeamId, setDraftTeamId] = useState(
    seedUser.teamId ?? dynamicTeams[0]?.id ?? ""
  );
  const [draftStatus, setDraftStatus] = useState<UserAccountStatus>(
    seedUser.status
  );
  const [draftPerms, setDraftPerms] = useState<UserPermissions>(
    seedUser.permissions
  );

  useEffect(() => {
    setDraftName(user.name);
    setDraftEmail(user.email);
    setDraftRole(user.role);
    setDraftTeamId(user.teamId ?? dynamicTeams[0]?.id ?? "");
    setDraftStatus(user.status);
    setDraftPerms(user.permissions);
  }, [user, dynamicTeams]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const assignedTeam = useMemo(
    () => dynamicTeams.find((t) => t.id === user.teamId),
    [user.teamId, dynamicTeams]
  );

  const coverGradient = useMemo(() => {
    if (draftRole === "main_admin") {
      return "from-[#234B84] via-[#4BA5E2] to-[#E6F4FE]";
    }
    const t = dynamicTeams.find((item) => item.id === draftTeamId);
    switch (t?.color) {
      case "emerald":
        return "from-[#065F46] via-[#10B981] to-[#A7F3D0]";
      case "amber":
        return "from-[#92400E] via-[#F59E0B] to-[#FDE68A]";
      case "rose":
        return "from-[#881337] via-[#F43F5E] to-[#FECDD3]";
      default:
        return "from-[#1E3A8A] via-[#0EA5E9] to-[#BAE6FD]";
    }
  }, [draftRole, draftTeamId]);

  const hasUnsavedChanges = useMemo(() => {
    const effectiveTeam =
      draftRole === "team_leader" ? draftTeamId : undefined;
    return (
      draftName.trim() !== user.name ||
      draftEmail.trim().toLowerCase() !== user.email ||
      draftRole !== user.role ||
      effectiveTeam !== user.teamId ||
      draftStatus !== user.status ||
      draftPerms.canMarkAttendance !== user.permissions.canMarkAttendance ||
      draftPerms.canEditRoles !== user.permissions.canEditRoles ||
      draftPerms.canExportPosters !== user.permissions.canExportPosters ||
      draftPerms.canManageCalendar !== user.permissions.canManageCalendar
    );
  }, [
    draftName,
    draftEmail,
    draftRole,
    draftTeamId,
    draftStatus,
    draftPerms,
    user,
  ]);

  const handleCancelSettings = () => {
    setDraftName(user.name);
    setDraftEmail(user.email);
    setDraftRole(user.role);
    setDraftTeamId(user.teamId ?? dynamicTeams[0]?.id ?? "");
    setDraftStatus(user.status);
    setDraftPerms(user.permissions);
    showToast("Reverted unsaved account settings");
  };

  const handleSaveSettings = async () => {
    const cleanedName = draftName.trim() || user.name;
    const cleanedEmail = draftEmail.trim().toLowerCase() || user.email;
    try {
      await updateUserMutation.mutateAsync({
        id: user.id,
        name: cleanedName,
        email: cleanedEmail,
        role: draftRole,
        teamId: draftRole === "team_leader" ? draftTeamId || null : null,
        status: draftStatus,
        permissions: draftPerms,
      });
      showToast(`Saved settings for ${cleanedName}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save account settings"
      );
    }
  };

  const handleSignOutDevice = (deviceId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
    if (target) {
      showToast(`Signed out ${target.deviceName}`);
    }
  };

  const handleToggleTrustDevice = (deviceId: string) => {
    setDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, trusted: !d.trusted } : d))
    );
    showToast("Updated device trust status");
  };

  const handleSignOutAllOtherDevices = () => {
    const currentOnly = devices.filter((d) => d.isCurrent);
    if (currentOnly.length === devices.length) {
      showToast("Only the current session is active");
      return;
    }
    setDevices(currentOnly);
    showToast(`Signed out ${devices.length - currentOnly.length} other device(s)`);
  };

  const tabMeta: {
    id: UserSectionTab;
    label: string;
    badge?: string | number;
  }[] = [
    { id: "settings", label: "Profile & Settings" },
    { id: "devices", label: "Logged Devices", badge: devices.length },
    {
      id: "activity",
      label: "Detail & Activity",
      badge: user.recentActivity.length,
    },
  ];

  const activeTabLabel =
    tabMeta.find((t) => t.id === activeTab)?.label ?? "Profile & Settings";

  return (
    <AdminShell
      activeNavId="users"
      selectedTeamId={user.teamId ?? "all"}
      onSelectTeam={(teamId) => {
        if (teamId === "all") {
          router.push("/admin/users");
        } else {
          router.push(`/admin/teams/${teamId}`);
        }
      }}
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Main Floating White Workspace (Settings-style layout) */}
      <div className="mt-7 min-h-[calc(100dvh-8.5rem)] overflow-visible rounded-[24px] border border-white/80 bg-white pb-8 shadow-xl shadow-blue-950/10">
        {/* Cover Banner */}
        <div className="p-4 pb-0 sm:p-5 sm:pb-0">
          <div
            className={`h-32 w-full rounded-[20px] bg-gradient-to-r ${coverGradient} sm:h-36`}
          />
        </div>

        {/* Overlapping Profile & Action Bar */}
        <div className="px-5 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="flex -mt-10 rounded-2xl bg-white p-0.5 shadow-lg ring-1 ring-slate-200/70 sm:-mt-12">
                <Avatar
                  name={draftName || user.name}
                  src={user.avatarUrl}
                  size="lg"
                  fallbackGradient={user.avatarGradient}
                  className="!h-16 !w-16 !rounded-2xl sm:!h-20 sm:!w-20"
                />
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-semibold text-slate-900 sm:text-xl">
                    {draftName || user.name}
                  </span>
                  <BadgeCheck
                    className="h-5 w-5 fill-[#2563EB] text-white"
                    aria-label="Verified Google Account"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  {draftEmail} · Joined {user.joinedLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {isUsersFetching && !isUsersLoading && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-200">
                  <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                  Syncing
                </span>
              )}
              <button
                type="button"
                onClick={() => refetchUsers()}
                disabled={isUsersFetching}
                aria-label="Refresh leader settings"
                title="Refresh leader settings"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isUsersFetching ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={handleCancelSettings}
                disabled={!hasUnsavedChanges || updateUserMutation.isPending}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={updateUserMutation.isPending}
                className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
              >
                {updateUserMutation.isPending
                  ? "Saving..."
                  : hasUnsavedChanges
                    ? "Save changes *"
                    : "Save changes"}
              </button>
            </div>
          </div>

          {/* Breadcrumb + Heading + Horizontal Pill Tabs */}
          <div className="mt-7 flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs text-slate-400">
                <Link
                  href="/admin/users"
                  className="transition hover:text-slate-700"
                >
                  Users &amp; Leaders
                </Link>{" "}
                <span className="mx-1">/</span>{" "}
                <span className="text-slate-600">{activeTabLabel}</span>
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                Settings
              </h1>
            </div>

            <div
              role="tablist"
              aria-label="User account sections"
              className="flex flex-wrap items-center gap-1"
            >
              {tabMeta.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      isActive
                        ? "bg-slate-100 font-semibold text-slate-950"
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-700">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error & Skeleton States */}
          {isUsersError && (
            <div
              role="alert"
              className="mt-5 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {usersError instanceof Error
                  ? usersError.message
                  : "Failed to load leader settings."}
              </span>
              <button
                type="button"
                onClick={() => refetchUsers()}
                className="rounded-lg bg-white px-3 py-1 font-semibold ring-1 ring-rose-200 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          )}

          {isUsersLoading && !remoteUsers ? (
            <div className="mt-6 space-y-4">
              <div className="h-16 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {user.role === "main_admin" ? "Main Admin" : "Team Leader"} ·{" "}
                {assignedTeam ? assignedTeam.name : "All 4 Samajam Teams"} ·{" "}
                {user.status === "active" ? "Account Active" : "Suspended"}
              </p>
              <p className="text-xs text-slate-500">
                {devices.length} logged device
                {devices.length === 1 ? "" : "s"} ·{" "}
                {user.recentActivity.length} recent actions · Last login{" "}
                {user.lastLoginLabel}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  showToast(
                    `Sent Google OAuth re-verification prompt to ${user.email}`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <KeyRound
                  className="h-3.5 w-3.5 text-sky-600"
                  aria-hidden="true"
                />
                Reset Access
              </button>
              <Link
                href={
                  assignedTeam ? `/admin/teams/${assignedTeam.id}` : "/admin/users"
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                {assignedTeam ? `Open ${assignedTeam.shortName}` : "All Users"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
          )}

          {/* Divided Two-Column Rows */}
          <div className="divide-y divide-slate-100 py-2">
            {activeTab === "settings" && (
              <>
                {/* Row 1: Identity & Role */}
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Account identity &amp; role
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Google-verified portal credentials and house team scope.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="usr-set-name"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Full Name
                        </label>
                        <input
                          id="usr-set-name"
                          type="text"
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="usr-set-email"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Google Login Email
                        </label>
                        <input
                          id="usr-set-email"
                          type="email"
                          value={draftEmail}
                          onChange={(e) => setDraftEmail(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="usr-set-role"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Portal Role
                        </label>
                        <CustomSelect
                          id="usr-set-role"
                          ariaLabel="Portal role"
                          value={draftRole}
                          onChange={(v) => setDraftRole(v as UserAccountRole)}
                          options={[
                            { value: "team_leader", label: "Team Leader" },
                            { value: "main_admin", label: "Main Admin" },
                          ]}
                          size="md"
                        />
                      </div>

                      {draftRole === "team_leader" && (
                        <div>
                          <label
                            htmlFor="usr-set-team"
                            className="mb-1 block text-xs font-medium text-slate-600"
                          >
                            Assigned House Team
                          </label>
                          <CustomSelect
                            id="usr-set-team"
                            ariaLabel="Assigned house team"
                            value={draftTeamId}
                            onChange={setDraftTeamId}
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
                  </div>
                </div>

                {/* Row 2: Portal Permissions */}
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Portal permissions
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Control which Samajam modules this user can modify.
                    </p>
                  </div>
                  <div className="space-y-2.5 lg:col-span-7 lg:max-w-lg">
                    {(
                      [
                        {
                          key: "canMarkAttendance",
                          title: "Mark Tuesday Attendance",
                          desc: "Submit Present, Late, Excused, and Absent records",
                        },
                        {
                          key: "canEditRoles",
                          title: "Assign Programme Roles & Topics",
                          desc: "Schedule speakers, anchors, and chairs for sessions",
                        },
                        {
                          key: "canExportPosters",
                          title: "Generate & Export Posters",
                          desc: "Create PNG and printable PDF Samajam announcements",
                        },
                        {
                          key: "canManageCalendar",
                          title: "Edit Tuesday Calendar & Holidays",
                          desc: "Shift cycle dates and manage school holiday breaks",
                        },
                      ] as const
                    ).map((perm) => {
                      const enabled = draftPerms[perm.key];
                      return (
                        <div
                          key={perm.key}
                          className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3"
                        >
                          <div>
                            <p className="text-xs font-semibold text-slate-900">
                              {perm.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {perm.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            aria-label={perm.title}
                            onClick={() =>
                              setDraftPerms((prev) => ({
                                ...prev,
                                [perm.key]: !prev[perm.key],
                              }))
                            }
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                              enabled ? "bg-[#12161E]" : "bg-slate-300"
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                                enabled ? "translate-x-6" : "translate-x-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Row 3: Access Status */}
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Access status
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Suspend portal access without deleting the account or its
                      history.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Account Active
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Suspending immediately blocks new portal logins
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draftStatus === "active"}
                        aria-label="Toggle account active status"
                        onClick={() =>
                          setDraftStatus((prev) =>
                            prev === "active" ? "suspended" : "active"
                          )
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                          draftStatus === "active"
                            ? "bg-[#12161E]"
                            : "bg-slate-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            draftStatus === "active"
                              ? "translate-x-6"
                              : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === "devices" && (
              <>
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Logged devices &amp; sessions
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Devices signed in with{" "}
                      <span className="font-mono">{user.email}</span>. Sign out
                      any device you do not recognise.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-2xl">
                    {devices.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500">
                        No active logged devices remaining for {user.name}.
                      </p>
                    ) : (
                      devices.map((dev) => (
                        <article
                          key={dev.id}
                          className="flex flex-col justify-between gap-4 rounded-[20px] border border-slate-200/85 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-start gap-3.5">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-2xs ring-1 ring-slate-200/80">
                              <DeviceIcon type={dev.deviceType} />
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm font-semibold text-slate-950">
                                  {dev.deviceName}
                                </h3>
                                {dev.isCurrent && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    Primary Session
                                  </span>
                                )}
                                {dev.trusted ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#234B84]">
                                    <ShieldCheck
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    Trusted
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                    <ShieldAlert
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    Unverified
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-slate-600">
                                {dev.browser} · {dev.os} ·{" "}
                                <span className="font-mono text-[11px]">
                                  {dev.ipAddress}
                                </span>
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {dev.location} · {dev.lastActive}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleTrustDevice(dev.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              <Check
                                className="h-3 w-3 text-emerald-600"
                                aria-hidden="true"
                              />
                              {dev.trusted ? "Trusted" : "Mark Trusted"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSignOutDevice(dev.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#12161E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                            >
                              <LogOut
                                className="h-3 w-3 text-rose-300"
                                aria-hidden="true"
                              />
                              Sign Out
                            </button>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-rose-700">
                      Session security
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Keep only the current session signed in and revoke every
                      other device at once.
                    </p>
                  </div>
                  <div className="lg:col-span-7 lg:max-w-lg">
                    <button
                      type="button"
                      onClick={handleSignOutAllOtherDevices}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Sign Out All Other Devices
                    </button>
                  </div>
                </div>
              </>
            )}

            {activeTab === "activity" && (
              <>
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Account overview
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Role, availability, and workload for this Samajam account.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 lg:col-span-7 lg:max-w-lg">
                    {[
                      {
                        label: "Portal Role",
                        value:
                          user.role === "main_admin"
                            ? "Main Admin"
                            : "Team Leader",
                      },
                      {
                        label: "Weekly Availability",
                        value: `${user.availabilityPct}%`,
                      },
                      {
                        label: "Tasks Coordinated",
                        value: String(user.tasksCount),
                      },
                      {
                        label: "House Scope",
                        value: assignedTeam ? assignedTeam.name : "All 4 Teams",
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3"
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {stat.label}
                        </p>
                        <p className="mt-1 text-base font-semibold text-slate-950">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Recent account activity
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Audit log of Samajam actions and Google OAuth sign-ins.
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 lg:col-span-7 lg:max-w-2xl">
                    {user.recentActivity.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-2 px-4 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {item.action}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.detail}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
                          {item.timeLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
