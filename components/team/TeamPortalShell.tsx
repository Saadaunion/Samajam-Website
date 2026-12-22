"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  LayoutDashboard,
  ListTodo,
  LogOut,
  PanelLeft,
  PanelLeftClose,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { useNavLayout } from "@/lib/nav-layout";
import { createClient } from "@/lib/supabase/client";
import {
  TEAM_PORTAL_NAV,
  TEAM_PORTAL_SECTIONS,
  TEAM_PROGRAMME_NAV,
  getTeamPortalStyle,
  type TeamPortalSection,
  type TeamProgrammeTab,
} from "@/lib/team-portal-data";
import {
  getTeamColorHex,
  getTeamDotClass,
  type ManagedTeam,
  type TeamLeaderProfile,
} from "@/lib/teams-mock-data";

function SectionIcon({
  icon,
  active,
  className = "h-4 w-4",
}: {
  icon: (typeof TEAM_PORTAL_NAV)[number]["icon"] | "leads";
  active: boolean;
  className?: string;
}) {
  const cls = `${className} shrink-0 ${active ? "text-slate-900" : "text-slate-500"}`;
  switch (icon) {
    case "overview":
      return <LayoutDashboard className={cls} aria-hidden="true" />;
    case "students":
      return <Users className={cls} aria-hidden="true" />;
    case "attendance":
      return <ClipboardCheck className={cls} aria-hidden="true" />;
    case "calendar":
      return <CalendarDays className={cls} aria-hidden="true" />;
    case "todos":
      return <ListTodo className={cls} aria-hidden="true" />;
    case "leads":
      return <UserPlus className={cls} aria-hidden="true" />;
    case "settings":
      return <Settings className={cls} aria-hidden="true" />;
  }
}

interface TeamPortalSidebarProps {
  team: ManagedTeam;
  teams: ManagedTeam[];
  activeLeader: TeamLeaderProfile;
  activeSection: TeamPortalSection;
  activeProgrammeTab?: TeamProgrammeTab;
  programmeTitle?: string;
  programmeSequenceNo?: number;
  badges?: Partial<Record<string, string | number>>;
  onSelectSection: (section: TeamPortalSection) => void;
  onSelectProgrammeTab?: (tab: TeamProgrammeTab) => void;
  onSelectTeam: (teamId: string) => void;
  onCloseSidebar: () => void;
}

