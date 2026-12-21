import { ADMIN_AVATAR_URL, INITIAL_LEADERS } from "@/lib/teams-mock-data";

export type UserAccountRole = "main_admin" | "team_leader";
export type UserAccountStatus = "active" | "suspended";
export type DevicePlatformType = "desktop" | "mobile" | "tablet";

export interface LoggedDeviceSession {
  id: string;
  deviceName: string;
  deviceType: DevicePlatformType;
  browser: string;
  os: string;
  ipAddress: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
  trusted: boolean;
}

export interface UserPermissions {
  canMarkAttendance: boolean;
  canEditRoles: boolean;
  canExportPosters: boolean;
  canManageCalendar: boolean;
}

export interface UserActivityItem {
  id: string;
  action: string;
  detail: string;
  timeLabel: string;
}

export interface ManagedUserAccount {
  id: string;
  name: string;
  email: string;
  role: UserAccountRole;
  teamId?: string;
  status: UserAccountStatus;
  googleVerified: boolean;
  availabilityPct: number;
  tasksCount: number;
  avatarGradient: string;
  avatarUrl?: string;
  joinedLabel: string;
  lastLoginLabel: string;
  permissions: UserPermissions;
  devices: LoggedDeviceSession[];
  recentActivity: UserActivityItem[];
}

function buildDevicesForLeader(
  leaderId: string,
  idx: number
): LoggedDeviceSession[] {
  const mobileModels = [
    { name: "iPhone 15", os: "iOS 18.1", browser: "Safari Mobile" },
    { name: "Samsung Galaxy S24", os: "Android 15", browser: "Chrome Mobile" },
    { name: "Pixel 8a", os: "Android 15", browser: "Chrome Mobile" },
    { name: "OnePlus 12R", os: "Android 14", browser: "Chrome Mobile" },
  ];
  const desktopModels = [
    { name: "MacBook Air M2", os: "macOS 15.1", browser: "Chrome 131" },
    { name: "Windows 11 Laptop", os: "Windows 11", browser: "Edge 131" },
    { name: "School Lab PC", os: "Ubuntu 24.04", browser: "Chrome 131" },
  ];

  const m = mobileModels[idx % mobileModels.length];
  const d = desktopModels[idx % desktopModels.length];
  const ipLast = 24 + idx * 7;

  const list: LoggedDeviceSession[] = [
    {
      id: `${leaderId}-dev-1`,
      deviceName: m.name,
      deviceType: "mobile",
      browser: m.browser,
      os: m.os,
      ipAddress: `103.42.19.${ipLast}`,
      location: "Kozhikode, Kerala",
      lastActive: idx % 2 === 0 ? "Active 12m ago" : "Today, 3:40 PM",
      isCurrent: true,
      trusted: true,
    },
    {
      id: `${leaderId}-dev-2`,
      deviceName: d.name,
      deviceType: "desktop",
      browser: d.browser,
      os: d.os,
      ipAddress: `103.42.19.${ipLast + 4}`,
      location: "Samajam Hall Wi-Fi",
      lastActive: idx % 3 === 0 ? "Yesterday, 6:15 PM" : "Tue, Dec 01",
      isCurrent: false,
      trusted: idx % 3 !== 2,
    },
  ];

  if (idx % 4 === 0) {
    list.push({
      id: `${leaderId}-dev-3`,
      deviceName: "iPad Air (5th Gen)",
      deviceType: "tablet",
      browser: "Safari 18",
      os: "iPadOS 18",
      ipAddress: `103.42.21.${10 + idx}`,
      location: "Kozhikode, Kerala",
      lastActive: "Nov 24, 4:05 PM",
      isCurrent: false,
      trusted: true,
    });
  }

  return list;
}

