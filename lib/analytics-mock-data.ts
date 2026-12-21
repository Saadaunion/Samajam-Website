import {
  INITIAL_STUDENTS,
  STUDENT_CLASSES,
  type StudentRecord,
} from "@/lib/students-mock-data";

export type AnalyticsTimeframe = "term" | "quarter" | "year";

export interface MonthlyTrendPoint {
  id: string;
  label: string;
  overall: number;
  "team-haritha": number;
  "team-neela": number;
  "team-surya": number;
  "team-aruna": number;
  programmes: number;
}

export interface RoleParticipationItem {
  id: string;
  role: string;
  sub: string;
  count: number;
  pct: number;
  dotClass: string;
  barClass: string;
}

export type ReportPresetId =
  | "attendance-summary"
  | "team-performance"
  | "student-ledger"
  | "watchlist"
  | "cycle-audit";

export interface ReportPreset {
  id: ReportPresetId;
  title: string;
  description: string;
  category: "attendance" | "participation" | "watchlist" | "teams";
  format: "CSV";
  updatedLabel: string;
}

export interface TeamVisualMeta {
  id: string;
  name: string;
  shortName: string;
  dotClass: string;
  barClass: string;
  strokeHex: string;
  avatarGradient: string;
}

export const TEAM_META_LIST: TeamVisualMeta[] = [
  {
    id: "team-haritha",
    name: "Team Haritha",
    shortName: "Haritha",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
    strokeHex: "#10B981",
    avatarGradient: "from-emerald-500 to-teal-600",
  },
  {
    id: "team-neela",
    name: "Team Neela",
    shortName: "Neela",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-500",
    strokeHex: "#0EA5E9",
    avatarGradient: "from-sky-500 to-blue-600",
  },
  {
    id: "team-surya",
    name: "Team Surya",
    shortName: "Surya",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
    strokeHex: "#F59E0B",
    avatarGradient: "from-amber-500 to-orange-500",
  },
  {
    id: "team-aruna",
    name: "Team Aruna",
    shortName: "Aruna",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-500",
    strokeHex: "#F43F5E",
    avatarGradient: "from-rose-500 to-pink-600",
  },
];

export function getTeamMetaMap(): Record<string, TeamVisualMeta> {
  const map: Record<string, TeamVisualMeta> = {};
  for (const t of TEAM_META_LIST) {
    map[t.id] = t;
  }
  return map;
}

const YEAR_POINTS: MonthlyTrendPoint[] = [
  {
    id: "m-jan",
    label: "Jan",
    overall: 79.4,
    "team-haritha": 86,
    "team-neela": 81,
    "team-surya": 72,
    "team-aruna": 79,
    programmes: 4,
  },
  {
    id: "m-feb",
    label: "Feb",
    overall: 81.2,
    "team-haritha": 88,
    "team-neela": 82,
    "team-surya": 74,
    "team-aruna": 81,
    programmes: 4,
  },
  {
    id: "m-mar",
    label: "Mar",
    overall: 80.5,
    "team-haritha": 87,
    "team-neela": 83,
    "team-surya": 71,
    "team-aruna": 81,
    programmes: 4,
  },
  {
    id: "m-apr",
    label: "Apr",
    overall: 83.1,
    "team-haritha": 89,
    "team-neela": 84,
    "team-surya": 75,
    "team-aruna": 84,
    programmes: 3,
  },
  {
    id: "m-may",
    label: "May",
    overall: 82.0,
    "team-haritha": 88,
    "team-neela": 83,
    "team-surya": 74,
    "team-aruna": 83,
    programmes: 2,
  },
  {
    id: "m-jun",
    label: "Jun",
    overall: 84.3,
    "team-haritha": 90,
    "team-neela": 85,
    "team-surya": 76,
    "team-aruna": 86,
    programmes: 4,
  },
  {
    id: "m-jul",
    label: "Jul",
    overall: 83.6,
    "team-haritha": 89,
    "team-neela": 84,
    "team-surya": 76,
    "team-aruna": 85,
    programmes: 4,
  },
  {
    id: "m-aug",
    label: "Aug",
    overall: 84.8,
    "team-haritha": 91,
    "team-neela": 85,
    "team-surya": 77,
    "team-aruna": 86,
    programmes: 4,
  },
  {
    id: "m-sep",
    label: "Sep",
    overall: 81.8,
    "team-haritha": 89,
    "team-neela": 84,
    "team-surya": 70,
    "team-aruna": 84,
    programmes: 4,
  },
  {
    id: "m-oct",
    label: "Oct",
    overall: 82.4,
    "team-haritha": 90,
    "team-neela": 85,
    "team-surya": 69,
    "team-aruna": 85,
    programmes: 4,
  },
  {
    id: "m-nov",
    label: "Nov",
    overall: 83.5,
    "team-haritha": 91,
    "team-neela": 85,
    "team-surya": 70,
    "team-aruna": 86,
    programmes: 4,
  },
  {
    id: "m-dec",
    label: "Dec",
    overall: 86.2,
    "team-haritha": 92,
    "team-neela": 87,
    "team-surya": 74,
    "team-aruna": 89,
    programmes: 2,
  },
];

