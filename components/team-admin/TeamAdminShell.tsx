"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BarChart2,
  Bell,
  CalendarDays,
  CheckSquare,
  GitBranch,
  History,
  Home,
  LayoutGrid,
  ListTodo,
  PanelLeft,
  PanelLeftClose,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { useTeamAdmin } from "@/components/team-admin/TeamAdminProvider";
import {
  INITIAL_MANAGED_TEAMS,
  getTeamColorHex,
  getTeamDotClass,
} from "@/lib/teams-mock-data";

export type TeamAdminNavId =
  | "overview"
  | "students"
  | "attendance"
  | "calendar"
  | "todos"
  | "settings";

const TEAM_NAV_ITEMS: {
  id: TeamAdminNavId;
  label: string;
  href: string;
  icon: "home" | "users" | "chart" | "calendar" | "tasks" | "settings";
}[] = [
  { id: "overview", label: "Overview", href: "/team-admin", icon: "home" },
  {
    id: "students",
    label: "Students",
    href: "/team-admin/students",
    icon: "users",
  },
  {
    id: "attendance",
    label: "Attendance",
    href: "/team-admin/attendance",
    icon: "chart",
  },
  {
    id: "calendar",
    label: "Calendar",
    href: "/team-admin/calendar",
    icon: "calendar",
  },
  {
    id: "todos",
    label: "Todos",
    href: "/team-admin/todos",
    icon: "tasks",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/team-admin/settings",
    icon: "settings",
  },
];

const PORTAL_TOOL_LINKS: {
  id: string;
  label: string;
  href: string;
  icon: "poster" | "admin" | "todo";
}[] = [
  {
    id: "posters",
    label: "Poster Generator",
    href: "/admin/posters",
    icon: "poster",
  },
  {
    id: "main-admin",
    label: "Main Admin Panel",
    href: "/admin",
    icon: "admin",
  },
  {
    id: "progress",
    label: "Todo Tracker",
    href: "/",
    icon: "todo",
  },
];

function TeamNavIcon({
  icon,
  active,
}: {
  icon: (typeof TEAM_NAV_ITEMS)[number]["icon"];
  active: boolean;
}) {
  const cls = `h-4 w-4 shrink-0 ${active ? "text-slate-900" : "text-slate-500"}`;
  switch (icon) {
    case "home":
      return <Home className={cls} aria-hidden="true" />;
    case "users":
      return <Users className={cls} aria-hidden="true" />;
    case "chart":
      return <BarChart2 className={cls} aria-hidden="true" />;
    case "calendar":
      return <CalendarDays className={cls} aria-hidden="true" />;
    case "tasks":
      return <CheckSquare className={cls} aria-hidden="true" />;
    case "settings":
      return <Settings className={cls} aria-hidden="true" />;
  }
}

function ToolLinkIcon({
  icon,
}: {
  icon: (typeof PORTAL_TOOL_LINKS)[number]["icon"];
}) {
  const cls = "h-4 w-4 shrink-0 text-slate-500";
  switch (icon) {
    case "poster":
      return <History className={cls} aria-hidden="true" />;
    case "admin":
      return <LayoutGrid className={cls} aria-hidden="true" />;
    case "todo":
      return <ListTodo className={cls} aria-hidden="true" />;
  }
}