const ADMIN_ACCOUNTS: ManagedUserAccount[] = [
  {
    id: "usr-admin-1",
    name: "Shamil K",
    email: "admin@samajam.org",
    role: "main_admin",
    status: "active",
    googleVerified: true,
    availabilityPct: 98,
    tasksCount: 14,
    avatarGradient: "from-[#234B84] to-[#4BA5E2]",
    avatarUrl: ADMIN_AVATAR_URL,
    joinedLabel: "Term 1 · Jun 2025",
    lastLoginLabel: "Online now",
    permissions: {
      canMarkAttendance: true,
      canEditRoles: true,
      canExportPosters: true,
      canManageCalendar: true,
    },
    devices: [
      {
        id: "adm1-dev-1",
        deviceName: "MacBook Pro 14\"",
        deviceType: "desktop",
        browser: "Chrome 131",
        os: "macOS Sequoia",
        ipAddress: "103.42.18.12",
        location: "Kozhikode, Kerala",
        lastActive: "Online now",
        isCurrent: true,
        trusted: true,
      },
      {
        id: "adm1-dev-2",
        deviceName: "iPhone 15 Pro",
        deviceType: "mobile",
        browser: "Safari Mobile",
        os: "iOS 18.1",
        ipAddress: "103.42.18.45",
        location: "Kozhikode, Kerala",
        lastActive: "Today, 9:15 AM",
        isCurrent: false,
        trusted: true,
      },
      {
        id: "adm1-dev-3",
        deviceName: "Samajam Office iMac",
        deviceType: "desktop",
        browser: "Chrome 131",
        os: "macOS Sonoma",
        ipAddress: "192.168.1.14",
        location: "Main Samajam Office",
        lastActive: "Tue, Dec 01",
        isCurrent: false,
        trusted: true,
      },
    ],
    recentActivity: [
      {
        id: "act-a1",
        action: "Published Weekly Poster Kit",
        detail: "Generated PNG & PDF for Sequence #25 (Team Haritha)",
        timeLabel: "Today, 10:20 AM",
      },
      {
        id: "act-a2",
        action: "Verified Attendance Override",
        detail: "Updated 2 late-arrival notes for General Samajam #24",
        timeLabel: "Yesterday, 4:10 PM",
      },
      {
        id: "act-a3",
        action: "Updated Term 2 Holiday Shift",
        detail: "Synced January school holiday rules in Calendar Engine",
        timeLabel: "Dec 05, 11:30 AM",
      },
    ],
  },
  {
    id: "usr-admin-2",
    name: "Haseena M",
    email: "haseena.admin@samajam.org",
    role: "main_admin",
    status: "active",
    googleVerified: true,
    availabilityPct: 91,
    tasksCount: 9,
    avatarGradient: "from-indigo-500 to-sky-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80",
    joinedLabel: "Term 1 · Jun 2025",
    lastLoginLabel: "2 hours ago",
    permissions: {
      canMarkAttendance: true,
      canEditRoles: true,
      canExportPosters: true,
      canManageCalendar: true,
    },
    devices: [
      {
        id: "adm2-dev-1",
        deviceName: "Windows 11 ThinkPad",
        deviceType: "desktop",
        browser: "Chrome 131",
        os: "Windows 11",
        ipAddress: "103.42.19.88",
        location: "Kozhikode, Kerala",
        lastActive: "2 hours ago",
        isCurrent: true,
        trusted: true,
      },
      {
        id: "adm2-dev-2",
        deviceName: "Galaxy Tab S9",
        deviceType: "tablet",
        browser: "Chrome Tablet",
        os: "Android 14",
        ipAddress: "103.42.19.90",
        location: "Samajam Hall Wi-Fi",
        lastActive: "Tue, Dec 01",
        isCurrent: false,
        trusted: true,
      },
    ],
    recentActivity: [
      {
        id: "act-a2-1",
        action: "Reviewed Watchlist Report",
        detail: "Exported Term 2 student attendance ledger CSV",
        timeLabel: "Today, 9:45 AM",
      },
      {
        id: "act-a2-2",
        action: "Approved Team Neela Roles",
        detail: "Confirmed quizmasters and speakers for Dec 29",
        timeLabel: "Dec 06, 3:15 PM",
      },
    ],
  },
];

const LEADER_ACCOUNTS: ManagedUserAccount[] = INITIAL_LEADERS.map(
  (ldr, idx) => ({
    id: ldr.id,
    name: ldr.name,
    email: ldr.email,
    role: "team_leader",
    teamId: ldr.teamId,
    status: "active",
    googleVerified: true,
    availabilityPct: ldr.availabilityPct,
    tasksCount: ldr.tasksCount,
    avatarGradient: ldr.avatarGradient,
    avatarUrl: ldr.avatarUrl,
    joinedLabel: "Term 2 · Sep 2026",
    lastLoginLabel: idx % 2 === 0 ? "12 mins ago" : "Yesterday",
    permissions: {
      canMarkAttendance: true,
      canEditRoles: true,
      canExportPosters: true,
      canManageCalendar: false,
    },
    devices: buildDevicesForLeader(ldr.id, idx),
    recentActivity: [
      {
        id: `${ldr.id}-act-1`,
        action: "Submitted Tuesday Attendance",
        detail: "Marked team roster for General Group Samajam #24",
        timeLabel: "Tue, Dec 01 · 3:40 PM",
      },
      {
        id: `${ldr.id}-act-2`,
        action: "Updated Role Assignments",
        detail: "Assigned 2 speakers and 1 anchor for upcoming programme",
        timeLabel: "Nov 28 · 5:15 PM",
      },
      {
        id: `${ldr.id}-act-3`,
        action: "Signed in via Google OAuth",
        detail: `Verified session for ${ldr.email}`,
        timeLabel: "Nov 24 · 2:55 PM",
      },
    ],
  })
);

export const INITIAL_MANAGED_USERS: ManagedUserAccount[] = [
  ...ADMIN_ACCOUNTS,
  ...LEADER_ACCOUNTS,
];