const QUARTER_WEEKLY_POINTS: MonthlyTrendPoint[] = [
  {
    id: "w-oct20",
    label: "Oct 20",
    overall: 77.8,
    "team-haritha": 84,
    "team-neela": 79,
    "team-surya": 68,
    "team-aruna": 80,
    programmes: 1,
  },
  {
    id: "w-oct27",
    label: "Oct 27",
    overall: 80.5,
    "team-haritha": 87,
    "team-neela": 81,
    "team-surya": 71,
    "team-aruna": 83,
    programmes: 1,
  },
  {
    id: "w-nov03",
    label: "Nov 03",
    overall: 79.2,
    "team-haritha": 86,
    "team-neela": 80,
    "team-surya": 70,
    "team-aruna": 81,
    programmes: 1,
  },
  {
    id: "w-nov10",
    label: "Nov 10",
    overall: 82.6,
    "team-haritha": 89,
    "team-neela": 84,
    "team-surya": 72,
    "team-aruna": 85,
    programmes: 1,
  },
  {
    id: "w-nov17",
    label: "Nov 17",
    overall: 85.1,
    "team-haritha": 91,
    "team-neela": 86,
    "team-surya": 74,
    "team-aruna": 87,
    programmes: 1,
  },
  {
    id: "w-nov24",
    label: "Nov 24",
    overall: 87.9,
    "team-haritha": 93,
    "team-neela": 88,
    "team-surya": 76,
    "team-aruna": 89,
    programmes: 1,
  },
  {
    id: "w-dec08",
    label: "Dec 08",
    overall: 88.9,
    "team-haritha": 94,
    "team-neela": 89,
    "team-surya": 77,
    "team-aruna": 90,
    programmes: 1,
  },
];

export const ANALYTICS_TREND_DATA: Record<
  AnalyticsTimeframe,
  MonthlyTrendPoint[]
> = {
  term: YEAR_POINTS.slice(6), // Jul - Dec
  quarter: QUARTER_WEEKLY_POINTS, // Last 7 Tuesdays
  year: YEAR_POINTS, // Jan - Dec
};

export const ROLE_PARTICIPATION_MIX: RoleParticipationItem[] = [
  {
    id: "speakers",
    role: "Speakers",
    sub: "Malayalam & English talks",
    count: 28,
    pct: 36,
    dotClass: "bg-[#2563EB]",
    barClass: "bg-[#2563EB]",
  },
  {
    id: "anchors",
    role: "Anchors",
    sub: "Session compering",
    count: 14,
    pct: 18,
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
  },
  {
    id: "inaugurators",
    role: "Inaugurators",
    sub: "Opening remarks & prayer",
    count: 12,
    pct: 15,
    dotClass: "bg-sky-400",
    barClass: "bg-sky-400",
  },
  {
    id: "chairs",
    role: "Chairpersons",
    sub: "Presiding leadership",
    count: 12,
    pct: 15,
    dotClass: "bg-amber-400",
    barClass: "bg-amber-400",
  },
  {
    id: "setup",
    role: "Stage & Setup",
    sub: "Hall, sound & discipline",
    count: 12,
    pct: 16,
    dotClass: "bg-rose-400",
    barClass: "bg-rose-400",
  },
];

export const REPORT_PRESETS: ReportPreset[] = [
  {
    id: "attendance-summary",
    title: "Tuesday Attendance Summary Report",
    description:
      "Session-by-session overall & per-team attendance percentages for the selected range.",
    category: "attendance",
    format: "CSV",
    updatedLabel: "Synced 08 Dec 2026",
  },
  {
    id: "team-performance",
    title: "Team Rotation & Performance Ledger",
    description:
      "Comparative metrics across Teams Haritha, Neela, Surya, and Aruna including programmes handled.",
    category: "teams",
    format: "CSV",
    updatedLabel: "Synced 08 Dec 2026",
  },
  {
    id: "student-ledger",
    title: "Student Participation & Roles Ledger",
    description:
      "Every filtered student with admission number, class, team, attendance %, and total stage roles.",
    category: "participation",
    format: "CSV",
    updatedLabel: "Live roster",
  },
  {
    id: "watchlist",
    title: "Low-Attendance Watchlist (<80%)",
    description:
      "Students below the 80% Term 2 attendance threshold flagged for Team Leader follow-up.",
    category: "watchlist",
    format: "CSV",
    updatedLabel: "Auto-flagged",
  },
  {
    id: "cycle-audit",
    title: "2-General + 1-Team Cycle Audit",
    description:
      "Weekly Tuesday rotation history covering General Group Samajams, Team Programmes, and holidays.",
    category: "attendance",
    format: "CSV",
    updatedLabel: "Cycle #21–#25",
  },
];

export interface ClassEngagementRow {
  className: string;
  studentCount: number;
  avgAttendancePct: number;
  totalRoles: number;
}

export function computeClassEngagement(
  students: StudentRecord[] = INITIAL_STUDENTS
): ClassEngagementRow[] {
  return STUDENT_CLASSES.map((cls) => {
    const group = students.filter((s) => s.active && s.className === cls);
    const count = group.length;
    const avgPct =
      count > 0
        ? Math.round(
            group.reduce((sum, s) => sum + s.attendancePct, 0) / count
          )
        : 0;
    const totalRoles = group.reduce((sum, s) => sum + s.rolesCount, 0);
    return {
      className: cls,
      studentCount: count,
      avgAttendancePct: avgPct,
      totalRoles,
    };
  });
}
