import {
  HISTORICAL_ATTENDANCE_POINTS,
  INITIAL_PASSED_SESSIONS,
  type AttendanceStatus,
} from "@/lib/attendance-mock-data";
import { INITIAL_PROGRAMME_DETAILS } from "@/lib/programmes-posters-data";
import type { StudentRecord } from "@/lib/students-mock-data";
import { TEAM_ATTENDANCE_META } from "@/lib/attendance-mock-data";

export type StudentRoleType =
  | "Speaker"
  | "Anchor"
  | "Chair"
  | "Inaugurator"
  | "Vote of Thanks";

export interface StudentAttendanceEntry {
  sessionId: string;
  sequenceNo: number;
  date: string;
  dateShort: string;
  programmeTitle: string;
  topic: string;
  status: AttendanceStatus;
  markedBy: string;
  markedAt: string;
  note?: string;
}

export interface StudentRoleParticipation {
  id: string;
  sequenceNo: number;
  date: string;
  dateDisplay: string;
  programmeTitle: string;
  role: StudentRoleType;
  speechTopic?: string;
  language?: "Malayalam" | "English" | "Bilingual";
  venue: string;
  status: "completed" | "scheduled";
  mentorNote?: string;
}

export const STUDENT_SKILL_OPTIONS = [
  "Malayalam Speech",
  "English Speech",
  "Anchoring",
  "Chairing",
  "Quiz & Science",
  "Poetry & Story",
] as const;

const HISTORICAL_TUESDAYS: {
  sessionId: string;
  sequenceNo: number;
  date: string;
  dateShort: string;
  programmeTitle: string;
  topic: string;
}[] = [
  {
    sessionId: "cal-13",
    sequenceNo: 13,
    date: "2026-09-15",
    dateShort: "Sep 15",
    programmeTitle: "General Group Samajam #13",
    topic: "Respecting Elders & Neighbourhood",
  },
  {
    sessionId: "cal-14",
    sequenceNo: 14,
    date: "2026-09-22",
    dateShort: "Sep 22",
    programmeTitle: "Team Haritha Showcase #14",
    topic: "ഹരിത വിദ്യാലയം (Green School)",
  },
  {
    sessionId: "cal-15",
    sequenceNo: 15,
    date: "2026-09-29",
    dateShort: "Sep 29",
    programmeTitle: "General Group Samajam #15",
    topic: "Reading Habits & Library Hours",
  },
  {
    sessionId: "cal-16",
    sequenceNo: 16,
    date: "2026-10-06",
    dateShort: "Oct 06",
    programmeTitle: "Team Neela Showcase #16",
    topic: "Water Conservation & Civic Care",
  },
  {
    sessionId: "cal-17",
    sequenceNo: 17,
    date: "2026-10-13",
    dateShort: "Oct 13",
    programmeTitle: "General Group Samajam #17",
    topic: "Digital Discipline for Students",
  },
  {
    sessionId: "cal-18",
    sequenceNo: 18,
    date: "2026-10-20",
    dateShort: "Oct 20",
    programmeTitle: "Team Surya Showcase #18",
    topic: "കഥയും കവിതയും (Stories & Verse)",
  },
  {
    sessionId: "cal-19",
    sequenceNo: 19,
    date: "2026-10-27",
    dateShort: "Oct 27",
    programmeTitle: "General Group Samajam #19",
    topic: "Health, Yoga & Morning Routine",
  },
  {
    sessionId: "cal-20",
    sequenceNo: 20,
    date: "2026-11-03",
    dateShort: "Nov 03",
    programmeTitle: "Team Aruna Showcase #20",
    topic: "Kind Words Build Strong Teams",
  },
];

const BILINGUAL_SPEECH_TOPICS: {
  topic: string;
  language: "Malayalam" | "English" | "Bilingual";
  note: string;
}[] = [
  {
    topic: "മരങ്ങളും മഴയും (Trees, Rain & Tomorrow)",
    language: "Bilingual",
    note: "Clear voice projection and well-paced Malayalam examples.",
  },
  {
    topic: "Small Habits That Build Lifelong Confidence",
    language: "English",
    note: "Engaged Class 5–9 audience with two real classroom stories.",
  },
  {
    topic: "വായനയുടെ ലോകം (The Joy of Reading)",
    language: "Malayalam",
    note: "Smooth transition from opening quote to closing summary.",
  },
  {
    topic: "Clean Classrooms, Bright Campus",
    language: "English",
    note: "Confident stage posture and crisp 3-minute delivery.",
  },
  {
    topic: "നമ്മുടെ പ്രകൃതി നമ്മുടെ ഉത്തരവാദിത്തം",
    language: "Malayalam",
    note: "Well-prepared flashcard prompts and strong conclusion.",
  },
  {
    topic: "Science in Everyday Kitchens",
    language: "English",
    note: "Clear curiosity-driven questions kept younger students attentive.",
  },
];

function numericHash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) % 997;
  }
  return h;
}