function TeamPortalSidebar({
  team,
  teams,
  activeLeader,
  activeSection,
  activeProgrammeTab,
  programmeTitle,
  programmeSequenceNo,
  badges,
  onSelectSection,
  onSelectProgrammeTab,
  onSelectTeam,
  onCloseSidebar,
}: TeamPortalSidebarProps) {
  const style = getTeamPortalStyle(team.color);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Focus sidebar search with `/` shortcut when not typing in another field
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const q = query.trim().toLowerCase();
  const programmeLabel = programmeTitle
    ? programmeTitle
      .replace(/^Team \w+ /, "")
      .replace(/^General Group /, "")
    : null;
  const programmeTitleMatches = Boolean(
    q &&
    (programmeTitle?.toLowerCase().includes(q) ||
      programmeLabel?.toLowerCase().includes(q))
  );
  const matchingProgrammeSubLinks = q
    ? TEAM_PROGRAMME_NAV.filter((sub) =>
      sub.label.toLowerCase().includes(q)
    )
    : TEAM_PROGRAMME_NAV;
  const visibleProgrammeSubLinks =
    q && !programmeTitleMatches
      ? matchingProgrammeSubLinks
      : TEAM_PROGRAMME_NAV;
  const programmeGroupMatches = Boolean(
    activeProgrammeTab &&
    (programmeTitleMatches || matchingProgrammeSubLinks.length > 0)
  );
  const visibleNav = q
    ? TEAM_PORTAL_NAV.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.id === "calendar" && programmeGroupMatches)
    )
    : TEAM_PORTAL_NAV;

  return (
    <aside
      aria-label="Team leader navigation"
      className="flex h-full w-[264px] flex-col bg-[#F2F3F6] px-2.5 py-2.5 text-slate-800"
    >
      <div className="mb-2.5 flex items-center justify-between gap-1.5 px-1 pt-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#141923] text-white shadow-xs">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-light text-slate-400">/</span>
          <div
            title={activeLeader?.email}
            className="flex min-w-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200/80"
          >
            <User
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span className="truncate">
              {activeLeader?.email || "leader@samajam.org"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseSidebar}
          aria-label="Collapse sidebar"
          title="Collapse sidebar (⌘B)"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white hover:text-slate-900"
        >
          <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-[18px] bg-[#F9FAFB] p-2.5 ring-1 ring-slate-200/70">
        <div>
          <p className="px-1 pb-1 text-[10.5px] font-medium text-slate-400">
            {teams.length > 1 ? "Preview team" : "Assigned team"}
          </p>
          {teams.length > 1 ? (
            <CustomSelect
              ariaLabel="Switch team preview"
              size="sm"
              rounded="xl"
              iconVariant="chevrons"
              value={team.id}
              onChange={onSelectTeam}
              options={teams.map((t) => ({
                value: t.id,
                label: t.name,
                dotClass: getTeamDotClass(t.color),
                dotColor: getTeamColorHex(t.color),
                hint: `#${t.rotationOrder}`,
              }))}
            />
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-2xs">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${getTeamDotClass(team.color)}`}
                style={{ backgroundColor: getTeamColorHex(team.color) }}
                aria-hidden="true"
              />
              <span className="truncate">{team.name}</span>
            </div>
          )}
        </div>

        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            aria-label="Search leader menu"
            className="w-full rounded-xl bg-[#ECEEF2] py-1.5 pl-8 pr-8 text-[13px] text-slate-800 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 ring-1 ring-slate-200/80"
          >
            /
          </span>
        </div>

        <nav
          aria-label="Leader sections"
          className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5"
        >
          <div className="space-y-0.5">
            <p className="px-2 pb-0.5 text-[11px] font-medium text-slate-500">
              Team
            </p>

            {visibleNav.length === 0 && (
              <p className="rounded-xl bg-white px-3 py-6 text-center text-[12px] text-slate-500 ring-1 ring-slate-200/80">
                No menu items match “{query.trim()}”.
              </p>
            )}

            {visibleNav.map((item) => {
              const isProgrammeGroup =
                item.id === "calendar" && Boolean(activeProgrammeTab);
              const isActive = item.id === activeSection && !activeProgrammeTab;
              const badge = badges?.[item.id];
              return (
                <div key={item.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    aria-expanded={isProgrammeGroup ? true : undefined}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13px] transition ${
                      isProgrammeGroup
                        ? "bg-[#ECEEF2]/80 font-semibold text-slate-900"
                        : isActive
                          ? "bg-[#E6E8ED] font-semibold text-slate-950"
                          : "font-medium text-slate-600 hover:bg-slate-200/55 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <SectionIcon
                        icon={item.icon}
                        active={isActive || isProgrammeGroup}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {isProgrammeGroup ? (
                      <ChevronUp
                        className="h-3.5 w-3.5 shrink-0 text-slate-500"
                        aria-hidden="true"
                      />
                    ) : badge !== undefined ? (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                          isActive
                            ? "bg-white text-slate-700 ring-1 ring-slate-200"
                            : "bg-slate-200/80 text-slate-600"
                        }`}
                      >
                        {badge}
                      </span>
                    ) : null}
                  </button>

                  {isProgrammeGroup && (
                    <ul
                      aria-label={`${programmeLabel ?? programmeTitle} sections`}
                      className="ml-[16px] mt-1 space-y-0.5"
                    >
                      <li className="relative pl-3.5">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 left-0 top-0 w-px bg-slate-200/90"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-0 top-0 h-[18px] w-3 rounded-bl-[8px] border-b border-l border-slate-200/90"
                        />
                        <button
                          type="button"
                          onClick={() => onSelectProgrammeTab?.("overview")}
                          className="flex w-full items-center gap-2 rounded-xl bg-slate-200/45 px-2 py-1.5 text-left text-[12.5px] font-semibold text-slate-900 transition hover:bg-slate-200/70"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${style.avatarGradient} font-mono text-[9px] font-semibold text-white`}
                          >
                            {programmeSequenceNo ?? "#"}
                          </span>
                          <span className="truncate">
                            {programmeLabel ?? programmeTitle}
                          </span>
                        </button>
                      </li>

                      {visibleProgrammeSubLinks.map((sub, subIdx) => {
                        const isSubActive = sub.id === activeProgrammeTab;
                        const isLastSub =
                          subIdx === visibleProgrammeSubLinks.length - 1;
                        const subBadge = badges?.[sub.id];
                        return (
                          <li key={sub.id} className="relative pl-6">
                            {!isLastSub && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute bottom-0 left-0 top-0 w-px bg-slate-200/90"
                              />
                            )}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-0 top-0 h-[17px] w-4 rounded-bl-[7px] border-b border-l border-slate-200/90"
                            />
                            <button
                              type="button"
                              onClick={() => onSelectProgrammeTab?.(sub.id)}
                              aria-current={isSubActive ? "page" : undefined}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-[12.5px] transition ${
                                isSubActive
                                  ? "bg-white font-semibold text-slate-950 shadow-2xs ring-1 ring-slate-200/80"
                                  : "font-medium text-slate-500 hover:bg-white/75 hover:text-slate-900"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <SectionIcon
                                  icon={sub.icon}
                                  active={isSubActive}
                                  className="h-3.5 w-3.5"
                                />
                                <span className="truncate">{sub.label}</span>
                              </span>
                              {isSubActive ? (
                                <ChevronRight
                                  className="h-3.5 w-3.5 shrink-0 text-slate-700"
                                  aria-hidden="true"
                                />
                              ) : subBadge !== undefined ? (
                                <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-600">
                                  {subBadge}
                                </span>
                              ) : null}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </nav>

        <div className="mt-3 space-y-2 border-t border-slate-200/70 pt-2.5">
          <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/80">
            {programmeTitle ? (
              <div className="flex items-start gap-2.5">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${style.bannerGradient} text-sm font-bold text-white shadow-sm`}
                >
                  {team.shortName.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-slate-950">
                    {programmeTitle}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {team.name} · programme workspace
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${style.bannerGradient} text-sm font-bold text-white shadow-sm`}
                >
                  {team.shortName.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-slate-950">
                    {team.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {activeLeader.name}
                  </p>
                </div>
              </div>
            )}

            <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10.5px]">
              <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                <p className="text-slate-400">Rotation</p>
                <p className="font-semibold text-slate-800">
                  #{team.rotationOrder}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-2 py-1.5">
                <p className="text-slate-400">House</p>
                <p className="truncate font-semibold text-slate-800">
                  {style.label.split(" ")[0]}
                </p>
              </div>
            </div>

            <div className="mt-2 flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${style.dotClass}`}
                aria-hidden="true"
              />
              <span className={`text-[10.5px] font-medium ${style.textClass}`}>
                {style.label} · Leader portal
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const supabase = createClient();
              await supabase.auth.signOut();
              window.location.href = "/login";
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-slate-500 transition hover:bg-white hover:text-slate-900"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}

interface TeamPortalShellProps {
  team: ManagedTeam;
  teams: ManagedTeam[];
  activeLeader: TeamLeaderProfile;
  activeSection: TeamPortalSection;
  activeProgrammeTab?: TeamProgrammeTab;
  programmeTitle?: string;
  programmeSequenceNo?: number;
  badges?: Partial<Record<string, string | number>>;
  onSelectSection: (section: TeamPortalSection) => void;
  onSelectProgrammeTab?: (tab: TeamProgrammeTab) => void;
  onSelectTeam: (teamId: string) => void;
  toastMessage?: string | null;
  children: React.ReactNode;
}

export function TeamPortalShell({
  team,
  teams,
  activeLeader,
  activeSection,
  activeProgrammeTab,
  programmeTitle,
  programmeSequenceNo,
  badges,
  onSelectSection,
  onSelectProgrammeTab,
  onSelectTeam,
  toastMessage,
  children,
}: TeamPortalShellProps) {
  const [navLayout, setNavLayout] = useNavLayout();
  const desktopSidebarOpen = navLayout === "sidebar";
  const setDesktopSidebarOpen = (
    updater: boolean | ((prev: boolean) => boolean)
  ) => {
    const next =
      typeof updater === "function" ? updater(desktopSidebarOpen) : updater;
    setNavLayout(next ? "sidebar" : "navbar");
  };
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const style = getTeamPortalStyle(team.color);
  const activeNav =
    TEAM_PROGRAMME_NAV.find(
      (item) => activeProgrammeTab && item.id === activeProgrammeTab
    ) ??
    TEAM_PORTAL_NAV.find((item) => item.id === activeSection) ??
    TEAM_PORTAL_NAV[0];

  const handleSelectProgrammeTab = (tab: TeamProgrammeTab) => {
    setMobileSidebarOpen(false);
    onSelectProgrammeTab?.(tab);
  };

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setDesktopSidebarOpen((prev) => !prev);
      } else if (e.key === "Escape" && mobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [mobileSidebarOpen]);

  const handleSelectSection = (section: TeamPortalSection) => {
    setMobileSidebarOpen(false);
    onSelectSection(section);
  };

  return (
    <div
      data-sidebar-open={desktopSidebarOpen ? "true" : "false"}
      className={`group/shell min-h-screen w-full py-2 text-slate-900 lg:h-screen lg:overflow-hidden ${
        desktopSidebarOpen ? "bg-[#F2F3F6]" : "samajam-admin-bg"
      }`}
    >
      <div className="flex min-h-screen w-full lg:h-full">
        {desktopSidebarOpen && (
          <div className="hidden h-full shrink-0 lg:block">
            <TeamPortalSidebar
              team={team}
              teams={teams}
              activeLeader={activeLeader}
              activeSection={activeSection}
              activeProgrammeTab={activeProgrammeTab}
              programmeTitle={programmeTitle}
              programmeSequenceNo={programmeSequenceNo}
              badges={badges}
              onSelectSection={handleSelectSection}
              onSelectProgrammeTab={handleSelectProgrammeTab}
              onSelectTeam={onSelectTeam}
              onCloseSidebar={() => setDesktopSidebarOpen(false)}
            />
          </div>
        )}

        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Close sidebar overlay"
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
            />
            <div className="relative z-10 h-full shadow-2xl">
              <TeamPortalSidebar
                team={team}
                teams={teams}
                activeLeader={activeLeader}
                activeSection={activeSection}
                activeProgrammeTab={activeProgrammeTab}
                programmeTitle={programmeTitle}
                badges={badges}
                onSelectSection={handleSelectSection}
                onSelectProgrammeTab={handleSelectProgrammeTab}
                onSelectTeam={onSelectTeam}
                onCloseSidebar={() => setMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        <div
          className={`min-w-0 flex-1 bg-[#F2F9FF] lg:h-full lg:overflow-y-auto lg:overscroll-contain ${
            desktopSidebarOpen ? "lg:rounded-l-[28px]" : ""
          }`}
        >
          <div className="samajam-admin-bg min-h-full px-4 pb-12 pt-5 sm:px-6 lg:px-8">
            <header className="relative z-20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-expanded={mobileSidebarOpen}
                  aria-label="Open sidebar menu"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-md ring-1 ring-white/25 transition hover:bg-white/25 lg:hidden"
                >
                  <PanelLeft className="h-4 w-4" aria-hidden="true" />
                </button>

                {!desktopSidebarOpen && (
                <Link
                  href="/team"
                  className="flex items-center gap-2.5 text-white focus:outline-none"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md ring-1 ring-white/25">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-lg font-semibold tracking-tight text-white">
                    Samajam
                  </span>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/85 ring-1 ring-white/20 backdrop-blur-md">
                    Leader
                  </span>
                </Link>
                )}
              </div>

              {!desktopSidebarOpen && (
              <nav
                aria-label="Team portal navigation"
                className="order-3 flex w-full items-center justify-start gap-1 overflow-x-auto pb-1 sm:order-2 sm:w-auto sm:justify-center sm:pb-0"
              >
                {(activeProgrammeTab
                  ? TEAM_PROGRAMME_NAV.map((item) => ({
                    id: item.id,
                    label: item.shortLabel,
                  }))
                  : TEAM_PORTAL_NAV.map((item) => ({
                    id: item.id,
                    label: item.shortLabel,
                  }))
                ).map((item) => {
                  const isActive = activeProgrammeTab
                    ? item.id === activeProgrammeTab
                    : item.id === activeSection;
                  const handleSelect = () => {
                    if (activeProgrammeTab) {
                      handleSelectProgrammeTab(item.id as TeamProgrammeTab);
                    } else {
                      handleSelectSection(item.id as TeamPortalSection);
                    }
                  };
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={handleSelect}
                      aria-current={isActive ? "page" : undefined}
                      className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                        isActive
                          ? "bg-white/20 px-4 text-white backdrop-blur-md ring-1 ring-white/15"
                          : "text-white/75 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </nav>
              )}

              <div className="order-2 flex items-center gap-2.5 sm:order-3">
                <div className="hidden items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-white backdrop-blur-md ring-1 ring-white/20 sm:flex">
                  <Avatar
                    name={activeLeader.name}
                    src={activeLeader.avatarUrl}
                    size="sm"
                    fallbackGradient={style.avatarGradient}
                  />
                  <span className="max-w-[120px] truncate text-[11px] font-semibold">
                    {activeLeader.name}
                  </span>
                </div>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
                >
                  <Shield className="h-3.5 w-3.5 text-[#234B84]" aria-hidden="true" />
                  Admin
                </Link>
              </div>
            </header>

            <section className="mt-8 max-w-3xl pt-2">
              <h1 className="text-3xl font-medium tracking-tight text-white sm:text-[40px] sm:leading-[1.12]">
                {activeProgrammeTab && programmeTitle ? (
                  <>
                    {programmeTitle}
                    <span className="ml-2 text-white/65">Programme</span>
                  </>
                ) : (
                  <>
                    {team.name}
                    <span className="ml-2 text-white/65">Leader Workspace</span>
                  </>
                )}
              </h1>
              <p className="mt-3 text-sm text-white/80">
                {activeNav.description}
              </p>
            </section>

            {children}
          </div>
        </div>
      </div>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-full bg-[#11151C] px-4 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export function TeamPortalPageFallback() {
  return (
    <div className="min-h-screen w-full bg-[#F2F3F6] py-2 lg:h-screen lg:overflow-hidden">
      <div className="flex min-h-screen w-full lg:h-full">
        <div className="hidden h-full w-[264px] shrink-0 lg:block" />
        <div className="samajam-admin-bg min-w-0 flex-1 px-4 pb-12 pt-5 sm:px-6 lg:rounded-l-[28px] lg:px-8" />
      </div>
    </div>
  );
}

export function TeamPortalSectionTabs({
  activeSection,
  onSelectSection,
}: {
  activeSection: TeamPortalSection;
  onSelectSection: (section: TeamPortalSection) => void;
}) {
  return (
    <div className="mt-6 flex flex-col gap-3 rounded-[24px] border border-white/80 bg-white/95 p-3 shadow-xl shadow-blue-950/10 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-5 lg:hidden">
      <div
        role="tablist"
        aria-label="Team portal sections"
        className="flex flex-wrap items-center gap-1.5"
      >
        {TEAM_PORTAL_NAV.map((tab) => {
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectSection(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? "bg-[#12161E] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <SectionIcon
                icon={tab.icon}
                active={isActive}
                className="h-3.5 w-3.5"
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
      <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
        <ChevronDown className="h-3 w-3" aria-hidden="true" />
        {TEAM_PORTAL_SECTIONS.length} team sections
      </span>
    </div>
  );
}
