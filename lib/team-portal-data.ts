import type { TeamBadgeColor } from "@/lib/teams-mock-data";

export {
  TEAM_PROGRAMME_TABS,
  type TeamProgrammeTab,
} from "@/lib/programmes-posters-data";
import type { TeamProgrammeTab } from "@/lib/programmes-posters-data";

export const TEAM_PROGRAMME_NAV: {
  id: TeamProgrammeTab;
  label: string;
  shortLabel: string;
  description: string;
  icon: "overview" | "attendance" | "leads" | "todos" | "settings";
}[] = [
  {
    id: "overview",
    label: "Overview",
    shortLabel: "Overview",
    description:
      "Programme theme, stage roles and the next Tuesday run-sheet.",
    icon: "overview",
  },
  {
    id: "attendance",
    label: "Attendance",
    shortLabel: "Attendance",
    description:
      "Mark and review attendance for this programme's Tuesday session.",
    icon: "attendance",
  },
  {
    id: "leads",
    label: "Lists",
    shortLabel: "Lists",
    description:
      "Programme roles and assigned students list for this Tuesday session.",
    icon: "leads",
  },
  {
    id: "todos",
    label: "Todos",
    shortLabel: "Todos",
    description: "Programme checklist tasks shared with your co-leaders.",
    icon: "todos",
  },
  {
    id: "settings",
    label: "Settings",
    shortLabel: "Settings",
    description: "Programme preferences, reminders and poster notes.",
    icon: "settings",
  },
];

export type TeamPortalSection =
  | "overview"
  | "students"
  | "attendance"
  | "calendar"
  | "todos"
  | "settings";

export const TEAM_PORTAL_SECTIONS: readonly TeamPortalSection[] = [
  "overview",
  "students",
  "attendance",
  "calendar",
  "todos",
  "settings",
] as const;

export const DEFAULT_TEAM_PORTAL_TEAM_ID = "team-haritha";

export const TEAM_PORTAL_NAV: {
  id: TeamPortalSection;
  label: string;
  shortLabel: string;
  description: string;
  icon:
    | "overview"
    | "students"
    | "attendance"
    | "calendar"
    | "todos"
    | "settings";
}[] = [
  {
    id: "overview",
    label: "Overview",
    shortLabel: "Overview",
    description: "Team pulse, next programme and attendance momentum.",
    icon: "overview",
  },
  {
    id: "students",
    label: "Students",
    shortLabel: "Students",
    description: "Your team roster, class filters and participation records.",
    icon: "students",
  },
  {
    id: "attendance",
    label: "Attendance",
    shortLabel: "Attendance",
    description: "Mark Tuesday attendance and review team history.",
    icon: "attendance",
  },
  {
    id: "calendar",
    label: "Calendar",
    shortLabel: "Calendar",
    description: "Tuesday cycle, your rotation slot and programme plans.",
    icon: "calendar",
  },
  {
    id: "todos",
    label: "Todos",
    shortLabel: "Todos",
    description: "Coordinator checklist, prep tasks and stage logistics.",
    icon: "todos",
  },
  {
    id: "settings",
    label: "Settings",
    shortLabel: "Settings",
    description: "Team identity, attendance targets and leader access.",
    icon: "settings",
  },
];

export interface TeamPortalStyle {
  label: string;
  dotClass: string;
  barClass: string;
  ringHex: string;
  bannerGradient: string;
  softPillClass: string;
  avatarGradient: string;
  subtleBgClass: string;
  textClass: string;
  borderClass: string;
  chipClass: string;
}

export const TEAM_PORTAL_STYLE_MAP: Record<TeamBadgeColor, TeamPortalStyle> = {
  emerald: {
    label: "Haritha Emerald",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
    ringHex: "#10B981",
    bannerGradient: "from-[#064E3B] via-[#059669] to-[#6EE7B7]",
    softPillClass:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
    avatarGradient: "from-emerald-500 to-teal-600",
    subtleBgClass: "bg-emerald-50/70",
    textClass: "text-emerald-700",
    borderClass: "border-emerald-200/80",
    chipClass: "bg-emerald-100 text-emerald-800",
  },
  sky: {
    label: "Neela Sky",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-500",
    ringHex: "#0EA5E9",
    bannerGradient: "from-[#1E3A8A] via-[#0284C7] to-[#7DD3FC]",
    softPillClass:
      "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80",
    avatarGradient: "from-sky-500 to-blue-600",
    subtleBgClass: "bg-sky-50/70",
    textClass: "text-[#234B84]",
    borderClass: "border-sky-200/80",
    chipClass: "bg-sky-100 text-[#234B84]",
  },
  amber: {
    label: "Surya Amber",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
    ringHex: "#F59E0B",
    bannerGradient: "from-[#78350F] via-[#D97706] to-[#FDE68A]",
    softPillClass:
      "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
    avatarGradient: "from-amber-500 to-orange-500",
    subtleBgClass: "bg-amber-50/70",
    textClass: "text-amber-700",
    borderClass: "border-amber-200/80",
    chipClass: "bg-amber-100 text-amber-800",
  },
  rose: {
    label: "Aruna Rose",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-500",
    ringHex: "#F43F5E",
    bannerGradient: "from-[#881337] via-[#E11D48] to-[#FDA4AF]",
    softPillClass:
      "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80",
    avatarGradient: "from-rose-500 to-pink-600",
    subtleBgClass: "bg-rose-50/70",
    textClass: "text-rose-700",
    borderClass: "border-rose-200/80",
    chipClass: "bg-rose-100 text-rose-800",
  },
};

export function getTeamPortalStyle(color: TeamBadgeColor): TeamPortalStyle {
  return TEAM_PORTAL_STYLE_MAP[color] ?? TEAM_PORTAL_STYLE_MAP.sky;
}

export interface TeamPortalSettings {
  motto: string;
  targetAttendancePct: number;
  meetingTime: string;
  venue: string;
  notifyAbsentees: boolean;
  weeklyDigest: boolean;
  reminder24h: boolean;
  allowCoLeadersEdit: boolean;
}

export const DEFAULT_TEAM_PORTAL_SETTINGS: TeamPortalSettings = {
  motto: "",
  targetAttendancePct: 85,
  meetingTime: "3:30 PM – 4:30 PM",
  venue: "Samajam Hall",
  notifyAbsentees: true,
  weeklyDigest: true,
  reminder24h: true,
  allowCoLeadersEdit: false,
};

export interface TeamProgrammeSettings {
  notes: string;
  attendanceReminder: boolean;
  posterReadyNotify: boolean;
  rosterSelfServe: boolean;
}

export const DEFAULT_TEAM_PROGRAMME_SETTINGS: TeamProgrammeSettings = {
  notes: "",
  attendanceReminder: true,
  posterReadyNotify: true,
  rosterSelfServe: false,
};
