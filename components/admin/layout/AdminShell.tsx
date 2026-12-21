"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  ListTodo,
  PanelLeft,
  PanelLeftClose,
} from "lucide-react";
import {
  AdminSidebar,
  type SidebarNavItem,
} from "@/components/admin/layout/AdminSidebar";
import { Avatar } from "@/components/admin/shared/Avatar";
import {
  ADMIN_NOTIFICATIONS,
  INITIAL_TEAMS,
  type AdminTeamCard,
} from "@/lib/admin-mock-data";
import {
  INITIAL_PROGRAMME_DETAILS,
  type ProgrammeDetailTab,
} from "@/lib/programmes-posters-data";
import { ADMIN_AVATAR_URL, type TeamDetailTab } from "@/lib/teams-mock-data";
import { useNavLayout } from "@/lib/nav-layout";

const TOP_NAV_ITEMS: {
  id: string;
  label: string;
  href?: string;
  todoId: string;
}[] = [
    { id: "overview", label: "Overview", href: "/admin", todoId: "ADM-01" },
    {
      id: "students",
      label: "Students",
      href: "/admin/students",
      todoId: "ADM-02",
    },
    {
      id: "teams",
      label: "Teams",
      href: "/admin/teams",
      todoId: "ADM-04",
    },
    {
      id: "calendar",
      label: "Calendar",
      href: "/admin/calendar",
      todoId: "CAL-01",
    },
    {
      id: "programmes",
      label: "Programmes",
      href: "/admin/programmes",
      todoId: "PRG-01",
    },
    {
      id: "attendance",
      label: "Attendance",
      href: "/admin/attendance",
      todoId: "ADM-07",
    },
    {
      id: "analytics",
      label: "Analytics",
      href: "/admin/analytics",
      todoId: "ANL-01",
    },
    {
      id: "todos",
      label: "Todos",
      href: "/admin/todos",
      todoId: "ADM-08",
    },
    {
      id: "posters",
      label: "Posters",
      href: "/admin/posters",
      todoId: "PST-02",
    },
  ];

interface AdminShellProps {
  activeNavId: string;
  teams?: AdminTeamCard[];
  selectedTeamId?: string;
  activeTeamTab?: TeamDetailTab;
  selectedProgrammeId?: string;
  activeProgrammeTab?: ProgrammeDetailTab;
  onSelectTeam?: (teamId: string) => void;
  onSelectTeamTab?: (teamId: string, tab: TeamDetailTab) => void;
  onSelectProgramme?: (programmeId: string) => void;
  onSelectProgrammeTab?: (
    programmeId: string,
    tab: ProgrammeDetailTab
  ) => void;
  onOpenSchedule?: () => void;
  toastMessage?: string | null;
  onShowToast?: (msg: string) => void;
  children: React.ReactNode;
}

