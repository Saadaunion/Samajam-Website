import { ADMIN_AVATAR_URL, CALENDAR_TEAMS_COLORS } from "./settings-helpers";

export interface TuesdayHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
}

export interface ActiveSessionDevice {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current?: boolean;
}

export interface SamajamSettingsState {
  associationName: string;
  adminEmail: string;
  academicYear: string;
  meetingTime: string;
  avatarUrl: string;
  generalWeeksPerCycle: number;
  scheduleStartDate: string;
  teamRotationIds: string[];
  requireShiftPreview: boolean;
  carryLinkedDataOnShift: boolean;
  unicodePosterSupport: boolean;
  requireLeaderEmail: boolean;
  studentReadOnlyProfile: boolean;
  holidays: TuesdayHoliday[];
  rolePresets: string[];
  topicPresets: string[];
}

export const DEFAULT_SETTINGS_AVATAR = ADMIN_AVATAR_URL;
export const TEAM_COLOR_MAP = CALENDAR_TEAMS_COLORS;

export const INITIAL_SETTINGS_STATE: SamajamSettingsState = {
  associationName: "Kuttikal Samajam",
  adminEmail: "admin@samajam.org",
  academicYear: "2026–2027",
  meetingTime: "Tuesday · 4:00 PM",
  avatarUrl: DEFAULT_SETTINGS_AVATAR,
  generalWeeksPerCycle: 2,
  scheduleStartDate: "2026-12-08",
  teamRotationIds: ["team-haritha", "team-neela", "team-surya", "team-aruna"],
  requireShiftPreview: true,
  carryLinkedDataOnShift: true,
  unicodePosterSupport: true,
  requireLeaderEmail: true,
  studentReadOnlyProfile: true,
  holidays: [
    { id: "hol-1", date: "2026-12-22", name: "Christmas Vacation" },
    { id: "hol-2", date: "2027-01-26", name: "Republic Day" },
    { id: "hol-3", date: "2027-03-09", name: "Annual Exam Week" },
  ],
  rolePresets: [
    "Inaugurator",
    "Chair",
    "Anchor",
    "Setup",
    "Speaker",
    "Vote of Thanks",
  ],
  topicPresets: [
    "പ്രകൃതിയും മനുഷ്യനും (Nature & Us)",
    "നമ്മുടെ ഭാഷ നമ്മുടെ അഭിമാനം",
    "Reading Habit & Storytelling",
    "Science & Curiosity in Daily Life",
    "Digital Discipline & Kindness",
  ],
};

export const INITIAL_ACTIVE_SESSIONS: ActiveSessionDevice[] = [
  {
    id: "dev-1",
    device: "MacBook Pro · Main Admin",
    location: "Kozhikode, Kerala · Active now",
    lastActive: "Current session",
    current: true,
  },
  {
    id: "dev-2",
    device: "iPhone 15 · Leader Portal",
    location: "Team Haritha · 18 mins ago",
    lastActive: "18m ago",
  },
];
