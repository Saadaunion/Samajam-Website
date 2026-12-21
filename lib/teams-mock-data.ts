export type TeamBadgeColor = "emerald" | "sky" | "amber" | "rose" | (string & {});

export const TEAM_COLOR_HEX_MAP: Record<string, string> = {
  emerald: "#10B981",
  sky: "#0EA5E9",
  amber: "#F59E0B",
  rose: "#F43F5E",
};

export function isHexColor(color: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}

export function getTeamColorHex(color: string): string {
  if (isHexColor(color)) return color.toUpperCase();
  return TEAM_COLOR_HEX_MAP[color] ?? "#10B981";
}

export type TeamDetailTab =
  | "overview"
  | "programmes"
  | "attendance"
  | "members"
  | "todos"
  | "settings";

export const TEAM_DETAIL_TABS: readonly TeamDetailTab[] = [
  "overview",
  "programmes",
  "attendance",
  "members",
  "todos",
  "settings",
] as const;

export interface TeamLeaderProfile {
  id: string;
  name: string;
  email: string;
  teamId: string;
  availabilityPct: number;
  tasksCount: number;
  avatarGradient: string;
  avatarUrl?: string;
}

export const ADMIN_AVATAR_URL =
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80";

export interface ManagedTeam {
  id: string;
  name: string;
  shortName: string;
  color: TeamBadgeColor;
  rotationOrder: number;
  motto: string;
  attendancePct: number;
  programmesHandled: number;
  leaderIds: string[];
}

export function getTeamDotClass(color: TeamBadgeColor): string {
  switch (color) {
    case "emerald":
      return "bg-emerald-500";
    case "sky":
      return "bg-sky-500";
    case "amber":
      return "bg-amber-500";
    case "rose":
      return "bg-rose-500";
    default:
      return "bg-slate-400";
  }
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export const INITIAL_LEADERS: TeamLeaderProfile[] = [
  {
    id: "ldr-1",
    name: "Anjali Nair",
    email: "anjali.haritha@samajam.org",
    teamId: "team-haritha",
    availabilityPct: 92,
    tasksCount: 8,
    avatarGradient: "from-emerald-500 to-teal-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-2",
    name: "Faisal Rahman",
    email: "faisal.haritha@samajam.org",
    teamId: "team-haritha",
    availabilityPct: 84,
    tasksCount: 6,
    avatarGradient: "from-teal-500 to-sky-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-3",
    name: "Sreelakshmi P",
    email: "sree.haritha@samajam.org",
    teamId: "team-haritha",
    availabilityPct: 76,
    tasksCount: 5,
    avatarGradient: "from-sky-500 to-indigo-600",
  },
  {
    id: "ldr-4",
    name: "Rahul Krishnan",
    email: "rahul.neela@samajam.org",
    teamId: "team-neela",
    availabilityPct: 88,
    tasksCount: 7,
    avatarGradient: "from-sky-500 to-blue-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-5",
    name: "Neha Thomas",
    email: "neha.neela@samajam.org",
    teamId: "team-neela",
    availabilityPct: 80,
    tasksCount: 6,
    avatarGradient: "from-indigo-500 to-violet-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-6",
    name: "Ameen Ali",
    email: "ameen.neela@samajam.org",
    teamId: "team-neela",
    availabilityPct: 68,
    tasksCount: 4,
    avatarGradient: "from-cyan-500 to-sky-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-7",
    name: "Karthik Varma",
    email: "karthik.surya@samajam.org",
    teamId: "team-surya",
    availabilityPct: 72,
    tasksCount: 6,
    avatarGradient: "from-amber-500 to-orange-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-8",
    name: "Rifana Sherin",
    email: "rifana.surya@samajam.org",
    teamId: "team-surya",
    availabilityPct: 64,
    tasksCount: 5,
    avatarGradient: "from-orange-500 to-rose-500",
    avatarUrl:
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-9",
    name: "Vishnu Das",
    email: "vishnu.surya@samajam.org",
    teamId: "team-surya",
    availabilityPct: 45,
    tasksCount: 3,
    avatarGradient: "from-amber-400 to-amber-600",
  },
  {
    id: "ldr-10",
    name: "Diya Pradeep",
    email: "diya.aruna@samajam.org",
    teamId: "team-aruna",
    availabilityPct: 90,
    tasksCount: 8,
    avatarGradient: "from-rose-500 to-pink-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-11",
    name: "Jithin Joy",
    email: "jithin.aruna@samajam.org",
    teamId: "team-aruna",
    availabilityPct: 82,
    tasksCount: 6,
    avatarGradient: "from-pink-500 to-fuchsia-600",
    avatarUrl:
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "ldr-12",
    name: "Safna Basheer",
    email: "safna.aruna@samajam.org",
    teamId: "team-aruna",
    availabilityPct: 78,
    tasksCount: 5,
    avatarGradient: "from-rose-400 to-orange-500",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=160&q=80",
  },
];

export const INITIAL_MANAGED_TEAMS: ManagedTeam[] = [
  {
    id: "team-haritha",
    name: "Team Haritha",
    shortName: "Haritha",
    color: "emerald",
    rotationOrder: 1,
    motto: "Nature, Malayalam literature & eco-stewardship",
    attendancePct: 91,
    programmesHandled: 6,
    leaderIds: ["ldr-1", "ldr-2", "ldr-3"],
  },
  {
    id: "team-neela",
    name: "Team Neela",
    shortName: "Neela",
    color: "sky",
    rotationOrder: 2,
    motto: "Science inquiry, quiz & public speaking",
    attendancePct: 85,
    programmesHandled: 6,
    leaderIds: ["ldr-4", "ldr-5", "ldr-6"],
  },
  {
    id: "team-surya",
    name: "Team Surya",
    shortName: "Surya",
    color: "amber",
    rotationOrder: 3,
    motto: "Cultural arts, storytelling & stage confidence",
    attendancePct: 68,
    programmesHandled: 5,
    leaderIds: ["ldr-7", "ldr-8", "ldr-9"],
  },
  {
    id: "team-aruna",
    name: "Team Aruna",
    shortName: "Aruna",
    color: "rose",
    rotationOrder: 4,
    motto: "Community values, leadership & creative writing",
    attendancePct: 86,
    programmesHandled: 6,
    leaderIds: ["ldr-10", "ldr-11", "ldr-12"],
  },
];
