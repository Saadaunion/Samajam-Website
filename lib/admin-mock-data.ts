export interface AdminTeamCard {
  id: string;
  name: string;
  subtitle: string;
  present: number;
  total: number;
  rotationOrder: number;
  statusTone: "good" | "warn";
  statusNote: string;
  icon: "leaf" | "droplets" | "sun" | "sparkles";
}

export interface AttendanceBarPoint {
  id: string;
  month: string;
  dateLabel: string;
  programme: string;
  present: number;
  total: number;
  pct: number;
}

export interface UpcomingProgrammeItem {
  id: string;
  title: string;
  dateLabel: string;
  badge: "Planned" | "Team Rotation" | "Special";
  rightPrimary: string;
  type: "general" | "team" | "special";
}

export interface RecentActivityRecord {
  id: string;
  actor: string;
  action: string;
  detail: string;
  timeAgo: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  time: string;
  unread: boolean;
}

export const INITIAL_TEAMS: AdminTeamCard[] = [
  {
    id: "team-haritha",
    name: "Team Haritha",
    subtitle: "Rotation #1",
    present: 32,
    total: 35,
    rotationOrder: 1,
    statusTone: "good",
    statusNote: "91% attendance",
    icon: "leaf",
  },
  {
    id: "team-neela",
    name: "Team Neela",
    subtitle: "Rotation #2",
    present: 29,
    total: 34,
    rotationOrder: 2,
    statusTone: "good",
    statusNote: "85% attendance",
    icon: "droplets",
  },
  {
    id: "team-surya",
    name: "Team Surya",
    subtitle: "Rotation #3",
    present: 24,
    total: 35,
    rotationOrder: 3,
    statusTone: "warn",
    statusNote: "69% attendance",
    icon: "sun",
  },
  {
    id: "team-aruna",
    name: "Team Aruna",
    subtitle: "Rotation #4",
    present: 31,
    total: 36,
    rotationOrder: 4,
    statusTone: "good",
    statusNote: "86% attendance",
    icon: "sparkles",
  },
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const SAMPLE_BAR_VALUES = [
  102, 114, 118, 121, 98, 112, 119, 108, 115, 124, 110, 127, 106, 118, 122, 101,
  116, 120, 109, 125, 111, 117, 104, 121, 113, 126, 119, 129, 105, 115, 122,
  108, 118, 124, 112, 120, 109, 123, 116, 128, 114, 122, 119, 127, 118, 125,
  121, 130,
];

const PROGRAMME_ROTATION = [
  "General Samajam",
  "General Samajam",
  "Team Haritha",
  "General Samajam",
  "General Samajam",
  "Team Neela",
  "General Samajam",
  "General Samajam",
  "Team Surya",
  "General Samajam",
  "General Samajam",
  "Team Aruna",
];

export const YEARLY_ATTENDANCE_BARS: AttendanceBarPoint[] =
  SAMPLE_BAR_VALUES.map((present, idx) => {
    const month = MONTHS[Math.floor(idx / 4)];
    const week = (idx % 4) + 1;
    const total = 140;
    const pct = Math.round((present / total) * 100);
    const programme = PROGRAMME_ROTATION[idx % PROGRAMME_ROTATION.length];
    return {
      id: `bar-${idx}`,
      month,
      dateLabel: `Tue, ${month} Wk ${week}`,
      programme,
      present,
      total,
      pct,
    };
  });

export const TERM_ATTENDANCE_BARS: AttendanceBarPoint[] =
  YEARLY_ATTENDANCE_BARS.slice(32);

export const CYCLE_CURVE_POINTS = [
  { label: "Wk 4", value: 4 },
  { label: "Wk 8", value: 8 },
  { label: "Wk 12", value: 12 },
  { label: "Wk 16", value: 16 },
  { label: "Wk 20", value: 20 },
  { label: "Wk 24", value: 24 },
];

export const INITIAL_UPCOMING_PROGRAMMES: UpcomingProgrammeItem[] = [
  {
    id: "up-1",
    title: "Team Haritha Main Programme",
    dateLabel: "Tue, Dec 08 · Slot #25",
    badge: "Team Rotation",
    rightPrimary: "6 roles ready",
    type: "team",
  },
  {
    id: "up-2",
    title: "General Group Samajam #26",
    dateLabel: "Tue, Dec 15 · Slot #26",
    badge: "Planned",
    rightPrimary: "140 students",
    type: "general",
  },
  {
    id: "up-3",
    title: "General Group Samajam #27",
    dateLabel: "Tue, Dec 22 · Slot #27",
    badge: "Planned",
    rightPrimary: "140 students",
    type: "general",
  },
];

export const INITIAL_RECENT_ACTIVITY: RecentActivityRecord[] = [
  {
    id: "act-1",
    actor: "Anjali Nair (Haritha Leader)",
    action: "Assigned roles & speakers",
    detail: "6 student roles + Malayalam speech topic set for Tue Dec 08",
    timeAgo: "25m ago",
  },
  {
    id: "act-2",
    actor: "Main Admin",
    action: "Verified Tuesday cycle",
    detail: "Confirmed 2 General → 1 Team rotation for Term 2",
    timeAgo: "2h ago",
  },
  {
    id: "act-3",
    actor: "Rahul K (Neela Leader)",
    action: "Marked Tuesday attendance",
    detail: "29 / 34 Team Neela students marked present",
    timeAgo: "1d ago",
  },
  {
    id: "act-4",
    actor: "Main Admin",
    action: "Imported Class 6 batch",
    detail: "Added 4 new students to Teams Haritha & Aruna",
    timeAgo: "3d ago",
  },
];

export const ADMIN_NOTIFICATIONS: AdminNotification[] = [
  {
    id: "notif-1",
    title: "Team Haritha poster ready for Tue, Dec 08",
    time: "15m ago",
    unread: true,
  },
  {
    id: "notif-2",
    title: "Team Surya attendance dipped to 69%",
    time: "1d ago",
    unread: true,
  },
  {
    id: "notif-3",
    title: "Term 2 schedule synced (36 Tuesdays)",
    time: "3d ago",
    unread: false,
  },
];