export function AdminShell({
  activeNavId,
  teams = INITIAL_TEAMS,
  selectedTeamId: controlledTeamId,
  activeTeamTab,
  selectedProgrammeId: controlledProgrammeId,
  activeProgrammeTab,
  onSelectTeam,
  onSelectTeamTab,
  onSelectProgramme,
  onSelectProgrammeTab,
  onOpenSchedule,
  toastMessage,
  onShowToast,
  children,
}: AdminShellProps) {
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [internalTeamId, setInternalTeamId] = useState("all");
  const [internalProgrammeId, setInternalProgrammeId] = useState(
    () => INITIAL_PROGRAMME_DETAILS[0]?.id ?? "cal-25"
  );
  const [internalToast, setInternalToast] = useState<string | null>(null);

  const selectedTeamId = controlledTeamId ?? internalTeamId;
  const selectedProgrammeId =
    controlledProgrammeId ?? internalProgrammeId;
  const activeToast = toastMessage ?? internalToast;

  const triggerToast = (msg: string) => {
    if (onShowToast) {
      onShowToast(msg);
      return;
    }
    setInternalToast(msg);
    setTimeout(() => {
      setInternalToast((prev) => (prev === msg ? null : prev));
    }, 2800);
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

  const handleSelectTeam = (teamId: string) => {
    if (onSelectTeam) {
      onSelectTeam(teamId);
      return;
    }
    setInternalTeamId(teamId);
    if (teamId === "all") {
      triggerToast("Showing all teams for Term 2");
    } else {
      const t = teams.find((item) => item.id === teamId);
      if (t) triggerToast(`Filtered to ${t.name}`);
    }
  };

  const handleSelectItem = (item: SidebarNavItem) => {
    setMobileSidebarOpen(false);
    if (item.id === activeNavId) return;
    triggerToast(
      `${item.label} (${item.todoId}) is queued next on the build checklist`
    );
  };

  const handleSchedule = () => {
    setMobileSidebarOpen(false);
    if (onOpenSchedule) {
      onOpenSchedule();
    } else {
      triggerToast("Open Overview (/admin) to schedule a Tuesday programme");
    }
  };

  const handleSelectTeamTab = onSelectTeamTab
    ? (teamId: string, tab: TeamDetailTab) => {
      setMobileSidebarOpen(false);
      onSelectTeamTab(teamId, tab);
    }
    : undefined;

  const handleSelectProgramme = (programmeId: string) => {
    setInternalProgrammeId(programmeId);
    onSelectProgramme?.(programmeId);
  };

  const handleSelectProgrammeTab = onSelectProgrammeTab
    ? (programmeId: string, tab: ProgrammeDetailTab) => {
      setMobileSidebarOpen(false);
      setInternalProgrammeId(programmeId);
      onSelectProgrammeTab(programmeId, tab);
    }
    : undefined;

  return (
    <div
      data-sidebar-open={desktopSidebarOpen ? "true" : "false"}
      className={`group/shell min-h-screen w-full py-2 text-slate-900 lg:h-screen lg:overflow-hidden ${desktopSidebarOpen ? "bg-[#F2F3F6]" : "samajam-admin-bg"
        }`}
    >
      <div className="flex min-h-screen w-full lg:h-full">
        {/* Desktop Full-Height Flush Sidebar */}
        {desktopSidebarOpen && (
          <div className="hidden h-full shrink-0 lg:block">
            <AdminSidebar
              activeNavId={activeNavId}
              selectedTeamId={selectedTeamId}
              activeTeamTab={activeTeamTab}
              selectedProgrammeId={selectedProgrammeId}
              activeProgrammeTab={activeProgrammeTab}
              teams={teams}
              onSelectTeam={handleSelectTeam}
              onSelectTeamTab={handleSelectTeamTab}
              onSelectProgramme={handleSelectProgramme}
              onSelectProgrammeTab={handleSelectProgrammeTab}
              onSelectItem={handleSelectItem}
              onOpenSchedule={handleSchedule}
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
              <AdminSidebar
                activeNavId={activeNavId}
                selectedTeamId={selectedTeamId}
                activeTeamTab={activeTeamTab}
                selectedProgrammeId={selectedProgrammeId}
                activeProgrammeTab={activeProgrammeTab}
                teams={teams}
                onSelectTeam={handleSelectTeam}
                onSelectTeamTab={handleSelectTeamTab}
                onSelectProgramme={handleSelectProgramme}
                onSelectProgrammeTab={handleSelectProgrammeTab}
                onSelectItem={handleSelectItem}
                onOpenSchedule={handleSchedule}
                onCloseSidebar={() => setMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Right Independent Scroll Viewport */}
        <div
          className={`min-w-0 flex-1 bg-[#F2F9FF] lg:h-full lg:overflow-y-auto lg:overscroll-contain ${desktopSidebarOpen ? "lg:rounded-l-[28px]" : ""
            }`}
        >
          <div className="samajam-admin-bg min-h-full px-4 pb-12 pt-5 sm:px-6 lg:px-8">
            {/* Top Navigation Bar */}
            <header className="relative z-20 flex flex-wrap items-center justify-between gap-4">
              {/* Left: Mobile Sidebar Toggle + Brand Logo (Navbar mode) */}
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
                    href="/admin"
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
                      Samajam
                    </span>
                  </Link>
                )}
              </div>

              {/* Center Pill Nav (shown only in Navbar mode) */}
              {!desktopSidebarOpen && (
                <nav
                  aria-label="Admin navigation"
                  className="order-3 flex w-full items-center justify-start gap-1 overflow-x-auto pb-1 sm:order-2 sm:w-auto sm:justify-center sm:pb-0"
                >
                  {TOP_NAV_ITEMS.map((item) => {
                    const isActive = item.id === activeNavId;
                    if (item.href) {
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${isActive
                            ? "bg-white/20 px-5 text-white backdrop-blur-md ring-1 ring-white/15"
                            : "text-white/75 hover:bg-white/10 hover:text-white"
                            }`}
                        >
                          {item.label}
                        </Link>
                      );
                    }
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          triggerToast(
                            `${item.label} (${item.todoId}) is queued next on the build checklist`
                          )
                        }
                        className="shrink-0 rounded-full px-4 py-2 text-sm font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              )}

              {/* Right Utilities */}
              <div className="order-2 flex items-center gap-2.5 sm:order-3">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/25"
                >
                  <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Todo Tracker</span>
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-expanded={notifOpen}
                    aria-label="Notifications"
                    className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md ring-1 ring-white/20 transition hover:bg-white/25"
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-amber-300" />
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200/90 bg-white p-3.5 text-slate-900 shadow-2xl">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-semibold text-slate-800">
                          Samajam Updates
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
                        {ADMIN_NOTIFICATIONS.map((n) => (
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
                  name="Main Admin"
                  src={ADMIN_AVATAR_URL}
                  size="lg"
                  fallbackGradient="from-slate-600 to-sky-700"
                  className="ring-2 ring-white/50 shadow-sm"
                />
              </div>
            </header>

            {children}
          </div>
        </div>
      </div>

      {/* Accessible Toast */}
      {activeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-full bg-[#11151C] px-4 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          {activeToast}
        </div>
      )}
    </div>
  );
}
