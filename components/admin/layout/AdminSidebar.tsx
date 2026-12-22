"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useSettingsQuery } from "@/lib/hooks/useSettings";
import {
  Archive,
  BarChart2,
  Box,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Database,
  GitBranch,
  Hash,
  History,
  Home,
  KeyRound,
  LayoutGrid,
  LifeBuoy,
  ListTodo,
  PanelLeftClose,
  Search,
  Settings,
  Sparkles,
  Star,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import type { AdminTeamCard } from "@/lib/admin-mock-data";
import { useCalendarQuery } from "@/lib/hooks/useCalendar";
import { useProgrammesQuery } from "@/lib/hooks/useProgrammes";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import { type ProgrammeDetailTab } from "@/lib/programmes-posters-data";
import {
  getTeamColorHex,
  getTeamDotClass,
  type TeamBadgeColor,
  type TeamDetailTab,
} from "@/lib/teams-mock-data";

export interface SidebarNavItem {
  id: string;
  label: string;
  todoId: string;
  href?: string;
  icon:
  | "home"
  | "users"
  | "hash"
  | "tasks"
  | "settings"
  | "grid"
  | "chart"
  | "trending"
  | "star"
  | "box"
  | "history"
  | "archive"
  | "database"
  | "key"
  | "todo"
  | "git-branch"
  | "support";
}

interface SidebarSection {
  id: string;
  heading: string;
  hasTeamSelector?: boolean;
  items: SidebarNavItem[];
}

const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    id: "samajam",
    heading: "Samajam",
    items: [
      {
        id: "overview",
        label: "Overview",
        todoId: "ADM-01",
        href: "/admin",
        icon: "home",
      },
      {
        id: "students",
        label: "Students",
        todoId: "ADM-02",
        href: "/admin/students",
        icon: "users",
      },
      {
        id: "teams",
        label: "Teams",
        todoId: "ADM-04",
        href: "/admin/teams",
        icon: "hash",
      },
      {
        id: "todos",
        label: "Tasks & Todos",
        todoId: "ADM-08",
        href: "/admin/todos",
        icon: "tasks",
      },
    ],
  },
  {
    id: "cycle",
    heading: "Team / Cycle",
    hasTeamSelector: true,
    items: [
      {
        id: "calendar",
        label: "Calendar",
        todoId: "CAL-01",
        href: "/admin/calendar",
        icon: "grid",
      },
      {
        id: "attendance",
        label: "Attendance",
        todoId: "ADM-07",
        href: "/admin/attendance",
        icon: "chart",
      },
      {
        id: "analytics",
        label: "Analytics & Reports",
        todoId: "ANL-01",
        href: "/admin/analytics",
        icon: "trending",
      },
      {
        id: "programmes",
        label: "Programmes",
        todoId: "PRG-01",
        href: "/admin/programmes",
        icon: "star",
      },
      {
        id: "templates",
        label: "Poster Templates",
        todoId: "PST-01",
        href: "/admin/poster-templates",
        icon: "box",
      },
      {
        id: "posters",
        label: "Poster Generator",
        todoId: "PST-02",
        href: "/admin/posters",
        icon: "history",
      },
      // {
      //   id: "profiles",
      //   label: "Student Profiles",
      //   todoId: "STU-01",
      //   href: "/admin/students/st-1",
      //   icon: "archive",
      // },
    ],
  },
  {
    id: "admin",
    heading: "Administration",
    items: [
      // {
      //   id: "leader-portal",
      //   label: "Leader Portal",
      //   todoId: "ADM-07",
      //   href: "/team",
      //   icon: "grid",
      // },
      {
        id: "users",
        label: "Users & Leaders",
        todoId: "ADM-06",
        href: "/admin/users",
        icon: "database",
      },
      // {
      //   id: "team-admin",
      //   label: "Team Admin Portal",
      //   todoId: "LDR-03",
      //   href: "/team",
      //   icon: "key",
      // },
      {
        id: "settings",
        label: "Settings",
        todoId: "CAL-07",
        href: "/admin/settings",
        icon: "settings",
      },
    ],
  },
  {
    id: "developer",
    heading: "Developer",
    items: [
      {
        id: "database",
        label: "Database",
        todoId: "DEV-00",
        href: "/admin/database",
        icon: "database",
      },
      {
        id: "connection",
        label: "Connection",
        todoId: "DEV-01",
        href: "/admin/connection",
        icon: "git-branch",
      },
      {
        id: "mcp",
        label: "MCP",
        todoId: "DEV-02",
        href: "/admin/mcp",
        icon: "box",
      },
      {
        id: "support",
        label: "Support",
        todoId: "SUP-01",
        href: "/admin/support",
        icon: "support",
      },
    ],
  },
];

