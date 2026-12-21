"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  LogOut,
  Mail,
  Monitor,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
} from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import {
  useTeamAdmin,
  type TeamExtraSettings,
} from "@/components/team-admin/TeamAdminProvider";
import { TeamAdminShell } from "@/components/team-admin/TeamAdminShell";
import type { DevicePlatformType } from "@/lib/users-leaders-data";

type SettingsTab = "team" | "leaders" | "topics" | "devices";

function DeviceIcon({ type }: { type: DevicePlatformType }) {
  if (type === "mobile") {
    return <Smartphone className="h-5 w-5 text-[#234B84]" aria-hidden="true" />;
  }
  if (type === "tablet") {
    return <Tablet className="h-5 w-5 text-[#234B84]" aria-hidden="true" />;
  }
  return <Monitor className="h-5 w-5 text-[#234B84]" aria-hidden="true" />;
}

export function TeamAdminSettingsClient() {
  const {
    activeLeader,
    activeTeam,
    houseTheme,
    coLeaders,
    teamSettings,
    leaderDevices,
    saveTeamSettings,
    signOutDevice,
    signOutAllOtherDevices,
    toggleTrustDevice,
    showToast,
  } = useTeamAdmin();

  const [activeTab, setActiveTab] = useState<SettingsTab>("team");
  const [draftTeamName, setDraftTeamName] = useState(activeTeam.name);
  const [draftShortName, setDraftShortName] = useState(activeTeam.shortName);
  const [draftMotto, setDraftMotto] = useState(activeTeam.motto);
  const [draftLeaderName, setDraftLeaderName] = useState(activeLeader.name);
  const [draftAvailability, setDraftAvailability] = useState(
    activeLeader.availabilityPct
  );
  const [draftExtra, setDraftExtra] = useState<TeamExtraSettings>(teamSettings);
  const [newTopicInput, setNewTopicInput] = useState("");

  const hasUnsavedChanges = useMemo(() => {
    return (
      draftTeamName.trim() !== activeTeam.name ||
      draftShortName.trim() !== activeTeam.shortName ||
      draftMotto.trim() !== activeTeam.motto ||
      draftLeaderName.trim() !== activeLeader.name ||
      draftAvailability !== activeLeader.availabilityPct ||
      draftExtra.targetAttendancePct !== teamSettings.targetAttendancePct ||
      draftExtra.defaultVenue !== teamSettings.defaultVenue ||
      draftExtra.watchlistAlerts !== teamSettings.watchlistAlerts ||
      draftExtra.autoPosterTheme !== teamSettings.autoPosterTheme ||
      draftExtra.emailDigest !== teamSettings.emailDigest ||
      draftExtra.topicPresets.length !== teamSettings.topicPresets.length
    );
  }, [
    draftTeamName,
    draftShortName,
    draftMotto,
    draftLeaderName,
    draftAvailability,
    draftExtra,
    activeTeam,
    activeLeader,
    teamSettings,
  ]);

  const handleCancel = () => {
    setDraftTeamName(activeTeam.name);
    setDraftShortName(activeTeam.shortName);
    setDraftMotto(activeTeam.motto);
    setDraftLeaderName(activeLeader.name);
    setDraftAvailability(activeLeader.availabilityPct);
    setDraftExtra(teamSettings);
    showToast("Reverted unsaved team settings");
  };

  const handleSave = () => {
    saveTeamSettings({
      teamName: draftTeamName,
      shortName: draftShortName,
      motto: draftMotto,
      leaderName: draftLeaderName,
      leaderAvailabilityPct: draftAvailability,
      extra: draftExtra,
    });
  };

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTopicInput.trim();
    if (!cleaned) return;
    setDraftExtra((prev) => ({
      ...prev,
      topicPresets: [cleaned, ...prev.topicPresets],
    }));
    setNewTopicInput("");
    showToast("Added speech topic preset");
  };

  const tabMeta: {
    id: SettingsTab;
    label: string;
    badge?: string | number;
  }[] = [
    { id: "team", label: "Team Profile" },
    { id: "leaders", label: "Co-Leaders", badge: coLeaders.length },
    {
      id: "topics",
      label: "Speech Topics",
      badge: draftExtra.topicPresets.length,
    },
    { id: "devices", label: "Logged Devices", badge: leaderDevices.length },
  ];

  const activeTabLabel =
    tabMeta.find((t) => t.id === activeTab)?.label ?? "Team Profile";

  return (
    <TeamAdminShell activeNavId="settings">
      {/* Main Floating White Settings Workspace */}
      <div className="mt-7 min-h-[calc(100dvh-8.5rem)] overflow-visible rounded-[24px] border border-white/80 bg-white pb-8 shadow-xl shadow-blue-950/10">
        {/* House-Tinted Cover Banner */}
        <div className="p-4 pb-0 sm:p-5 sm:pb-0">
          <div
            className={`h-32 w-full rounded-[20px] bg-gradient-to-r ${houseTheme.bannerGradient} sm:h-36`}
          />
        </div>

        <div className="px-5 sm:px-8">
          {/* Overlapping Profile & Action Bar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="flex -mt-10 rounded-2xl bg-white p-0.5 shadow-lg ring-1 ring-slate-200/70 sm:-mt-12">
                <Avatar
                  name={draftLeaderName || activeLeader.name}
                  src={activeLeader.avatarUrl}
                  size="lg"
                  fallbackGradient={activeLeader.avatarGradient}
                  className="!h-16 !w-16 !rounded-2xl sm:!h-20 sm:!w-20"
                />
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-semibold text-slate-900 sm:text-xl">
                    {draftTeamName || activeTeam.name}
                  </span>
                  <BadgeCheck
                    className="h-5 w-5 fill-[#2563EB] text-white"
                    aria-label="Verified Team Leader"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  {activeLeader.email} · Rotation #{activeTeam.rotationOrder}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCancel}
                disabled={!hasUnsavedChanges}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                {hasUnsavedChanges ? "Save changes *" : "Save changes"}
              </button>
            </div>
          </div>

          {/* Breadcrumb + Heading + Horizontal Pill Tabs */}
          <div className="mt-7 flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs text-slate-400">
                {activeTeam.name} <span className="mx-1">/</span>{" "}
                <span className="text-slate-600">{activeTabLabel}</span>
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                Settings
              </h1>
            </div>

            <div
              role="tablist"
              aria-label="Team Admin settings sections"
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
                {activeTeam.name} · Rotation Slot #{activeTeam.rotationOrder}
              </p>
              <p className="text-xs text-slate-500">
                Target {draftExtra.targetAttendancePct}%+ ·{" "}
                {draftExtra.defaultVenue} · {coLeaders.length}/3 verified
                co-leaders
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/team-admin/attendance"
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Open Roll Call
              </Link>
              <Link
                href="/team-admin/calendar"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
              >
                Assign Roles
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Divided Two-Column Rows */}
          <div className="divide-y divide-slate-100 py-2">
            {activeTab === "team" && (
              <>
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Team identity &amp; motto
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Displayed across your house dashboard, roll calls, and
                      weekly posters.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="ta-set-teamname"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Team Name
                        </label>
                        <input
                          id="ta-set-teamname"
                          type="text"
                          value={draftTeamName}
                          onChange={(e) => setDraftTeamName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="ta-set-short"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Short Badge Name
                        </label>
                        <input
                          id="ta-set-short"
                          type="text"
                          value={draftShortName}
                          onChange={(e) => setDraftShortName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="ta-set-motto"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        Team Motto
                      </label>
                      <textarea
                        id="ta-set-motto"
                        rows={2}
                        value={draftMotto}
                        onChange={(e) => setDraftMotto(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Attendance target &amp; venue
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Set your house attendance goal and default Tuesday stage
                      hall.
                    </p>
                  </div>
                  <div className="space-y-4 lg:col-span-7 lg:max-w-lg">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="ta-set-target"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Target Attendance (%)
                        </label>
                        <input
                          id="ta-set-target"
                          type="number"
                          min={60}
                          max={100}
                          value={draftExtra.targetAttendancePct}
                          onChange={(e) =>
                            setDraftExtra((prev) => ({
                              ...prev,
                              targetAttendancePct: Math.max(
                                60,
                                Math.min(100, Number(e.target.value) || 85)
                              ),
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-slate-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="ta-set-venue"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Default Venue
                        </label>
                        <CustomSelect
                          id="ta-set-venue"
                          ariaLabel="Default venue"
                          value={draftExtra.defaultVenue}
                          onChange={(v) =>
                            setDraftExtra((prev) => ({
                              ...prev,
                              defaultVenue: v,
                            }))
                          }
                          options={[
                            {
                              value: "Main Samajam Hall",
                              label: "Main Samajam Hall",
                            },
                            {
                              value: "Auditorium Block B",
                              label: "Auditorium Block B",
                            },
                            {
                              value: "Open Courtyard Stage",
                              label: "Open Courtyard Stage",
                            },
                          ]}
                          size="md"
                        />
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {(
                        [
                          {
                            key: "watchlistAlerts",
                            title: "Weekly watchlist alerts",
                            desc: "Highlight students below 75% on your Overview dashboard",
                          },
                          {
                            key: "autoPosterTheme",
                            title: "Auto-apply house theme in Poster Studio",
                            desc: `Pre-select ${houseTheme.label} palette for ${activeTeam.shortName} programmes`,
                          },
                        ] as const
                      ).map((sw) => {
                        const checked = draftExtra[sw.key];
                        return (
                          <div
                            key={sw.key}
                            className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3"
                          >
                            <div>
                              <p className="text-xs font-semibold text-slate-900">
                                {sw.title}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {sw.desc}
                              </p>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={checked}
                              aria-label={sw.title}
                              onClick={() =>
                                setDraftExtra((prev) => ({
                                  ...prev,
                                  [sw.key]: !prev[sw.key],
                                }))
                              }
                              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                                checked ? "bg-[#12161E]" : "bg-slate-300"
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                                  checked ? "translate-x-6" : "translate-x-1"
                                }`}
                              />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === "leaders" && (
              <>
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Your leader profile
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Update your display name and weekly Samajam availability.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="ta-ldr-name"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Display Name
                        </label>
                        <input
                          id="ta-ldr-name"
                          type="text"
                          value={draftLeaderName}
                          onChange={(e) => setDraftLeaderName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="ta-ldr-avail"
                          className="mb-1 block text-xs font-medium text-slate-600"
                        >
                          Weekly Availability (%)
                        </label>
                        <input
                          id="ta-ldr-avail"
                          type="number"
                          min={10}
                          max={100}
                          value={draftAvailability}
                          onChange={(e) =>
                            setDraftAvailability(Number(e.target.value) || 85)
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-slate-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      All 3 team co-leaders
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Verified Google accounts sharing access to {activeTeam.name}
                      .
                    </p>
                  </div>
                  <div className="space-y-2.5 lg:col-span-7 lg:max-w-lg">
                    {coLeaders.map((ldr) => (
                      <div
                        key={ldr.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            name={ldr.name}
                            src={ldr.avatarUrl}
                            size="sm"
                            fallbackGradient={ldr.avatarGradient}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900">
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
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === "topics" && (
              <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Bilingual speech topic presets
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Keep ready-made Malayalam &amp; English speech themes for{" "}
                    {activeTeam.shortName} speakers.
                  </p>
                </div>
                <div className="space-y-3 lg:col-span-7 lg:max-w-lg">
                  <form onSubmit={handleAddTopic} className="flex gap-2">
                    <input
                      type="text"
                      value={newTopicInput}
                      onChange={(e) => setNewTopicInput(e.target.value)}
                      placeholder="Add speech topic preset..."
                      aria-label="New speech topic preset"
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add
                    </button>
                  </form>

                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
                    {draftExtra.topicPresets.map((topic) => (
                      <div
                        key={topic}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <span className="font-medium text-slate-800">
                          {topic}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftExtra((prev) => ({
                              ...prev,
                              topicPresets: prev.topicPresets.filter(
                                (t) => t !== topic
                              ),
                            }))
                          }
                          aria-label={`Remove ${topic}`}
                          className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "devices" && (
              <>
                <div className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Logged devices &amp; sessions
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Active sessions for{" "}
                      <span className="font-mono">{activeLeader.email}</span>.
                    </p>
                  </div>
                  <div className="space-y-3 lg:col-span-7 lg:max-w-2xl">
                    {leaderDevices.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500">
                        No active devices left for {activeLeader.name}.
                      </p>
                    ) : (
                      leaderDevices.map((dev) => (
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
                                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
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
                              onClick={() => toggleTrustDevice(dev.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Check
                                className="h-3 w-3 text-emerald-600"
                                aria-hidden="true"
                              />
                              {dev.trusted ? "Trusted" : "Mark Trusted"}
                            </button>
                            <button
                              type="button"
                              onClick={() => signOutDevice(dev.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#12161E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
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
                      Sign out other devices
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Revoke all sessions except your primary browser.
                    </p>
                  </div>
                  <div className="lg:col-span-7 lg:max-w-lg">
                    <button
                      type="button"
                      onClick={signOutAllOtherDevices}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Sign Out All Other Devices
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </TeamAdminShell>
  );
}