function TeamSidebarInner({
  activeNavId,
  onCloseSidebar,
  onNavigate,
}: {
  activeNavId: TeamAdminNavId;
  onCloseSidebar: () => void;
  onNavigate?: () => void;
}) {
  const { activeLeader, activeTeam, switchLeaderOrTeam } = useTeamAdmin();
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  const filteredNavItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TEAM_NAV_ITEMS;
    return TEAM_NAV_ITEMS.filter((item) =>
      item.label.toLowerCase().includes(q)
    );
  }, [query]);

  const teamOptions = useMemo(
    () =>
      INITIAL_MANAGED_TEAMS.map((t) => ({
        value: t.id,
        label: t.name,
        dotClass: getTeamDotClass(t.color),
        dotColor: getTeamColorHex(t.color),
        hint: `Slot #${t.rotationOrder}`,
      })),
    []
  );

  return (
    <aside
      aria-label="Team Admin sidebar navigation"
      className="flex h-full w-[264px] flex-col bg-[#F2F3F6] px-2.5 py-2.5 text-slate-800"
    >
      {/* Top Identity Chrome Bar */}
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
          <div className="flex min-w-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs ring-1 ring-slate-200/80">
            <User
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span className="truncate">{activeLeader.email}</span>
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
        {/* Search Input */}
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
            aria-label="Search team admin menu"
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
          aria-label="Team Admin sections"
          className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5"
        >
          {/* Active Team Scope Selector */}
          <div className="space-y-1.5">
            <p className="px-2 text-[11px] font-medium text-slate-500">
              Active House Unit
            </p>
            <CustomSelect
              ariaLabel="Switch active house team"
              size="sm"
              rounded="xl"
              iconVariant="chevrons"
              leftIcon={
                <GitBranch
                  className="h-3.5 w-3.5 text-slate-500"
                  aria-hidden="true"
                />
              }
              value={activeTeam.id}
              onChange={switchLeaderOrTeam}
              options={teamOptions}
            />
          </div>

          {/* My Team Modules */}
          <div className="space-y-1">
            <p className="px-2 pb-0.5 text-[11px] font-medium text-slate-500">
              {activeTeam.name}
            </p>
            <ul className="space-y-0.5">
              {filteredNavItems.map((item) => {
                const isActive = item.id === activeNavId;
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] transition ${
                        isActive
                          ? "bg-[#E6E8ED] font-semibold text-slate-950"
                          : "font-medium text-slate-600 hover:bg-slate-200/55 hover:text-slate-900"
                      }`}
                    >
                      <TeamNavIcon icon={item.icon} active={isActive} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Tools & Cross-Portal */}
          <div className="space-y-1">
            <p className="px-2 pb-0.5 text-[11px] font-medium text-slate-500">
              Tools &amp; Portals
            </p>
            <ul className="space-y-0.5">
              {PORTAL_TOOL_LINKS.map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={tool.href}
                    onClick={onNavigate}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-200/55 hover:text-slate-900"
                  >
                    <ToolLinkIcon icon={tool.icon} />
                    <span className="truncate">{tool.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        {/* Bottom Highlight Action Card */}
        <div className="mt-3 border-t border-slate-200/70 pt-2">
          <Link
            href="/team-admin/attendance"
            onClick={onNavigate}
            className="flex w-full items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 text-left text-[13px] font-medium text-slate-800 shadow-2xs ring-1 ring-slate-200/80 transition hover:bg-slate-50"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="truncate">Mark Tuesday Roll Call</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}

export function TeamAdminShell({
  activeNavId,
  children,
}: {
  activeNavId: TeamAdminNavId;
  children: React.ReactNode;
}) {
  const { activeLeader, activeTeam, houseTheme, toast } = useTeamAdmin();
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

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

  const teamNotifications = useMemo(
    () => [
      {
        id: "tn-1",
        title: `${activeTeam.name} Tuesday roll call #25 ready`,
        time: "Today · 3:30 PM",
      },
      {
        id: "tn-2",
        title: "Assign bilingual speech topics for upcoming slot",
        time: "2 hours ago",
      },
      {
        id: "tn-3",
        title: "Poster Generator pre-fills your team role list",
        time: "Yesterday",
      },
    ],
    [activeTeam.name]
  );

  return (
    <div
      className={`min-h-screen w-full py-2 text-slate-900 lg:h-screen lg:overflow-hidden ${
        desktopSidebarOpen ? "bg-[#F2F3F6]" : "samajam-admin-bg"
      }`}
    >
      <div className="flex min-h-screen w-full lg:h-full">
        {/* Desktop Full-Height Flush Sidebar */}
        {desktopSidebarOpen && (
          <div className="hidden h-full shrink-0 lg:block">
            <TeamSidebarInner
              activeNavId={activeNavId}
              onCloseSidebar={() => setDesktopSidebarOpen(false)}
            />
          </div>
        )}

        {/* Mobile Slide-Over Sidebar Drawer */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Close sidebar overlay"
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
            />
            <div className="relative z-10 h-full shadow-2xl">
              <TeamSidebarInner
                activeNavId={activeNavId}
                onCloseSidebar={() => setMobileSidebarOpen(false)}
                onNavigate={() => setMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Right Independent Scroll Viewport */}
        <div
          className={`min-w-0 flex-1 bg-[#F2F9FF] lg:h-full lg:overflow-y-auto lg:overscroll-contain ${
            desktopSidebarOpen ? "lg:rounded-l-[28px]" : ""
          }`}
        >
          <div className="samajam-admin-bg min-h-full px-4 pb-12 pt-5 sm:px-6 lg:px-8">
            {/* Top Navigation Bar */}
            <header className="relative z-20 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setDesktopSidebarOpen((prev) => !prev)}
                  aria-expanded={desktopSidebarOpen}
                  aria-label={
                    desktopSidebarOpen ? "Hide sidebar" : "Show sidebar"
                  }
                  title="Toggle sidebar (⌘B)"
                  className="hidden h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-md ring-1 ring-white/25 transition hover:bg-white/25 lg:flex"
                >
                  {desktopSidebarOpen ? (
                    <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <PanelLeft className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-expanded={mobileSidebarOpen}
                  aria-label="Open sidebar menu"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-md ring-1 ring-white/25 transition hover:bg-white/25 lg:hidden"
                >
                  <PanelLeft className="h-4 w-4" aria-hidden="true" />
                </button>

                <Link
                  href="/team-admin"
                  className="flex items-center gap-2.5 text-white focus:outline-none"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md ring-1 ring-white/25">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-5 w-5 text-white"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z"
                        fill="currentColor"
                        fillOpacity="0.22"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M12 12l8-4.5M12 12v9.5M12 12L4 7.5"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <span className="text-lg font-semibold tracking-tight text-white">
                    {activeTeam.shortName} Admin
                  </span>
                </Link>

                <span className="hidden items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-md ring-1 ring-white/20 sm:inline-flex">
                  <span
                    className={`h-2 w-2 rounded-full ${houseTheme.dotClass}`}
                    style={{ backgroundColor: getTeamColorHex(activeTeam.color) }}
                  />
                  Slot #{activeTeam.rotationOrder}
                </span>
              </div>

              {/* Center Frosted Pill Nav */}
              <nav
                aria-label="Team Admin navigation"
                className="order-3 flex w-full items-center justify-start gap-1 overflow-x-auto pb-1 sm:order-2 sm:w-auto sm:justify-center sm:pb-0"
              >
                {TEAM_NAV_ITEMS.map((item) => {
                  const isActive = item.id === activeNavId;
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                        isActive
                          ? "bg-white/20 px-5 text-white backdrop-blur-md ring-1 ring-white/15"
                          : "text-white/75 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              {/* Right Utilities */}
              <div className="order-2 flex items-center gap-2.5 sm:order-3">
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/25"
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Main Admin</span>
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-expanded={notifOpen}
                    aria-label="Team notifications"
                    className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/25"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-amber-300" />
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200/90 bg-white p-3.5 text-slate-900 shadow-2xl">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-semibold text-slate-800">
                          {activeTeam.name} Updates
                        </span>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] font-medium text-slate-400 hover:text-slate-700"
                        >
                          Close
                        </button>
                      </div>
                      <ul className="mt-2 divide-y divide-slate-100">
                        {teamNotifications.map((n) => (
                          <li key={n.id} className="py-2 text-xs">
                            <p className="font-medium text-slate-800">
                              {n.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {n.time}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <Avatar
                  name={activeLeader.name}
                  src={activeLeader.avatarUrl}
                  size="lg"
                  fallbackGradient={activeLeader.avatarGradient}
                  className="ring-2 ring-white/50 shadow-sm"
                />
              </div>
            </header>

            {children}
          </div>
        </div>
      </div>

      {/* Accessible Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-full bg-[#11151C] px-4 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