function NavIcon({
  icon,
  active,
}: {
  icon: SidebarNavItem["icon"];
  active: boolean;
}) {
  const cls = `h-4 w-4 shrink-0 ${active ? "text-slate-900" : "text-slate-500"
    }`;
  switch (icon) {
    case "home":
      return <Home className={cls} aria-hidden="true" />;
    case "users":
      return <Users className={cls} aria-hidden="true" />;
    case "hash":
      return <Hash className={cls} aria-hidden="true" />;
    case "tasks":
      return <CheckSquare className={cls} aria-hidden="true" />;
    case "settings":
      return <Settings className={cls} aria-hidden="true" />;
    case "grid":
      return <LayoutGrid className={cls} aria-hidden="true" />;
    case "chart":
      return <BarChart2 className={cls} aria-hidden="true" />;
    case "trending":
      return <TrendingUp className={cls} aria-hidden="true" />;
    case "star":
      return <Star className={cls} aria-hidden="true" />;
    case "box":
      return <Box className={cls} aria-hidden="true" />;
    case "history":
      return <History className={cls} aria-hidden="true" />;
    case "archive":
      return <Archive className={cls} aria-hidden="true" />;
    case "database":
      return <Database className={cls} aria-hidden="true" />;
    case "key":
      return <KeyRound className={cls} aria-hidden="true" />;
    case "todo":
      return <ListTodo className={cls} aria-hidden="true" />;
    case "git-branch":
      return <GitBranch className={cls} aria-hidden="true" />;
    case "support":
      return <LifeBuoy className={cls} aria-hidden="true" />;
  }
}

