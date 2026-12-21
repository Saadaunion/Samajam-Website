"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Mail,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { useNavLayout } from "@/lib/nav-layout";
import {
  DEFAULT_TEAM_PORTAL_SETTINGS,
  getTeamPortalStyle,
  type TeamPortalSection,
  type TeamPortalSettings,
} from "@/lib/team-portal-data";
import type {
  ManagedTeam,
  TeamLeaderProfile,
} from "@/lib/teams-mock-data";

const VENUE_OPTIONS = [
  "Samajam Hall",
  "Main Auditorium",
  "Open Ground Stage",
  "Classroom Block A",
] as const;

const TIME_OPTIONS = [
  "2:30 PM – 3:30 PM",
  "3:00 PM – 4:00 PM",
  "3:30 PM – 4:30 PM",
  "4:00 PM – 5:00 PM",
] as const;

type SettingsTab = "general" | "attendance" | "notifications" | "access";

function RowToggle({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
        checked ? "bg-[#12161E]" : "bg-slate-300"
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function TeamSettingsSection({
  team,
  leaders,
  settings,
  isLoading = false,
  isFetching = false,
  isSaving = false,
  onUpdate,
  onSave,
  onNavigate,
}: {
  team: ManagedTeam;
  leaders: TeamLeaderProfile[];
  settings: TeamPortalSettings;
  isLoading?: boolean;
  isFetching?: boolean;
  isSaving?: boolean;
  onUpdate: (patch: Partial<TeamPortalSettings>) => void;
  onSave: (nextSettings?: TeamPortalSettings) => void;
  onNavigate: (section: TeamPortalSection) => void;
}) {
  const style = getTeamPortalStyle(team.color);
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [navLayout, setNavLayout] = useNavLayout();
  const [draft, setDraft] = useState<TeamPortalSettings>(settings);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const teamLeaders = useMemo(
    () =>
      team.leaderIds
        .map((id) => leaders.find((leader) => leader.id === id))
        .filter((leader): leader is TeamLeaderProfile => Boolean(leader)),
    [team.leaderIds, leaders]
  );

  const primaryLeader = teamLeaders[0];

  const isDirty = useMemo(
    () =>
      draft.motto !== settings.motto ||
      draft.targetAttendancePct !== settings.targetAttendancePct ||
      draft.meetingTime !== settings.meetingTime ||
      draft.venue !== settings.venue ||
      draft.notifyAbsentees !== settings.notifyAbsentees ||
      draft.weeklyDigest !== settings.weeklyDigest ||
      draft.reminder24h !== settings.reminder24h ||
      draft.allowCoLeadersEdit !== settings.allowCoLeadersEdit,
    [draft, settings]
  );

  const updateDraft = (patch: Partial<TeamPortalSettings>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleSave = () => {
    const next = { ...draft, motto: draft.motto.trim() || team.motto };
    onUpdate(next);
    onSave(next);
  };

  const handleCancel = () => {
    setDraft(settings);
  };

  const handleResetToDefaults = () => {
    setDraft({ ...DEFAULT_TEAM_PORTAL_SETTINGS, motto: team.motto });
    setResetOpen(false);
  };

  const tabMeta: {
    id: SettingsTab;
    label: string;
    badge?: string | number;
  }[] = [
    { id: "general", label: "Team & Leaders" },
    { id: "attendance", label: "Attendance", badge: `${draft.targetAttendancePct}%` },
    {
      id: "notifications",
      label: "Notifications",
      badge: [
        draft.reminder24h,
        draft.weeklyDigest,
        draft.notifyAbsentees,
      ].filter(Boolean).length,
    },
    { id: "access", label: "Access", badge: `${teamLeaders.length}/3` },
  ];

  const activeTabLabel =
    tabMeta.find((tab) => tab.id === activeTab)?.label ?? "Team & Leaders";

  return (
    <div className="mt-6 overflow-visible rounded-[24px] border border-white/80 bg-white pb-8 shadow-xl shadow-blue-950/10">
      {/* Ocean-Blue Mesh Cover Banner */}
      <div className="p-4 pb-0 sm:p-5 sm:pb-0">
        <div className="h-32 w-full rounded-[20px] bg-gradient-to-r from-[#234B84] via-[#4BA5E2] to-[#E6F4FE] sm:h-36" />
      </div>

      {/* Overlapping Team Profile & Action Bar */}
      <div className="px-5 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            <div className="flex -mt-10 rounded-2xl bg-white p-0.5 shadow-lg ring-1 ring-slate-200/70 sm:-mt-12">
              <Avatar
                name={team.name}
                size="lg"
                fallbackGradient={style.avatarGradient}
                className="!h-16 !w-16 !rounded-2xl sm:!h-20 sm:!w-20"
              />
            </div>
            <div className="pb-1">
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-semibold text-slate-900 sm:text-xl">
                  {team.name}
                </span>
                <BadgeCheck
                  className="h-5 w-5 fill-[#2563EB] text-white"
                  aria-label="Verified team workspace"
                />
              </div>
              <p className="text-xs text-slate-500">
                {primaryLeader?.email ?? "leader@samajam.org"} · Rotation #
                {team.rotationOrder} · House{" "}
                {style.label.split(" ").slice(1).join(" ") || style.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-[#234B84] ring-1 ring-sky-200/80">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
                Syncing
              </span>
            )}
            <button
              type="button"
              onClick={handleCancel}
              disabled={!isDirty || isSaving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || isLoading}
              className="rounded-xl bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
            >
              {isSaving
                ? "Saving..."
                : isDirty
                  ? "Save changes *"
                  : "Save changes"}
            </button>
          </div>
        </div>

        {/* Breadcrumb + Heading + Horizontal Pill Tabs */}
        <div className="mt-7 flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs text-slate-400">
              Leader <span className="mx-1">/</span> Settings{" "}
              <span className="mx-1">/</span>{" "}
              <span className="text-slate-600">{activeTabLabel}</span>
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              Settings
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="Team settings sections"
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

        {/* Contextual Callout Banner */}
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Active Tuesday Cycle: 2 General Group Samajam → 1 Team
            </p>
            <p className="text-xs text-slate-500">
              {team.name} rotates at slot #{team.rotationOrder} ·{" "}
              {team.programmesHandled} programmes handled · {teamLeaders.length}{" "}
              leader(s) on file
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate("attendance")}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Open Attendance
            </button>
            <Link
              href="/team/calendar"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              Open Calendar
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Divided Two-Column Settings Rows */}
        {isLoading ? (
          <div className="space-y-6 py-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-4 border-b border-slate-100 pb-6 lg:grid-cols-12"
              >
                <div className="space-y-2 lg:col-span-5">
                  <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-64 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="lg:col-span-7 lg:max-w-lg">
                  <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
        <div className="divide-y divide-slate-100 py-2">
          {/* Navigation Layout: Sidebar vs Navbar */}
          <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Navigation layout
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Choose between the left sidebar or the top horizontal navbar for team portal navigation.
              </p>
            </div>
            <div className="lg:col-span-7 lg:max-w-lg">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50/80 p-1">
                {(["sidebar", "navbar"] as const).map((mode) => {
                  const active = navLayout === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setNavLayout(mode)}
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
          {activeTab === "general" && (
            <>
              {/* Row 1: Team profile & schedule */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Team profile &amp; schedule
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Update the team motto and the usual Tuesday meeting time
                    and venue.
                  </p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  <div>
                    <label
                      htmlFor="team-set-name"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Team name
                    </label>
                    <input
                      id="team-set-name"
                      type="text"
                      value={team.name}
                      readOnly
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm text-slate-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="team-set-motto"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Team motto
                    </label>
                    <input
                      id="team-set-motto"
                      type="text"
                      value={draft.motto}
                      onChange={(event) =>
                        updateDraft({ motto: event.target.value })
                      }
                      placeholder={team.motto}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Meeting time
                      </label>
                      <CustomSelect
                        ariaLabel="Team meeting time"
                        size="md"
                        value={draft.meetingTime}
                        onChange={(value) => updateDraft({ meetingTime: value })}
                        options={TIME_OPTIONS.map((time) => ({
                          value: time,
                          label: time,
                        }))}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Venue / hall
                      </label>
                      <CustomSelect
                        ariaLabel="Team venue"
                        size="md"
                        value={draft.venue}
                        onChange={(value) => updateDraft({ venue: value })}
                        options={VENUE_OPTIONS.map((venue) => ({
                          value: venue,
                          label: venue,
                        }))}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2: House & rotation */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    House colour &amp; rotation
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    House identity follows the main rotation cycle and drives
                    posters and roster badges.
                  </p>
                </div>
                <div className="lg:col-span-7 lg:max-w-lg">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                        <CalendarClock className="h-3 w-3" aria-hidden="true" />
                        Rotation slot
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        #{team.rotationOrder} in cycle
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                        <Palette className="h-3 w-3" aria-hidden="true" />
                        House colour
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${style.dotClass}`}
                          aria-hidden="true"
                        />
                        {style.label}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Programmes
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {team.programmesHandled} handled
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 3: Team leaders */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Team leaders
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Leaders listed here share this team workspace. Adding or
                    removing leaders is a main-admin action.
                  </p>
                </div>
                <div className="lg:col-span-7 lg:max-w-lg">
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
                    {teamLeaders.map((leader) => (
                      <div
                        key={leader.id}
                        className="flex items-center gap-3 px-4 py-3"
                      >
                        <Avatar
                          name={leader.name}
                          src={leader.avatarUrl}
                          size="md"
                          fallbackGradient={style.avatarGradient}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 truncate text-[13px] font-semibold text-slate-900">
                            {leader.name}
                            {leader.id === primaryLeader?.id && (
                              <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#234B84]">
                                Lead
                              </span>
                            )}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {leader.email}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                          {leader.availabilityPct}% available
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                    Main admin manages the leader roster.
                  </p>
                </div>
              </div>

              {/* Row 4: Role & topic presets */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Roles &amp; speech topics
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Shared presets keep stage roles and speech topics consistent
                    with the main Samajam.
                  </p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Stage roles
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "Anchor",
                        "Inaugurator",
                        "Chairperson",
                        "Speaker",
                        "Prayer",
                      ].map((role) => (
                        <span
                          key={role}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Recent topics
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "Eco-stewardship",
                        "Malayalam literature",
                        "Kindness",
                      ].map((topic) => (
                        <span
                          key={topic}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${style.chipClass}`}
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Link
                    href="/admin/settings"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                    Open global settings
                  </Link>
                </div>
              </div>
            </>
          )}

          {activeTab === "attendance" && (
            <>
              {/* Attendance target */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Attendance target
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Used for watchlist alerts, weekly summaries and the team
                    attendance trend target line.
                  </p>
                </div>
                <div className="lg:col-span-7 lg:max-w-lg">
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-800">
                        <Target
                          className="h-4 w-4 text-[#234B84]"
                          aria-hidden="true"
                        />
                        Weekly team target
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-sm font-semibold tabular-nums ring-1 ring-inset ${style.softPillClass}`}
                      >
                        {draft.targetAttendancePct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={98}
                      step={1}
                      value={draft.targetAttendancePct}
                      onChange={(event) =>
                        updateDraft({
                          targetAttendancePct: Number(event.target.value),
                        })
                      }
                      aria-label="Team attendance target"
                      className="mt-3 w-full accent-[#234B84]"
                    />
                    <div className="flex justify-between text-[10px] font-medium text-slate-400">
                      <span>60%</span>
                      <span>75%</span>
                      <span>90%</span>
                      <span>98%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendance alerts */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Watchlist &amp; alerts
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Keep co-leaders informed when students slip below the team
                    target.
                  </p>
                </div>
                <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-sm font-medium text-slate-900">
                        Absentee watchlist alerts
                      </span>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Flag students who miss two Tuesdays or drop below the
                        target after a session.
                      </p>
                    </div>
                    <RowToggle
                      checked={draft.notifyAbsentees}
                      onChange={(next) => updateDraft({ notifyAbsentees: next })}
                      ariaLabel="Toggle absentee watchlist alerts"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-sm font-medium text-slate-900">
                        24-hour reminder
                      </span>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Remind leaders the day before a team programme to lock
                        the sheet.
                      </p>
                    </div>
                    <RowToggle
                      checked={draft.reminder24h}
                      onChange={(next) => updateDraft({ reminder24h: next })}
                      ariaLabel="Toggle 24-hour attendance reminder"
                    />
                  </div>
                </div>
              </div>

              {/* Marking legend */}
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Marking legend
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Quick override codes used on the attendance sheet and the
                    student profile ledger.
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:col-span-7 lg:max-w-lg">
                  {[
                    {
                      code: "P",
                      label: "Present",
                      description: "On time for the Tuesday session",
                      className: "bg-emerald-600 text-white",
                    },
                    {
                      code: "L",
                      label: "Late",
                      description: "Arrived after the session start",
                      className: "bg-amber-500 text-white",
                    },
                    {
                      code: "E",
                      label: "Excused",
                      description: "Informed leave, counts as attended",
                      className: "bg-sky-600 text-white",
                    },
                    {
                      code: "A",
                      label: "Absent",
                      description: "Needs a co-leader follow-up",
                      className: "bg-rose-600 text-white",
                    },
                  ].map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5"
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${item.className}`}
                      >
                        {item.code}
                      </span>
                      <div>
                        <p className="text-[12.5px] font-semibold text-slate-800">
                          {item.label}
                        </p>
                        <p className="text-[10.5px] text-slate-500">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === "notifications" && (
            <>
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Leader notifications
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Choose which team summaries and reminders reach the leaders
                    on file.
                  </p>
                </div>
                <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-sm font-medium text-slate-900">
                        24-hour reminder
                      </span>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Email the team the day before a programme.
                      </p>
                    </div>
                    <RowToggle
                      checked={draft.reminder24h}
                      onChange={(next) => updateDraft({ reminder24h: next })}
                      ariaLabel="Toggle 24-hour reminder"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-sm font-medium text-slate-900">
                        Weekly digest
                      </span>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Send a Monday summary of attendance, open tasks, and the
                        next rotation slot.
                      </p>
                    </div>
                    <RowToggle
                      checked={draft.weeklyDigest}
                      onChange={(next) => updateDraft({ weeklyDigest: next })}
                      ariaLabel="Toggle weekly digest"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-sm font-medium text-slate-900">
                        Absentee alerts
                      </span>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Notify co-leaders when a student crosses the watchlist
                        threshold.
                      </p>
                    </div>
                    <RowToggle
                      checked={draft.notifyAbsentees}
                      onChange={(next) => updateDraft({ notifyAbsentees: next })}
                      ariaLabel="Toggle absentee alerts"
                    />
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-sm font-medium text-slate-900">
                        Co-leader settings access
                      </span>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Allow every team leader to change these preferences,
                        not just the lead.
                      </p>
                    </div>
                    <RowToggle
                      checked={draft.allowCoLeadersEdit}
                      onChange={(next) =>
                        updateDraft({ allowCoLeadersEdit: next })
                      }
                      ariaLabel="Toggle co-leader settings access"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Delivery inbox
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Notifications are sent to the team leaders listed in the
                    global roster.
                  </p>
                </div>
                <div className="lg:col-span-7 lg:max-w-lg">
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
                    {teamLeaders.map((leader) => (
                      <div
                        key={leader.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-slate-700">
                          <Mail
                            className="h-3.5 w-3.5 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                          <span className="truncate">{leader.email}</span>
                        </span>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                          Active
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "access" && (
            <>
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Workspace access
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Leaders get a focused workspace for their own team only.
                  </p>
                </div>
                <div className="space-y-2.5 lg:col-span-7 lg:max-w-lg">
                  <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-4 py-3">
                    <Users
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#234B84]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[12.5px] font-semibold text-slate-800">
                        Own team only
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        You can view students, attendance and tasks for{" "}
                        {team.name} only.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-4 py-3">
                    <CalendarClock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#234B84]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[12.5px] font-semibold text-slate-800">
                        Calendar is read-only
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        Date and cycle changes go through the main admin via
                        request change.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-4 py-3">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[12.5px] font-semibold text-slate-800">
                        Attendance edits are live
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                        Leaders can mark P / L / E / A and save the team sheet
                        for each Tuesday session.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset team preferences
          </button>
          <div className="flex items-center gap-2.5">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <CheckCircle2
                className="h-3.5 w-3.5 text-emerald-500"
                aria-hidden="true"
              />
              Changes apply to {team.name} only.
            </p>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || isSaving || isLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              {isSaving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </div>

      <AdminModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset team preferences?"
        subtitle={`This restores ${team.name}'s attendance, reminder, and schedule defaults.`}
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Your motto and team identity stay intact. This only resets the
            editable preference fields.
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleResetToDefaults}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Reset preferences
            </button>
          </div>
        </div>
      </AdminModal>

      <p className="sr-only">
        Settings for {team.name}. House {style.label}. Time zone{" "}
        {draft.meetingTime}. Venue {draft.venue}. Target{" "}
        {draft.targetAttendancePct}%.
      </p>
    </div>
  );
}
