import { INITIAL_STUDENTS } from "@/lib/students-mock-data";

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
  note?: string;
  markedBy: string;
  markedAt: string;
}

export interface PassedSamajamSession {
  id: string;
  date: string;
  dateShort: string;
  dateDisplay: string;
  sequenceNo: number;
  type: "general" | "team" | "special";
  teamId?: string;
  title: string;
  topic: string;
  submittedByCount: number;
  records: AttendanceRecord[];
}

export const TEAM_ATTENDANCE_META: Record<
  string,
  {
    name: string;
    shortName: string;
    dotClass: string;
    barClass: string;
    leaderName: string;
    avatarGradient: string;
  }
> = {
  "team-haritha": {
    name: "Team Haritha",
    shortName: "Haritha",
    dotClass: "bg-emerald-500",
    barClass: "bg-emerald-500",
    leaderName: "Anjali Nair",
    avatarGradient: "from-emerald-500 to-teal-600",
  },
  "team-neela": {
    name: "Team Neela",
    shortName: "Neela",
    dotClass: "bg-sky-500",
    barClass: "bg-sky-500",
    leaderName: "Faisal Rahman",
    avatarGradient: "from-sky-500 to-blue-600",
  },
  "team-surya": {
    name: "Team Surya",
    shortName: "Surya",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
    leaderName: "Arunima Das",
    avatarGradient: "from-amber-500 to-orange-500",
  },
  "team-aruna": {
    name: "Team Aruna",
    shortName: "Aruna",
    dotClass: "bg-rose-500",
    barClass: "bg-rose-500",
    leaderName: "Meera Krishnan",
    avatarGradient: "from-rose-500 to-pink-600",
  },
};

export function isAttendedStatus(status: AttendanceStatus): boolean {
  return status === "present" || status === "late";
}

export interface HistoricalAttendancePoint {
  id: string;
  dateShort: string;
  sequenceNo: number;
  pct: number;
}

export const HISTORICAL_ATTENDANCE_POINTS: HistoricalAttendancePoint[] = [
  { id: "cal-17", dateShort: "Oct 13", sequenceNo: 17, pct: 72.2 },
  { id: "cal-18", dateShort: "Oct 20", sequenceNo: 18, pct: 77.8 },
  { id: "cal-19", dateShort: "Oct 27", sequenceNo: 19, pct: 83.3 },
  { id: "cal-20", dateShort: "Nov 03", sequenceNo: 20, pct: 77.8 },
];

const ACTIVE_STUDENTS = INITIAL_STUDENTS.filter((s) => s.active);

function buildSessionRecords(
  overrides: Record<string, { status: AttendanceStatus; note?: string }>,
  markedAt: string
): AttendanceRecord[] {
  return ACTIVE_STUDENTS.map((s) => {
    const ov = overrides[s.id];
    const teamMeta = TEAM_ATTENDANCE_META[s.teamId];
    return {
      studentId: s.id,
      status: ov?.status ?? "present",
      note: ov?.note,
      markedBy: teamMeta?.leaderName ?? "Team Leader",
      markedAt,
    };
  });
}

export const INITIAL_PASSED_SESSIONS: PassedSamajamSession[] = [
  {
    id: "cal-21",
    date: "2026-11-10",
    dateShort: "Nov 10",
    dateDisplay: "Tue, 10 Nov 2026",
    sequenceNo: 21,
    type: "general",
    title: "General Group Samajam #21",
    topic: "Kindness & Community Living",
    submittedByCount: 4,
    records: buildSessionRecords(
      {
        "st-3": { status: "absent", note: "Family function" },
        "st-6": { status: "late", note: "Bus delay (6m)" },
        "st-7": { status: "absent", note: "Unwell" },
        "st-11": { status: "absent", note: "Out of station" },
        "st-15": { status: "excused", note: "Sports practice" },
      },
      "10 Nov, 3:40 PM"
    ),
  },
  {
    id: "cal-22",
    date: "2026-11-17",
    dateShort: "Nov 17",
    dateDisplay: "Tue, 17 Nov 2026",
    sequenceNo: 22,
    type: "general",
    title: "General Group Samajam #22",
    topic: "Science & Curiosity Speeches",
    submittedByCount: 4,
    records: buildSessionRecords(
      {
        "st-3": { status: "late", note: "Library return" },
        "st-7": { status: "absent", note: "Medical leave" },
        "st-11": { status: "absent", note: "Home emergency" },
        "st-18": { status: "excused", note: "Music competition" },
      },
      "17 Nov, 3:38 PM"
    ),
  },
  {
    id: "cal-23",
    date: "2026-11-24",
    dateShort: "Nov 24",
    dateDisplay: "Tue, 24 Nov 2026",
    sequenceNo: 23,
    type: "team",
    teamId: "team-aruna",
    title: "Team Aruna Main Programme",
    topic: "നമ്മുടെ ഭാഷ നമ്മുടെ അഭിമാനം",
    submittedByCount: 4,
    records: buildSessionRecords(
      {
        "st-6": { status: "absent", note: "Missed school bus" },
        "st-11": { status: "late", note: "Arrived 10m late" },
        "st-14": { status: "excused", note: "Debate prep" },
        "st-15": { status: "absent", note: "Reported fever" },
      },
      "24 Nov, 3:35 PM"
    ),
  },
  {
    id: "cal-24",
    date: "2026-12-01",
    dateShort: "Dec 01",
    dateDisplay: "Tue, 1 Dec 2026",
    sequenceNo: 24,
    type: "general",
    title: "General Group Samajam #24",
    topic: "Reading Habit & Storytelling",
    submittedByCount: 4,
    records: buildSessionRecords(
      {
        "st-14": { status: "late", note: "Arrived 8m late" },
        "st-7": { status: "excused", note: "School quiz event" },
        "st-11": { status: "absent", note: "Reported fever" },
      },
      "01 Dec, 3:32 PM"
    ),
  },
];