const TEAM_SUBLINKS: {
  id: TeamDetailTab;
  label: string;
  icon: SidebarNavItem["icon"] | "sparkles";
}[] = [
    { id: "overview", label: "Overview", icon: "sparkles" },
    { id: "programmes", label: "Programmes", icon: "star" },
    { id: "attendance", label: "Attendance", icon: "chart" },
    { id: "members", label: "Members", icon: "users" },
    { id: "todos", label: "Todos", icon: "todo" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];

const PROGRAMME_SUBLINKS: {
  id: ProgrammeDetailTab;
  label: string;
  icon: SidebarNavItem["icon"] | "sparkles";
}[] = [
    { id: "overview", label: "Overview", icon: "sparkles" },
    { id: "teams", label: "Lists", icon: "users" },
    { id: "attendance", label: "Attendance", icon: "chart" },
    { id: "todos", label: "Todos", icon: "todo" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];

function TeamHouseCircleBadge({ color }: { color: TeamBadgeColor }) {
  return (
    <span
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white shadow-2xs"
      style={{ backgroundColor: getTeamColorHex(color) }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 16 16" fill="none" className="h-3 w-3">
        {color === "emerald" ? (
          <path
            d="M3.5 9.5c2.2-2.8 6.8-2.8 9 0M4.5 6.2c2-1.8 5-1.8 7 0"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        ) : color === "sky" ? (
          <path
            d="M8 3.5L12 8l-4 4.5L4 8l4-4.5z"
            fill="currentColor"
            fillOpacity="0.3"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        ) : color === "amber" ? (
          <circle
            cx="8"
            cy="8"
            r="3.2"
            fill="currentColor"
            fillOpacity="0.35"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        ) : (
          <path
            d="M8 3.5v9M3.5 8h9M5 5l6 6M11 5l-6 6"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        )}
      </svg>
    </span>
  );
}

interface AdminSidebarProps {
  activeNavId: string;
  selectedTeamId: string;
  activeTeamTab?: TeamDetailTab;
  selectedProgrammeId?: string;
  activeProgrammeTab?: ProgrammeDetailTab;
  teams: AdminTeamCard[];
  onSelectTeam: (teamId: string) => void;
  onSelectTeamTab?: (teamId: string, tab: TeamDetailTab) => void;
  onSelectProgramme?: (programmeId: string) => void;
  onSelectProgrammeTab?: (
    programmeId: string,
    tab: ProgrammeDetailTab
  ) => void;
  onSelectItem: (item: SidebarNavItem) => void;
  onOpenSchedule: () => void;
  onCloseSidebar: () => void;
}

export function AdminSidebar({
  activeNavId,
  selectedTeamId,
  activeTeamTab,
  selectedProgrammeId = "all",
  activeProgrammeTab,
  teams,
  onSelectTeam,
  onSelectTeamTab,
  onSelectProgramme,
  onSelectProgrammeTab,
  onSelectItem,
  onOpenSchedule,
  onCloseSidebar,
}: AdminSidebarProps) {
  const [query, setQuery] = useState("");
  const { data: settings } = useSettingsQuery();
  const [authEmail, setAuthEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active && data.user?.email) {
          setAuthEmail(data.user.email);
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  const adminEmail = authEmail || settings?.adminEmail || "admin@samajam.org";
  const [teamsExpanded, setTeamsExpanded] = useState(
    () => activeNavId === "teams" || Boolean(activeTeamTab)
  );
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(() =>
    activeTeamTab && selectedTeamId !== "all" ? selectedTeamId : null
  );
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

  const { data: teamsData, isLoading: isTeamsLoading } = useTeamsQuery();
  const { data: liveProgrammes = [], isLoading: isProgrammesLoading } =
    useProgrammesQuery();
  const { data: liveCalendarEvents = [] } = useCalendarQuery();

  const sortedManagedTeams = useMemo(
    () =>
      [...(teamsData?.teams ?? [])].sort(
        (a, b) => a.rotationOrder - b.rotationOrder
      ),
    [teamsData?.teams]
  );

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SIDEBAR_SECTIONS;
    const activeCalEvent =
      activeProgrammeTab && selectedProgrammeId !== "all"
        ? liveCalendarEvents.find((e) => e.id === selectedProgrammeId) ?? null
        : null;
    const activeProgramme =
      activeProgrammeTab && selectedProgrammeId !== "all"
        ? liveProgrammes.find((p) => p.id === selectedProgrammeId) ??
        (activeCalEvent
          ? liveProgrammes.find(
            (p) =>
              p.sequenceNo === activeCalEvent.sequenceNo &&
              p.date === activeCalEvent.date
          ) ?? {
            id: activeCalEvent.id,
            title: activeCalEvent.title,
            sequenceNo: activeCalEvent.sequenceNo,
          }
          : null)
        : null;
    const matchesAnyProgrammeTree = Boolean(
      activeProgramme &&
      (activeProgramme.title.toLowerCase().includes(q) ||
        `#${activeProgramme.sequenceNo}`.includes(q) ||
        PROGRAMME_SUBLINKS.some((sub) =>
          sub.label.toLowerCase().includes(q)
        ))
    );
    const matchesAnyTeamTree =
      "teams".includes(q) ||
      sortedManagedTeams.some(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.shortName.toLowerCase().includes(q)
      ) ||
      TEAM_SUBLINKS.some((sub) => sub.label.toLowerCase().includes(q));

    return SIDEBAR_SECTIONS.map((sec) => {
      const headingMatches = sec.heading.toLowerCase().includes(q);
      return {
        ...sec,
        items: sec.items.filter(
          (item) =>
            headingMatches ||
            item.label.toLowerCase().includes(q) ||
            item.todoId.toLowerCase().includes(q) ||
            (item.id === "teams" && matchesAnyTeamTree) ||
            (item.id === "programmes" && matchesAnyProgrammeTree)
        ),
      };
    }).filter((sec) => sec.items.length > 0);
  }, [query, sortedManagedTeams, liveProgrammes]);

  return (
    <aside
      aria-label="Admin sidebar navigation"
      className="flex h-full w-[264px] flex-col bg-[#F2F3F6] px-2.5 py-2.5 text-slate-800"
    >
      {/* Top Identity Chrome Bar (matching dark icon / email pill + close toggle) */}
      <div className="mb-2.5 flex items-center justify-between gap-1.5 px-1 pt-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#141923] text-white shadow-xs">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M12 3l7.5 4.3v9.4L12 21l-7.5-4.3V7.3L12 3z"
                fill="currentColor"
                fillOpacity="0.2"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M12 12l7.5-4.3M12 12v9M12 12L4.5 7.7"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="text-sm font-light text-slate-400">/</span>
          <div
            title={adminEmail}
            className="flex min-w-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200/80"
          >
            <User
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span className="truncate">{adminEmail}</span>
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

      {/* Inner Navigation Card */}
      <div className="flex min-h-0 flex-1 flex-col rounded-[18px] bg-[#F9FAFB] p-2.5 ring-1 ring-slate-200/70">
        {/* Search Input with `/` shortcut pill */}
        <div className="relative mb-3">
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
            aria-label="Search sidebar menu"
            className="w-full rounded-xl bg-[#ECEEF2] py-1.5 pl-8 pr-8 text-[13px] text-slate-800 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 ring-1 ring-slate-200/80"
          >
            /
          </span>
        </div>

        {/* Scrollable Sections */}
        <nav
          aria-label="Sidebar sections"
          className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5"
        >
          {filteredSections.length === 0 && (
            <p className="rounded-xl bg-white px-3 py-6 text-center text-[12px] text-slate-500 ring-1 ring-slate-200/80">
              No menu items match “{query.trim()}”.
            </p>
          )}

          {filteredSections.map((sec) => (
            <div key={sec.id} className="space-y-1">
              <p className="px-2 pb-0.5 text-[11px] font-medium text-slate-500">
                {sec.heading}
              </p>

              {/* Branch-style Elevated White Dropdown Selector */}
              {sec.hasTeamSelector && (
                <CustomSelect
                  ariaLabel="Filter or highlight team"
                  size="sm"
                  rounded="xl"
                  iconVariant="chevrons"
                  leftIcon={
                    <GitBranch
                      className="h-3.5 w-3.5 text-slate-500"
                      aria-hidden="true"
                    />
                  }
                  value={selectedTeamId}
                  onChange={onSelectTeam}
                  className="mb-1.5"
                  options={[
                    { value: "all", label: "All Teams · Term 2" },
                    ...(sortedManagedTeams.length > 0
                      ? sortedManagedTeams.map((t) => ({
                        value: t.id,
                        label: t.name,
                        dotClass: getTeamDotClass(t.color),
                        dotColor: getTeamColorHex(t.color),
                      }))
                      : teams.map((t) => ({
                        value: t.id,
                        label: t.name,
                        dotClass:
                          t.id === "team-haritha"
                            ? "bg-emerald-500"
                            : t.id === "team-neela"
                              ? "bg-sky-500"
                              : t.id === "team-surya"
                                ? "bg-amber-500"
                                : "bg-rose-500",
                      }))),
                  ]}
                />
              )}

              <ul className="space-y-0.5">
                {sec.items.map((item) => {
                  if (item.id === "programmes") {
                    const q = query.trim().toLowerCase();
                    const isProgrammesGroupActive = item.id === activeNavId;
                    const isProgrammesParentHighlighted =
                      isProgrammesGroupActive && !activeProgrammeTab;
                    const activeCalEvent =
                      activeProgrammeTab && selectedProgrammeId !== "all"
                        ? liveCalendarEvents.find(
                          (e) => e.id === selectedProgrammeId
                        ) ?? null
                        : null;
                    const matchedProg =
                      activeProgrammeTab && selectedProgrammeId !== "all"
                        ? liveProgrammes.find(
                          (p) => p.id === selectedProgrammeId
                        ) ??
                        (activeCalEvent
                          ? liveProgrammes.find(
                            (p) =>
                              p.sequenceNo === activeCalEvent.sequenceNo &&
                              p.date === activeCalEvent.date
                          ) ?? null
                          : null)
                        : null;
                    const activeProg =
                      matchedProg ??
                      (activeCalEvent
                        ? {
                          id: activeCalEvent.id,
                          title: activeCalEvent.title,
                          sequenceNo: activeCalEvent.sequenceNo,
                          type: activeCalEvent.type,
                          teamId: activeCalEvent.teamId,
                        }
                        : null);
                    const activeProgTeam =
                      activeProg?.type === "team" && activeProg.teamId
                        ? sortedManagedTeams.find(
                          (t) => t.id === activeProg.teamId
                        ) ?? null
                        : null;
                    const badgeBg = activeProgTeam
                      ? getTeamColorHex(activeProgTeam.color)
                      : activeProg?.type === "special"
                        ? "#F59E0B"
                        : "#64748B";

                    const programmeNameMatches = Boolean(
                      q &&
                      activeProg &&
                      (activeProg.title.toLowerCase().includes(q) ||
                        `#${activeProg.sequenceNo}`.includes(q))
                    );
                    const visibleProgrammeSubLinks = q
                      ? programmeNameMatches
                        ? PROGRAMME_SUBLINKS
                        : PROGRAMME_SUBLINKS.filter((sub) =>
                          sub.label.toLowerCase().includes(q)
                        )
                      : PROGRAMME_SUBLINKS;

                    return (
                      <li key={item.id}>
                        {/* Parent "Programmes" link */}
                        <Link
                          href="/admin/programmes"
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[13px] transition ${isProgrammesParentHighlighted
                            ? "bg-[#E6E8ED] font-semibold text-slate-950"
                            : isProgrammesGroupActive
                              ? "bg-[#ECEEF2]/80 font-semibold text-slate-900"
                              : "font-medium text-slate-600 hover:bg-slate-200/55 hover:text-slate-900"
                            }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <NavIcon
                              icon={item.icon}
                              active={isProgrammesGroupActive}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                        </Link>

                        {/* Only show the active programme + sub-links when on a detail page */}
                        {activeProgrammeTab &&
                          selectedProgrammeId !== "all" &&
                          isProgrammesLoading &&
                          !activeProg && (
                            <div className="ml-[16px] mt-1.5 flex items-center gap-2 pl-3.5">
                              <span className="h-5 w-5 animate-pulse rounded-full bg-slate-200" />
                              <span className="h-3.5 w-32 animate-pulse rounded bg-slate-200" />
                            </div>
                          )}

                        {activeProg &&
                          activeProgrammeTab &&
                          (!q ||
                            programmeNameMatches ||
                            visibleProgrammeSubLinks.length > 0) && (
                            <ul
                              aria-label={`${activeProg.title} sections`}
                              className="ml-[16px] mt-1 space-y-0.5"
                            >
                              {/* Active programme name row */}
                              <li className="relative pl-3.5">
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute bottom-0 left-0 top-0 w-px bg-slate-200/90"
                                />
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute left-0 top-0 h-[18px] w-3 rounded-bl-[8px] border-b border-l border-slate-200/90"
                                />
                                <Link
                                  href={`/admin/programmes/${selectedProgrammeId}`}
                                  onClick={(e) => {
                                    if (
                                      onSelectProgrammeTab &&
                                      Boolean(activeProgrammeTab)
                                    ) {
                                      e.preventDefault();
                                      onSelectProgrammeTab(
                                        selectedProgrammeId,
                                        "overview"
                                      );
                                    }
                                  }}
                                  className="flex w-full items-center gap-2 rounded-xl bg-slate-200/45 px-2 py-1.5 text-[12.5px] font-semibold text-slate-900 transition"
                                >
                                  <span
                                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white shadow-2xs"
                                    style={{ backgroundColor: badgeBg }}
                                    aria-hidden="true"
                                  >
                                    <Star className="h-3 w-3" />
                                  </span>
                                  <span className="truncate">
                                    {activeProg.title}
                                  </span>
                                </Link>
                              </li>

                              {/* Sub-links */}
                              {visibleProgrammeSubLinks.map((sub, subIdx) => {
                                const isSubActive =
                                  activeProgrammeTab === sub.id;
                                const isLastSub =
                                  subIdx ===
                                  visibleProgrammeSubLinks.length - 1;
                                const subHref =
                                  sub.id === "overview"
                                    ? `/admin/programmes/${selectedProgrammeId}`
                                    : `/admin/programmes/${selectedProgrammeId}/${sub.id}`;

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
                                    <Link
                                      href={subHref}
                                      onClick={(e) => {
                                        if (
                                          onSelectProgrammeTab &&
                                          Boolean(activeProgrammeTab)
                                        ) {
                                          e.preventDefault();
                                          onSelectProgrammeTab(
                                            selectedProgrammeId,
                                            sub.id
                                          );
                                        }
                                      }}
                                      aria-current={
                                        isSubActive ? "page" : undefined
                                      }
                                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[12.5px] transition ${isSubActive
                                        ? "bg-white font-semibold text-slate-950 shadow-2xs ring-1 ring-slate-200/80"
                                        : "font-medium text-slate-500 hover:bg-white/75 hover:text-slate-900"
                                        }`}
                                    >
                                      <span className="flex min-w-0 items-center gap-2">
                                        {sub.icon === "sparkles" ? (
                                          <Sparkles
                                            className={`h-3.5 w-3.5 shrink-0 ${isSubActive
                                              ? "text-slate-900"
                                              : "text-slate-400"
                                              }`}
                                            aria-hidden="true"
                                          />
                                        ) : (
                                          <NavIcon
                                            icon={sub.icon}
                                            active={isSubActive}
                                          />
                                        )}
                                        <span className="truncate">
                                          {sub.label}
                                        </span>
                                      </span>
                                      {isSubActive && (
                                        <ChevronRight
                                          className="h-3.5 w-3.5 shrink-0 text-slate-700"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                      </li>
                    );
                  }

                  if (item.id === "teams") {
                    const q = query.trim().toLowerCase();
                    const isTeamsGroupActive = item.id === activeNavId;
                    const isTeamsParentHighlighted =
                      isTeamsGroupActive && !activeTeamTab;
                    const showTeamTree = teamsExpanded || Boolean(q);
                    const matchesTeamSubLink = TEAM_SUBLINKS.some((sub) =>
                      sub.label.toLowerCase().includes(q)
                    );
                    const matchingTeams = q
                      ? sortedManagedTeams.filter(
                        (t) =>
                          t.name.toLowerCase().includes(q) ||
                          t.shortName.toLowerCase().includes(q) ||
                          matchesTeamSubLink ||
                          "teams".includes(q)
                      )
                      : sortedManagedTeams;

                    return (
                      <li key={item.id}>
                        <Link
                          href="/admin/teams"
                          aria-expanded={showTeamTree}
                          onClick={(e) => {
                            if (showTeamTree && !q) {
                              e.preventDefault();
                              setTeamsExpanded(false);
                            } else {
                              setTeamsExpanded(true);
                            }
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[13px] transition ${isTeamsParentHighlighted
                            ? "bg-[#E6E8ED] font-semibold text-slate-950"
                            : isTeamsGroupActive
                              ? "bg-[#ECEEF2]/80 font-semibold text-slate-900"
                              : "font-medium text-slate-600 hover:bg-slate-200/55 hover:text-slate-900"
                            }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <NavIcon
                              icon={item.icon}
                              active={isTeamsGroupActive}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {showTeamTree ? (
                            <ChevronUp
                              className="h-3.5 w-3.5 shrink-0 text-slate-500"
                              aria-hidden="true"
                            />
                          ) : (
                            <ChevronDown
                              className="h-3.5 w-3.5 shrink-0 text-slate-500"
                              aria-hidden="true"
                            />
                          )}
                        </Link>

                        {showTeamTree && (
                          <ul
                            aria-label="Teams list"
                            className="ml-[16px] mt-1 space-y-1"
                          >
                            {isTeamsLoading && matchingTeams.length === 0 && (
                              <>
                                {Array.from({ length: 4 }).map((_, idx) => (
                                  <li
                                    key={`sb-team-skel-${idx}`}
                                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5"
                                  >
                                    <span className="h-5 w-5 animate-pulse rounded-full bg-slate-200" />
                                    <span className="h-3 w-24 animate-pulse rounded bg-slate-200" />
                                  </li>
                                ))}
                              </>
                            )}
                            {matchingTeams.map((team, teamIdx) => {
                              const isTeamRouteActive =
                                Boolean(activeTeamTab) &&
                                selectedTeamId === team.id;
                              const teamNameMatches =
                                Boolean(q) &&
                                (team.name.toLowerCase().includes(q) ||
                                  team.shortName.toLowerCase().includes(q));
                              const teamSubLinks = q
                                ? teamNameMatches || "teams".includes(q)
                                  ? TEAM_SUBLINKS
                                  : TEAM_SUBLINKS.filter((sub) =>
                                    sub.label.toLowerCase().includes(q)
                                  )
                                : TEAM_SUBLINKS;
                              const isTeamSubOpen = q
                                ? teamSubLinks.length > 0
                                : expandedTeamId === team.id;
                              const isLastTeam =
                                teamIdx === matchingTeams.length - 1;

                              return (
                                <li key={team.id} className="relative pl-3.5">
                                  {!isLastTeam && (
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute bottom-0 left-0 top-0 w-px bg-slate-200/90"
                                    />
                                  )}
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute left-0 top-0 h-[18px] w-3 rounded-bl-[8px] border-b border-l border-slate-200/90"
                                  />

                                  <Link
                                    href={`/admin/teams/${team.id}`}
                                    aria-expanded={isTeamSubOpen}
                                    onClick={(e) => {
                                      setTeamsExpanded(true);
                                      if (isTeamSubOpen && !q) {
                                        e.preventDefault();
                                        setExpandedTeamId(null);
                                        return;
                                      }
                                      setExpandedTeamId(team.id);
                                      if (
                                        onSelectTeamTab &&
                                        team.id === selectedTeamId &&
                                        Boolean(activeTeamTab)
                                      ) {
                                        e.preventDefault();
                                        onSelectTeamTab(team.id, "overview");
                                      }
                                    }}
                                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-[12.5px] transition ${isTeamRouteActive
                                      ? "bg-[#E6E8ED]/85 font-semibold text-slate-950"
                                      : isTeamSubOpen
                                        ? "bg-slate-200/45 font-medium text-slate-900"
                                        : "font-medium text-slate-600 hover:bg-slate-200/55 hover:text-slate-900"
                                      }`}
                                  >
                                    <span className="flex min-w-0 items-center gap-2">
                                      <TeamHouseCircleBadge
                                        color={team.color}
                                      />
                                      <span className="truncate">
                                        {team.name}
                                      </span>
                                    </span>
                                    {isTeamSubOpen ? (
                                      <ChevronUp
                                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <ChevronDown
                                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </Link>

                                  {isTeamSubOpen && (
                                    <ul
                                      aria-label={`${team.name} sections`}
                                      className="ml-2.5 mt-1 space-y-0.5"
                                    >
                                      {teamSubLinks.map((sub, subIdx) => {
                                        const isSubActive =
                                          isTeamRouteActive &&
                                          activeTeamTab === sub.id;
                                        const isLastSub =
                                          subIdx === teamSubLinks.length - 1;
                                        const subHref =
                                          sub.id === "overview"
                                            ? `/admin/teams/${team.id}`
                                            : `/admin/teams/${team.id}/${sub.id}`;

                                        return (
                                          <li
                                            key={sub.id}
                                            className="relative pl-4"
                                          >
                                            {!isLastSub && (
                                              <span
                                                aria-hidden="true"
                                                className="pointer-events-none absolute bottom-0 left-0 top-0 w-px bg-slate-200/90"
                                              />
                                            )}
                                            <span
                                              aria-hidden="true"
                                              className="pointer-events-none absolute left-0 top-0 h-[17px] w-3 rounded-bl-[7px] border-b border-l border-slate-200/90"
                                            />
                                            <Link
                                              href={subHref}
                                              onClick={(e) => {
                                                if (
                                                  onSelectTeamTab &&
                                                  team.id === selectedTeamId &&
                                                  Boolean(activeTeamTab)
                                                ) {
                                                  e.preventDefault();
                                                  onSelectTeamTab(
                                                    team.id,
                                                    sub.id
                                                  );
                                                }
                                              }}
                                              aria-current={
                                                isSubActive ? "page" : undefined
                                              }
                                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[12.5px] transition ${isSubActive
                                                ? "bg-white font-semibold text-slate-950 shadow-2xs ring-1 ring-slate-200/80"
                                                : "font-medium text-slate-500 hover:bg-white/75 hover:text-slate-900"
                                                }`}
                                            >
                                              <span className="flex min-w-0 items-center gap-2">
                                                {sub.icon === "sparkles" ? (
                                                  <Sparkles
                                                    className={`h-3.5 w-3.5 shrink-0 ${isSubActive
                                                      ? "text-slate-900"
                                                      : "text-slate-400"
                                                      }`}
                                                    aria-hidden="true"
                                                  />
                                                ) : (
                                                  <NavIcon
                                                    icon={sub.icon}
                                                    active={isSubActive}
                                                  />
                                                )}
                                                <span className="truncate">
                                                  {sub.label}
                                                </span>
                                              </span>
                                              {isSubActive && (
                                                <ChevronRight
                                                  className="h-3.5 w-3.5 shrink-0 text-slate-700"
                                                  aria-hidden="true"
                                                />
                                              )}
                                            </Link>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  }

                  const isActive = item.id === activeNavId;
                  const sharedClasses = `flex w-full items-center gap-2.5 rounded-xl   px-2.5 py-2 text-[13px] transition ${isActive
                    ? "bg-[#E6E8ED] font-semibold text-slate-950"
                    : "font-medium text-slate-600 hover:bg-slate-200/55 hover:text-slate-900"
                    }`;

                  if (item.href) {
                    return (
                      <li key={item.id}>
                        <Link href={item.href} className={sharedClasses}>
                          <NavIcon icon={item.icon} active={isActive} />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className={`${sharedClasses} text-left`}
                      >
                        <NavIcon icon={item.icon} active={isActive} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Highlight Action Card (Clone of "Scale your infrastructure") */}
        <div className="mt-3 pt-2 border-t border-slate-200/70">
          <button
            type="button"
            onClick={onOpenSchedule}
            className="flex w-full items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 text-left text-[13px] font-medium text-slate-800 shadow-2xs ring-1 ring-slate-200/80 transition hover:bg-slate-50"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            </span>
            <span className="truncate">Schedule Tuesday</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
