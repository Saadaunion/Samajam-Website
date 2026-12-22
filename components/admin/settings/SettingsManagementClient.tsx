"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  CalendarDays,
  Laptop,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { useNavLayout } from "@/lib/nav-layout";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import {
  useAddMainAdminMutation,
  useMainAdminsQuery,
  useRemoveMainAdminMutation,
} from "@/lib/hooks/useMainAdmins";
import {
  useSaveSettingsMutation,
  useSettingsQuery,
} from "@/lib/hooks/useSettings";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import {
  DEFAULT_SETTINGS_AVATAR,
  INITIAL_ACTIVE_SESSIONS,
  INITIAL_SETTINGS_STATE,
  type ActiveSessionDevice,
  type SamajamSettingsState,
} from "@/lib/settings-mock-data";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";

type SettingsTab =
  | "general"
  | "cycle"
  | "holidays"
  | "roles"
  | "access";

function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
        checked ? "bg-[#12161E]" : "bg-slate-200"
      }`}
    >
      <span
        className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

export function SettingsManagementClient() {
  const router = useRouter();
  const {
    data: remoteSettings,
    isLoading: isSettingsLoading,
    isFetching: isSettingsFetching,
    isError: isSettingsError,
    error: settingsError,
    refetch: refetchSettings,
  } = useSettingsQuery();
  const { data: teamsData } = useTeamsQuery();
  const saveSettingsMutation = useSaveSettingsMutation();
  const { data: mainAdminsData, isLoading: isMainAdminsLoading } =
    useMainAdminsQuery();
  const addMainAdminMutation = useAddMainAdminMutation();
  const removeMainAdminMutation = useRemoveMainAdminMutation();

  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [adminFormError, setAdminFormError] = useState<string | null>(null);

  const dynamicTeams = useMemo(
    () =>
      [...(teamsData?.teams ?? [])].sort(
        (a, b) => a.rotationOrder - b.rotationOrder
      ),
    [teamsData?.teams]
  );

  const dynamicTeamMap = useMemo(() => {
    const map: Record<
      string,
      { name: string; shortName: string; dotClass: string; colorHex: string }
    > = {};
    for (const t of dynamicTeams) {
      map[t.id] = {
        name: t.name,
        shortName: t.shortName,
        dotClass: getTeamDotClass(t.color),
        colorHex: getTeamColorHex(t.color),
      };
    }
    return map;
  }, [dynamicTeams]);

  const savedSettings = useMemo<SamajamSettingsState>(() => {
    const base = remoteSettings ?? INITIAL_SETTINGS_STATE;
    if (dynamicTeams.length > 0) {
      return {
        ...base,
        teamRotationIds: dynamicTeams.map((t) => t.id),
      };
    }
    return base;
  }, [remoteSettings, dynamicTeams]);

  const [draft, setDraft] = useState<SamajamSettingsState>(
    INITIAL_SETTINGS_STATE
  );

  useEffect(() => {
    if (remoteSettings) {
      setDraft({
        ...remoteSettings,
        teamRotationIds:
          dynamicTeams.length > 0
            ? dynamicTeams.map((t) => t.id)
            : remoteSettings.teamRotationIds,
      });
    }
  }, [remoteSettings, dynamicTeams]);
  const [sessions, setSessions] = useState<ActiveSessionDevice[]>(
    INITIAL_ACTIVE_SESSIONS
  );
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [isDragging, setIsDragging] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradedPlan, setUpgradedPlan] = useState(false);
  const [upgradeDismissed, setUpgradeDismissed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [navLayout, setNavLayout] = useNavLayout();

  // Inline inputs for Holidays, Roles, Topics
  const [newHolidayDate, setNewHolidayDate] = useState("2027-02-09");
  const [newHolidayName, setNewHolidayName] = useState("");
  const [newRoleInput, setNewRoleInput] = useState("");
  const [newTopicInput, setNewTopicInput] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedSettings),
    [draft, savedSettings]
  );

  const cyclePreviewSlots = useMemo(() => {
    const slots: {
      label: string;
      dotClass?: string;
      colorHex?: string;
      isTeam: boolean;
    }[] = [];
    const cycleLen = draft.generalWeeksPerCycle + 1;
    let teamIdx = 0;
    for (let i = 0; i < 6; i++) {
      const pos = i % cycleLen;
      if (pos < draft.generalWeeksPerCycle || draft.teamRotationIds.length === 0) {
        slots.push({ label: `Wk ${i + 1}: General`, isTeam: false });
      } else {
        const teamId =
          draft.teamRotationIds[teamIdx % draft.teamRotationIds.length];
        const info = dynamicTeamMap[teamId];
        teamIdx += 1;
        slots.push({
          label: `Wk ${i + 1}: ${info?.shortName ?? "Team"}`,
          dotClass: info?.dotClass,
          colorHex: info?.colorHex,
          isTeam: true,
        });
      }
    }
    return slots;
  }, [draft.generalWeeksPerCycle, draft.teamRotationIds, dynamicTeamMap]);

  const handleSave = async () => {
    try {
      await saveSettingsMutation.mutateAsync(draft);
      showToast("Saved Kuttikal Samajam settings");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save settings"
      );
    }
  };

  const handleCancel = () => {
    setDraft(savedSettings);
    showToast("Reverted unsaved changes");
  };

  const processAvatarFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file (PNG, JPG, SVG, GIF)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraft((prev) => ({ ...prev, avatarUrl: reader.result as string }));
        showToast("Profile emblem updated — click Save changes to keep");
      }
    };
    reader.readAsDataURL(file);
  };

  const moveRotationTeam = (teamId: string, dir: "up" | "down") => {
    setDraft((prev) => {
      const list = [...prev.teamRotationIds];
      const idx = list.indexOf(teamId);
      const swap = dir === "up" ? idx - 1 : idx + 1;
      if (idx === -1 || swap < 0 || swap >= list.length) return prev;
      [list[idx], list[swap]] = [list[swap], list[idx]];
      return { ...prev, teamRotationIds: list };
    });
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayName.trim() || !newHolidayDate) return;
    setDraft((prev) => ({
      ...prev,
      holidays: [
        ...prev.holidays,
        {
          id: `hol-${Date.now()}`,
          date: newHolidayDate,
          name: newHolidayName.trim(),
        },
      ].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setNewHolidayName("");
    showToast("Added holiday to Tuesday calendar rules");
  };

  const handleRemoveHoliday = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((h) => h.id !== id),
    }));
  };

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newRoleInput.trim();
    if (!val || draft.rolePresets.includes(val)) return;
    setDraft((prev) => ({
      ...prev,
      rolePresets: [...prev.rolePresets, val],
    }));
    setNewRoleInput("");
  };

  const handleRemoveRole = (role: string) => {
    setDraft((prev) => ({
      ...prev,
      rolePresets: prev.rolePresets.filter((r) => r !== role),
    }));
  };

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newTopicInput.trim();
    if (!val || draft.topicPresets.includes(val)) return;
    setDraft((prev) => ({
      ...prev,
      topicPresets: [...prev.topicPresets, val],
    }));
    setNewTopicInput("");
  };

  const handleRemoveTopic = (topic: string) => {
    setDraft((prev) => ({
      ...prev,
      topicPresets: prev.topicPresets.filter((t) => t !== topic),
    }));
  };

  const handleTerminateSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    showToast("Session terminated");
  };

  const handleConfirmResetDefaults = async () => {
    const resetPayload: SamajamSettingsState = {
      ...INITIAL_SETTINGS_STATE,
      teamRotationIds:
        dynamicTeams.length > 0
          ? dynamicTeams.map((t) => t.id)
          : INITIAL_SETTINGS_STATE.teamRotationIds,
    };
    try {
      await saveSettingsMutation.mutateAsync(resetPayload);
      setDraft(resetPayload);
      setSessions(INITIAL_ACTIVE_SESSIONS);
      setResetModalOpen(false);
      showToast("Restored default Kuttikal Samajam settings");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to reset settings"
      );
    }
  };

  const tabMeta: {
    id: SettingsTab;
    label: string;
    badge?: string | number;
  }[] = [
    { id: "general", label: "General & Year" },
    {
      id: "cycle",
      label: "Calendar Cycle",
      badge: `${draft.generalWeeksPerCycle}+1`,
    },
    { id: "holidays", label: "Holidays", badge: draft.holidays.length },
    { id: "roles", label: "Roles & Topics", badge: draft.rolePresets.length },
    { id: "access", label: "Access & Sessions", badge: sessions.length },
  ];

  const activeTabLabel =
    tabMeta.find((t) => t.id === activeTab)?.label ?? "General & Year";

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      setSigningOut(false);
      showToast("Failed to sign out. Please try again.");
    }
  };

  return (
    <AdminShell
      activeNavId="settings"
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Main Floating White Settings Workspace (Cloned from Reference Image) */}
      <div className="mt-7 min-h-[calc(100dvh-8.5rem)] overflow-visible rounded-[24px] border border-white/80 bg-white pb-8 shadow-xl shadow-blue-950/10">
        {/* Ocean-Blue Mesh Cover Banner */}
        <div className="p-4 pb-0 sm:p-5 sm:pb-0">
          <div className="h-32 w-full rounded-[20px] bg-gradient-to-r from-[#234B84] via-[#4BA5E2] to-[#E6F4FE] sm:h-36" />
        </div>

        {/* Overlapping Profile & Action Bar */}
        <div className="px-5 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="flex -mt-10 rounded-2xl bg-white p-0.5 shadow-lg ring-1 ring-slate-200/70 sm:-mt-12">
                <Avatar
                  name={draft.associationName}
                  src={draft.avatarUrl}
                  size="lg"
                  fallbackGradient="from-[#234B84] to-[#4BA5E2]"
                  className="!h-16 !w-16 !rounded-2xl sm:!h-20 sm:!w-20"
                />
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-semibold text-slate-900 sm:text-xl">
                    {draft.associationName}
                  </span>
                  <BadgeCheck
                    className="h-5 w-5 fill-[#2563EB] text-white"
                    aria-label="Verified Admin"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  {draft.adminEmail} · Academic Year {draft.academicYear}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isSettingsFetching && !isSettingsLoading && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 ring-1 ring-sky-200">
                  <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                  Syncing
                </span>
              )}
              <button
                type="button"
                onClick={() => refetchSettings()}
                disabled={isSettingsFetching}
                aria-label="Refresh settings"
                title="Refresh settings"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSettingsFetching ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={!hasUnsavedChanges || saveSettingsMutation.isPending}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saveSettingsMutation.isPending}
                className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
              >
                {saveSettingsMutation.isPending
                  ? "Saving..."
                  : hasUnsavedChanges
                    ? "Save changes *"
                    : "Save changes"}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>

          {/* Breadcrumb + Heading + Horizontal Pill Tabs */}
          <div className="mt-7 flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs text-slate-400">
                Settings <span className="mx-1">/</span>{" "}
                <span className="text-slate-600">{activeTabLabel}</span>
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                Settings
              </h1>
            </div>

            <div
              role="tablist"
              aria-label="Settings sections"
              className="flex flex-wrap items-center gap-1"
            >
              {tabMeta.map((tab) => {
                const isActive = activeTab === tab.id;
                const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      setSigningOut(false);
      showToast("Failed to sign out. Please try again.");
    }
  };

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

          {/* Error Banner */}
          {isSettingsError && (
            <div
              role="alert"
              className="mt-5 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3 text-xs text-rose-700"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {settingsError instanceof Error
                  ? settingsError.message
                  : "Failed to load settings."}
              </span>
              <button
                type="button"
                onClick={() => refetchSettings()}
                className="rounded-lg bg-white px-3 py-1 font-semibold ring-1 ring-rose-200 hover:bg-rose-100"
              >
                Retry
              </button>
            </div>
          )}

          {/* Contextual Callout Banner (Clone of "Pending Approval Requests") */}
          {isSettingsLoading ? (
            <div className="mt-5 space-y-4">
              <div className="h-16 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Active Tuesday Cycle: {draft.generalWeeksPerCycle} General
                Group Samajam → 1 Team
              </p>
              <p className="text-xs text-slate-500">
                {draft.holidays.length} Tuesday holiday(s) configured ·{" "}
                {draft.rolePresets.length} roles &amp;{" "}
                {draft.topicPresets.length} speech topics ready
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={saveSettingsMutation.isPending}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                {saveSettingsMutation.isPending ? "Syncing..." : "Sync Cycle"}
              </button>
              <Link
                href="/admin/calendar"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                Open Calendar
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
          )}

          {/* Divided Two-Column Settings Rows */}
          <div className="divide-y divide-slate-100 py-2">
            {activeTab === "general" && (
              <>
                {/* Navigation Layout: Sidebar vs Navbar */}
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Navigation layout
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Choose between the left sidebar or the top horizontal navbar for admin navigation.
                    </p>
                  </div>
                  <div className="lg:col-span-7 lg:max-w-lg">
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50/80 p-1">
                      {(["sidebar", "navbar"] as const).map((mode) => {
                        const active = navLayout === mode;
                        const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      setSigningOut(false);
      showToast("Failed to sign out. Please try again.");
    }
  };

  return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              setNavLayout(mode);
                              showToast(`Switched navigation to ${mode === "sidebar" ? "Sidebar" : "Navbar"}`);
                            }}
                            aria-pressed={active}
                            className={`rounded-lg px-4 py-1.5 text-xs font-semibold capitalize transition ${
                              active
                                ? "bg-[#12161E] text-white shadow-2xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {mode === "sidebar" ? "Sidebar" : "Navbar"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Row 1: Samajam Profile & Academic Year */}
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Samajam profile &amp; academic year
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Update association title, academic year, and weekly
                      Tuesday schedule time.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                    <div>
                      <label
                        htmlFor="set-assoc"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        Association Name
                      </label>
                      <input
                        id="set-assoc"
                        type="text"
                        value={draft.associationName}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            associationName: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="set-year"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Academic Year
                        </label>
                        <input
                          id="set-year"
                          type="text"
                          value={draft.academicYear}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              academicYear: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 font-mono text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="set-time"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Weekly Slot Time
                        </label>
                        <CustomSelect
                          id="set-time"
                          ariaLabel="Weekly slot time"
                          size="md"
                          value={draft.meetingTime}
                          onChange={(val) =>
                            setDraft((prev) => ({ ...prev, meetingTime: val }))
                          }
                          options={[
                            {
                              value: "Tuesday · 3:30 PM",
                              label: "Tuesday · 3:30 PM",
                            },
                            {
                              value: "Tuesday · 4:00 PM",
                              label: "Tuesday · 4:00 PM",
                            },
                            {
                              value: "Tuesday · 4:30 PM",
                              label: "Tuesday · 4:30 PM",
                            },
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 2: Association Emblem / Profile Picture */}
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Association emblem
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Upload a logo or portrait shown in the admin profile &amp;
                      posters.
                    </p>
                  </div>
                  <div className="lg:col-span-7 lg:max-w-lg">
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) processAvatarFile(file);
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-6 text-center transition ${
                        isDragging
                          ? "border-sky-500 bg-sky-50/70"
                          : "border-slate-200 bg-slate-50/40 hover:bg-slate-50"
                      }`}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-600 shadow-2xs ring-1 ring-slate-200/80">
                        <UploadCloud className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <p className="mt-2.5 text-xs text-slate-700">
                        <span className="font-semibold underline">
                          Click to upload
                        </span>{" "}
                        or drag and drop
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        SVG, PNG, JPG, GIF (max 800×400px)
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) processAvatarFile(f);
                        }}
                        className="sr-only"
                      />
                    </label>
                    {draft.avatarUrl !== DEFAULT_SETTINGS_AVATAR && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            avatarUrl: DEFAULT_SETTINGS_AVATAR,
                          }))
                        }
                        className="mt-2 text-xs font-semibold text-sky-700 hover:underline"
                      >
                        Reset to default photo
                      </button>
                    )}
                  </div>
                </div>

                {/* Row 3: Schedule & Poster Policy */}
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Schedule &amp; poster rules
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Control shift previews, linked record propagation, and
                      Malayalam poster support.
                    </p>
                  </div>
                  <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-slate-900">
                            Shift preview before saving
                          </span>
                          <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                            Recommended
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Show old vs. new Tuesday dates before applying any
                          postpone or special slot.
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={draft.requireShiftPreview}
                        onChange={() =>
                          setDraft((prev) => ({
                            ...prev,
                            requireShiftPreview: !prev.requireShiftPreview,
                          }))
                        }
                        ariaLabel="Require shift preview before saving"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-sm font-medium text-slate-900">
                          Auto-carry roles, attendance &amp; posters
                        </span>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Linked programme assignments follow the event to its
                          new Tuesday date.
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={draft.carryLinkedDataOnShift}
                        onChange={() =>
                          setDraft((prev) => ({
                            ...prev,
                            carryLinkedDataOnShift:
                              !prev.carryLinkedDataOnShift,
                          }))
                        }
                        ariaLabel="Auto-carry linked data on shift"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-sm font-medium text-slate-900">
                          Malayalam &amp; English Unicode posters
                        </span>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Allow Malayalam and English text in topics, student
                          names, and weekly posters.
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={draft.unicodePosterSupport}
                        onChange={() =>
                          setDraft((prev) => ({
                            ...prev,
                            unicodePosterSupport: !prev.unicodePosterSupport,
                          }))
                        }
                        ariaLabel="Enable Malayalam and English Unicode posters"
                      />
                    </div>
                  </div>
                </div>

                {/* Row 4: Devices / Active Sessions */}
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Devices
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Check active organiser sessions connected to the Samajam
                      dashboard.
                    </p>
                  </div>
                  <div className="lg:col-span-7 lg:max-w-lg">
                    <p className="mb-2.5 text-xs font-semibold text-slate-800">
                      Active sessions ({sessions.length})
                    </p>
                    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
                      {sessions.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                              <Laptop className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-slate-900">
                                {s.device}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {s.location}
                              </p>
                            </div>
                          </div>
                          {s.current ? (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              This device
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleTerminateSession(s.id)}
                              className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                            >
                              Terminate
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Samajam Pro Upgrade Card */}
                {!upgradeDismissed && (
                  <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                      <h2 className="text-sm font-semibold text-slate-900">
                        Workspace plan
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Upgrade to unlock AI automations, poster packs, and
                        unlimited MCP provider connectors.
                      </p>
                    </div>
                    <div className="lg:col-span-7 lg:max-w-lg">
                      <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-[#EFF6FF] via-[#F0F9FF] to-[#E0F2FE]/80 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#234B84]">
                            {upgradedPlan ? "Pro Active" : "4x Pro"}
                          </span>
                          <button
                            type="button"
                            aria-label="Dismiss upgrade card"
                            onClick={() => setUpgradeDismissed(true)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-slate-400 transition hover:bg-white hover:text-slate-700"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="mt-3 text-sm font-semibold tracking-tight text-slate-900">
                          Upgrade To Pro
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          Unlock Automations, Poster Packs, and Unlimited MCP
                          Connectors.
                        </p>
                        <button
                          type="button"
                          onClick={() => setUpgradeOpen(true)}
                          className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900 ring-1 ring-slate-200/80 transition hover:bg-slate-50"
                        >
                          Upgrade Plan
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === "cycle" && (
              <>
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Tuesday cycle rule
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Configure how many General Group Samajam Tuesdays run
                      before each Team&apos;s main programme.
                    </p>
                  </div>
                  <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="cyc-weeks"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          General Weeks per Cycle
                        </label>
                        <CustomSelect
                          id="cyc-weeks"
                          ariaLabel="General weeks per cycle"
                          size="md"
                          value={String(draft.generalWeeksPerCycle)}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              generalWeeksPerCycle: Number(val) || 2,
                            }))
                          }
                          options={[
                            { value: "1", label: "1 General → 1 Team" },
                            { value: "2", label: "2 General → 1 Team" },
                            { value: "3", label: "3 General → 1 Team" },
                          ]}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cyc-start"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Cycle Start Tuesday
                        </label>
                        <CustomDatePicker
                          id="cyc-start"
                          ariaLabel="Cycle Start Tuesday"
                          size="md"
                          value={draft.scheduleStartDate}
                          onChange={(val) =>
                            setDraft((prev) => ({
                              ...prev,
                              scheduleStartDate: val,
                            }))
                          }
                          highlightTuesdays
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Live 6-Week Cycle Preview
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {cyclePreviewSlots.map((slot, idx) => (
                          <span
                            key={idx}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                              slot.isTeam
                                ? "bg-white text-slate-900 ring-1 ring-slate-200 shadow-2xs"
                                : "bg-slate-200/70 text-slate-700"
                            }`}
                          >
                            {(slot.colorHex || slot.dotClass) && (
                              <span
                                className={`h-2 w-2 rounded-full ${slot.dotClass ?? ""}`}
                                style={
                                  slot.colorHex
                                    ? { backgroundColor: slot.colorHex }
                                    : undefined
                                }
                              />
                            )}
                            {slot.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Team rotation order
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Reorder teams to control which team takes the next team
                      Tuesday slot.
                    </p>
                  </div>
                  <div className="lg:col-span-7 lg:max-w-lg">
                    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
                      {draft.teamRotationIds.map((id, idx) => {
                        const team = dynamicTeamMap[id];
                        return (
                          <div
                            key={id}
                            className="flex items-center justify-between px-4 py-2.5 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono text-slate-400">
                                #{idx + 1}
                              </span>
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${
                                  team?.dotClass ?? "bg-slate-400"
                                }`}
                                style={
                                  team?.colorHex
                                    ? { backgroundColor: team.colorHex }
                                    : undefined
                                }
                              />
                              <span className="font-semibold text-slate-900">
                                {team?.name ?? id}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveRotationTeam(id, "up")}
                                aria-label={`Move ${team?.name ?? id} up`}
                                className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  idx === draft.teamRotationIds.length - 1
                                }
                                onClick={() => moveRotationTeam(id, "down")}
                                aria-label={`Move ${team?.name ?? id} down`}
                                className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                              >
                                <ArrowDown
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === "holidays" && (
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Tuesday holidays &amp; skip dates
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Scheduled programmes automatically shift forward past any
                    configured holiday Tuesday.
                  </p>
                </div>
                <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                  <form
                    onSubmit={handleAddHoliday}
                    className="grid gap-2.5 sm:grid-cols-12"
                  >
                    <CustomDatePicker
                      ariaLabel="Holiday date"
                      size="sm"
                      value={newHolidayDate}
                      onChange={setNewHolidayDate}
                      placeholder="Select date"
                      highlightTuesdays
                      className="sm:col-span-4"
                    />
                    <input
                      type="text"
                      value={newHolidayName}
                      onChange={(e) => setNewHolidayName(e.target.value)}
                      placeholder="Holiday reason (e.g. Onam Break)"
                      required
                      aria-label="Holiday name"
                      className="sm:col-span-5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-3 inline-flex items-center justify-center gap-1 rounded-xl bg-[#12161E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add
                    </button>
                  </form>

                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
                    {draft.holidays.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">
                        No Tuesday holidays configured.
                      </p>
                    ) : (
                      draft.holidays.map((hol) => (
                        <div
                          key={hol.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <CalendarDays
                              className="h-4 w-4 text-amber-600"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-semibold text-slate-900">
                                {hol.name}
                              </p>
                              <p className="font-mono text-[11px] text-slate-400">
                                {hol.date}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              Auto-shift +1w
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveHoliday(hol.id)}
                              aria-label={`Remove ${hol.name}`}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "roles" && (
              <>
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Programme role presets
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Standard roles selectable by Team Leaders and pre-filled
                      into weekly posters.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                    <form onSubmit={handleAddRole} className="flex gap-2">
                      <input
                        type="text"
                        value={newRoleInput}
                        onChange={(e) => setNewRoleInput(e.target.value)}
                        placeholder="Add role (e.g. Quiz Master)"
                        className="flex-1 rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Add Role
                      </button>
                    </form>
                    <div className="flex flex-wrap gap-2">
                      {draft.rolePresets.map((role) => (
                        <span
                          key={role}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
                        >
                          {role}
                          <button
                            type="button"
                            onClick={() => handleRemoveRole(role)}
                            aria-label={`Remove role ${role}`}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Speech topic presets
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Suggested Malayalam and English topics for weekly student
                      speeches.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                    <form onSubmit={handleAddTopic} className="flex gap-2">
                      <input
                        type="text"
                        value={newTopicInput}
                        onChange={(e) => setNewTopicInput(e.target.value)}
                        placeholder="Add speech topic (Malayalam or English)"
                        className="flex-1 rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Add Topic
                      </button>
                    </form>
                    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
                      {draft.topicPresets.map((topic) => (
                        <div
                          key={topic}
                          className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {topic}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTopic(topic)}
                            aria-label={`Remove topic ${topic}`}
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Samajam Pro Upgrade Card */}
                {!upgradeDismissed && (
                  <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                    <div className="lg:col-span-5">
                      <h2 className="text-sm font-semibold text-slate-900">
                        Workspace plan
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Upgrade to unlock AI automations, poster packs, and
                        unlimited MCP provider connectors.
                      </p>
                    </div>
                    <div className="lg:col-span-7 lg:max-w-lg">
                      <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-[#EFF6FF] via-[#F0F9FF] to-[#E0F2FE]/80 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#234B84]">
                            {upgradedPlan ? "Pro Active" : "4x Pro"}
                          </span>
                          <button
                            type="button"
                            aria-label="Dismiss upgrade card"
                            onClick={() => setUpgradeDismissed(true)}
                            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/80 text-slate-400 transition hover:bg-white hover:text-slate-700"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <p className="mt-3 text-sm font-semibold tracking-tight text-slate-900">
                          Upgrade To Pro
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          Unlock Automations, Poster Packs, and Unlimited MCP
                          Connectors.
                        </p>
                        <button
                          type="button"
                          onClick={() => setUpgradeOpen(true)}
                          className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-900 ring-1 ring-slate-200/80 transition hover:bg-slate-50"
                        >
                          Upgrade Plan
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === "access" && (
              <>
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Main Admins (Google Auth)
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Users whose Google email matches either the environment
                      config or this list receive full Main Admin access on
                      sign-in.
                    </p>
                  </div>
                  <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                    {/* Add Main Admin Form */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const trimmedEmail = newAdminEmail.trim().toLowerCase();
                        if (!trimmedEmail) {
                          setAdminFormError("Google email is required.");
                          return;
                        }
                        setAdminFormError(null);
                        try {
                          await addMainAdminMutation.mutateAsync({
                            email: trimmedEmail,
                            name: newAdminName.trim() || undefined,
                          });
                          setNewAdminName("");
                          setNewAdminEmail("");
                          showToast(`Added ${trimmedEmail} as Main Admin`);
                        } catch (err) {
                          setAdminFormError(
                            err instanceof Error
                              ? err.message
                              : "Could not add Main Admin"
                          );
                        }
                      }}
                      className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={newAdminName}
                          onChange={(e) => setNewAdminName(e.target.value)}
                          placeholder="Name (optional)"
                          aria-label="New Main Admin name"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                        />
                        <input
                          type="email"
                          required
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          placeholder="admin@gmail.com"
                          aria-label="New Main Admin Google email"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                        />
                      </div>
                      {adminFormError && (
                        <p className="text-[11px] font-medium text-rose-600">
                          {adminFormError}
                        </p>
                      )}
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={addMainAdminMutation.isPending}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#12161E] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          {addMainAdminMutation.isPending
                            ? "Adding..."
                            : "Add Main Admin"}
                        </button>
                      </div>
                    </form>

                    {/* List of Active Main Admins */}
                    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
                      {isMainAdminsLoading ? (
                        <div className="space-y-2 p-3">
                          <div className="h-9 animate-pulse rounded-xl bg-slate-100" />
                          <div className="h-9 animate-pulse rounded-xl bg-slate-100" />
                        </div>
                      ) : (
                        <>
                          {(mainAdminsData?.envEmails ?? []).map((email) => (
                            <div
                              key={`env-${email}`}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-slate-900">
                                  {email}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  Configured in environment (ADMIN_EMAILS)
                                </p>
                              </div>
                              <span className="shrink-0 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-semibold text-[#234B84] ring-1 ring-inset ring-sky-200">
                                Env
                              </span>
                            </div>
                          ))}

                          {(mainAdminsData?.admins ?? []).map((admin) => (
                            <div
                              key={admin.id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-slate-900">
                                  {admin.name || admin.email}
                                </p>
                                <p className="truncate text-[11px] text-slate-500">
                                  {admin.email}
                                  {admin.addedBy
                                    ? ` · added by ${admin.addedBy}`
                                    : ""}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={removeMainAdminMutation.isPending}
                                onClick={async () => {
                                  try {
                                    await removeMainAdminMutation.mutateAsync(
                                      admin.id
                                    );
                                    showToast(
                                      `Removed ${admin.email} from Main Admins`
                                    );
                                  } catch (err) {
                                    showToast(
                                      err instanceof Error
                                        ? err.message
                                        : "Failed to remove Main Admin"
                                    );
                                  }
                                }}
                                aria-label={`Remove ${admin.email}`}
                                className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          ))}

                          {(mainAdminsData?.envEmails?.length ?? 0) === 0 &&
                            (mainAdminsData?.admins?.length ?? 0) === 0 && (
                              <p className="px-4 py-4 text-center text-xs text-slate-500">
                                No Main Admins configured yet.
                              </p>
                            )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Role &amp; login rules
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Matches Section 1 &amp; 2 rules: 3 leaders with email per
                      team, students without email.
                    </p>
                  </div>
                  <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-sm font-medium text-slate-900">
                          Require login email for all 3 Team Leaders
                        </span>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Leaders sign in by email and only access their own
                          team&apos;s data.
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={draft.requireLeaderEmail}
                        onChange={() =>
                          setDraft((prev) => ({
                            ...prev,
                            requireLeaderEmail: !prev.requireLeaderEmail,
                          }))
                        }
                        ariaLabel="Require login email for team leaders"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="text-sm font-medium text-slate-900">
                          Read-only Student Profiles (no student login)
                        </span>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Students only need Name, Admission Number, and Class.
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={draft.studentReadOnlyProfile}
                        onChange={() =>
                          setDraft((prev) => ({
                            ...prev,
                            studentReadOnlyProfile:
                              !prev.studentReadOnlyProfile,
                          }))
                        }
                        ariaLabel="Keep student profiles read-only without login"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Admin session
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Sign out of your current Google Admin session on this
                      browser.
                    </p>
                  </div>
                  <div className="lg:col-span-7 lg:max-w-lg">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      {signingOut ? "Signing out..." : "Sign out of Admin"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-rose-700">
                      Reset settings
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Restore calendar cycle, holidays, and role/topic presets
                      back to defaults.
                    </p>
                  </div>
                  <div className="lg:col-span-7 lg:max-w-lg">
                    <button
                      type="button"
                      onClick={() => setResetModalOpen(true)}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset All Settings to Defaults
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      <AdminModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Reset Settings to Defaults?"
        subtitle="Restores default 2-General + 1-Team cycle, holidays, and role/topic presets."
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Any custom holidays, role presets, or academic year edits will be
            replaced with the initial Kuttikal Samajam defaults.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setResetModalOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmResetDefaults}
              className="rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Confirm Reset
            </button>
          </div>
        </div>
      </AdminModal>

      {/* Upgrade Popup Modal */}
      {upgradeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="samajam-settings-upgrade-title"
          onClick={() => setUpgradeOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] overflow-hidden rounded-[24px] bg-white shadow-2xl ring-1 ring-slate-200/70"
          >
            <div className="relative flex h-44 items-center justify-center bg-gradient-to-b from-[#38BDF8]/85 via-[#BAE6FD]/60 to-white">
              <button
                type="button"
                aria-label="Close upgrade modal"
                onClick={() => setUpgradeOpen(false)}
                className="absolute right-3.5 top-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/20 text-white transition hover:bg-slate-900/35"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <svg
                viewBox="0 0 64 64"
                className="h-20 w-20 text-white drop-shadow-sm"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M32 2l4.8 18.2L53.2 10.8 43.8 27.2 62 32l-18.2 4.8 9.4 16.4-16.4-9.4L32 62l-4.8-18.2-16.4 9.4 9.4-16.4L2 32l18.2-4.8-9.4-16.4 16.4 9.4L32 2z" />
              </svg>
            </div>

            <div className="px-6 pb-6 pt-1">
              <h2
                id="samajam-settings-upgrade-title"
                className="text-lg font-semibold tracking-tight text-slate-900"
              >
                Upgrade to Samajam Pro
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Unlock AI poster packs, unlimited MCP client connectors,
                automated Tuesday cycle alerts, and priority coordinator support.
              </p>

              <button
                type="button"
                onClick={() => {
                  setUpgradedPlan(true);
                  setUpgradeOpen(false);
                  showToast("Samajam Pro plan activated");
                }}
                className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-[#12161E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                {upgradedPlan ? "Pro Plan Active" : "Upgrade to Pro"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