export function buildStudentAttendanceLedger(
  student: StudentRecord
): StudentAttendanceEntry[] {
  const leaderName =
    TEAM_ATTENDANCE_META[student.teamId]?.leaderName ?? "Team Leader";
  const seed = numericHash(student.id);

  // Recent 4 sessions directly from INITIAL_PASSED_SESSIONS
  const recentEntries: StudentAttendanceEntry[] = INITIAL_PASSED_SESSIONS.map(
    (session, idx) => {
      const rec = session.records.find((r) => r.studentId === student.id);
      const fallbackStatus: AttendanceStatus =
        student.attendancePct < 60 && idx % 2 === 0 ? "absent" : "present";

      return {
        sessionId: session.id,
        sequenceNo: session.sequenceNo,
        date: session.date,
        dateShort: session.dateShort,
        programmeTitle: session.title,
        topic: session.topic,
        status: rec?.status ?? fallbackStatus,
        markedBy: rec?.markedBy ?? leaderName,
        markedAt: rec?.markedAt ?? `${session.dateShort}, 3:40 PM`,
        note: rec?.note,
      };
    }
  );

  // Calibrate earlier 8 sessions deterministically to student's attendancePct
  const targetAbsentOrExcused = Math.max(
    0,
    Math.min(
      6,
      Math.round(((100 - student.attendancePct) / 100) * 8)
    )
  );

  const earlierEntries: StudentAttendanceEntry[] = HISTORICAL_TUESDAYS.map(
    (h, idx) => {
      const slot = (seed + idx * 3) % 8;
      let status: AttendanceStatus = "present";
      let note: string | undefined;

      if (slot < targetAbsentOrExcused) {
        if (slot % 3 === 1) {
          status = "excused";
          note = "Prior teacher permission";
        } else {
          status = "absent";
          note = "Logged leave note";
        }
      } else if ((seed + idx) % 9 === 0) {
        status = "late";
        note = "Arrived 5m after bell";
      }

      return {
        sessionId: h.sessionId,
        sequenceNo: h.sequenceNo,
        date: h.date,
        dateShort: h.dateShort,
        programmeTitle: h.programmeTitle,
        topic: h.topic,
        status,
        markedBy: leaderName,
        markedAt: `${h.dateShort}, 3:42 PM`,
        note,
      };
    }
  );

  return [...earlierEntries, ...recentEntries].sort(
    (a, b) => b.sequenceNo - a.sequenceNo
  );
}

export function buildStudentParticipations(
  student: StudentRecord
): StudentRoleParticipation[] {
  const fromProgrammes: StudentRoleParticipation[] = [];

  for (const prog of INITIAL_PROGRAMME_DETAILS) {
    for (const r of prog.roles) {
      if (r.studentId !== student.id) continue;
      const roleNormalized: StudentRoleType =
        r.role === "Anchor" ||
        r.role === "Chair" ||
        r.role === "Inaugurator" ||
        r.role === "Vote of Thanks"
          ? r.role
          : "Speaker";

      fromProgrammes.push({
        id: `part-${prog.id}-${r.id}`,
        sequenceNo: prog.sequenceNo,
        date: prog.date,
        dateDisplay: prog.dateDisplay,
        programmeTitle: prog.title,
        role: roleNormalized,
        speechTopic: r.speechTitle ?? (roleNormalized === "Speaker" ? prog.topic : undefined),
        language:
          roleNormalized === "Speaker"
            ? prog.topic.includes("(")
              ? "Bilingual"
              : "English"
            : "Bilingual",
        venue: prog.venue,
        status: prog.status === "done" ? "completed" : "scheduled",
        mentorNote:
          prog.status === "done"
            ? "Verified role completion in Samajam register."
            : "Assigned for upcoming Tuesday showcase.",
      });
    }
  }

  const desiredCount = Math.max(fromProgrammes.length, student.rolesCount);
  const seed = numericHash(student.id);
  const rolesCycle: StudentRoleType[] = [
    "Speaker",
    "Anchor",
    "Speaker",
    "Chair",
    "Inaugurator",
    "Vote of Thanks",
  ];

  const synthetic: StudentRoleParticipation[] = [];
  for (let i = fromProgrammes.length; i < desiredCount; i++) {
    const histIdx = (seed + i * 2) % HISTORICAL_TUESDAYS.length;
    const hist = HISTORICAL_TUESDAYS[histIdx];
    const role = rolesCycle[(seed + i) % rolesCycle.length];
    const speechMeta =
      BILINGUAL_SPEECH_TOPICS[(seed + i) % BILINGUAL_SPEECH_TOPICS.length];

    synthetic.push({
      id: `part-hist-${student.id}-${i}`,
      sequenceNo: hist.sequenceNo,
      date: hist.date,
      dateDisplay: `Tue, ${hist.dateShort} 2026`,
      programmeTitle: hist.programmeTitle,
      role,
      speechTopic: role === "Speaker" ? speechMeta.topic : undefined,
      language: role === "Speaker" ? speechMeta.language : "Bilingual",
      venue: i % 3 === 0 ? "Auditorium Block B" : "Main Samajam Hall",
      status: "completed",
      mentorNote:
        role === "Speaker"
          ? speechMeta.note
          : `Coordinated ${role.toLowerCase()} segment smoothly.`,
    });
  }

  return [...fromProgrammes, ...synthetic].sort(
    (a, b) => b.sequenceNo - a.sequenceNo
  );
}

export function getInitialStudentInterests(student: StudentRecord): string[] {
  const seed = numericHash(student.id);
  const first = STUDENT_SKILL_OPTIONS[seed % STUDENT_SKILL_OPTIONS.length];
  const second =
    STUDENT_SKILL_OPTIONS[(seed + 2) % STUDENT_SKILL_OPTIONS.length];
  const third =
    STUDENT_SKILL_OPTIONS[(seed + 4) % STUDENT_SKILL_OPTIONS.length];
  return Array.from(new Set([first, second, third]));
}

export { HISTORICAL_ATTENDANCE_POINTS };
