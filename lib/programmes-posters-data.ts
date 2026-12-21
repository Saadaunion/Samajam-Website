import { CALENDAR_TEAMS, formatTuesdayDisplay } from "@/lib/calendar-engine";
import { INITIAL_STUDENTS } from "@/lib/students-mock-data";

export type ProgrammeDetailTab =
  | "overview"
  | "teams"
  | "attendance"
  | "todos"
  | "settings";

export const PROGRAMME_DETAIL_TABS: readonly ProgrammeDetailTab[] = [
  "overview",
  "teams",
  "attendance",
  "todos",
  "settings",
] as const;

export type TeamProgrammeTab =
  | "overview"
  | "attendance"
  | "leads"
  | "todos"
  | "settings";

export const TEAM_PROGRAMME_TABS: readonly TeamProgrammeTab[] = [
  "overview",
  "attendance",
  "leads",
  "todos",
  "settings",
] as const;

export const PROGRAMME_TAB_LABELS: Record<
  ProgrammeDetailTab | TeamProgrammeTab,
  { label: string; description: string }
> = {
  overview: {
    label: "Overview",
    description:
      "Programme pulse: role readiness, poster status and attendance snapshot.",
  },
  teams: {
    label: "Lists",
    description:
      "Teams involved in this Tuesday slot, their leaders and stage roles.",
  },
  attendance: {
    label: "Attendance",
    description:
      "Session attendance sheet, exceptions and team turnout for this programme.",
  },
  todos: {
    label: "Todos",
    description:
      "Coordinator checklist tasks tied to this programme and its teams.",
  },
  settings: {
    label: "Settings",
    description: "Programme details, venue, poster and reminder preferences.",
  },
  leads: {
    label: "Leads",
    description:
      "Programme leads list with availability and add-lead access for leaders.",
  },
};

export interface ProgrammeRoleAssignment {
  id: string;
  role: string;
  studentId: string;
  studentName: string;
  className: string;
  teamId: string;
  speechTitle?: string;
}

export interface ProgrammeDetailRecord {
  id: string;
  sequenceNo: number;
  date: string;
  dateDisplay: string;
  meetingTime: string;
  venue: string;
  type: "general" | "team" | "special";
  teamId?: string;
  title: string;
  topic: string;
  status: "planned" | "done";
  posterReady: boolean;
  attendanceLabel: string;
  notes: string;
  roles: ProgrammeRoleAssignment[];
}

export type PosterTemplateType =
  | "team"
  | "general"
  | "speech"
  | "anchoring"
  | "special";

export type PosterFieldKey =
  | "programmeTitle"
  | "dateTime"
  | "venue"
  | "topic"
  | "qiraath"
  | "welcomeSpeech"
  | "inaugurator"
  | "chair"
  | "anchor"
  | "reviewer"
  | "speakers"
  | "motivator"
  | "qTalk"
  | "debaters"
  | "singers"
  | "footerNote";

export type PosterLayoutMode = "card" | "programme-sheet";

export interface PosterGradientPreset {
  id: string;
  name: string;
  from: string;
  via: string;
  to: string;
  accent: string;
}

export interface PosterTemplate {
  id: string;
  name: string;
  type: PosterTemplateType;
  description: string;
  aspectRatio: "4:5" | "1:1";
  layoutMode?: PosterLayoutMode;
  gradientId: string;
  backgroundImageUrl?: string;
  isDefault: boolean;
  usageCount: number;
  enabledFields: PosterFieldKey[];
}

export interface PosterDraftData {
  associationName: string;
  programmeTitle: string;
  subtitleBadge: string;
  teamName?: string;
  dateDisplay: string;
  dateIso: string;
  timeLabel: string;
  venue: string;
  topic: string;
  qiraath: string;
  welcomeSpeech: string;
  inaugurator: string;
  chair: string;
  anchor: string;
  reviewer: string;
  speakers: string[];
  motivator: string;
  qTalk: string;
  debaters: string[];
  singers: string[];
  footerNote: string;
}

export const POSTER_GRADIENT_PRESETS: PosterGradientPreset[] = [
  {
    id: "ocean",
    name: "Samajam Ocean",
    from: "#234B84",
    via: "#3A82C9",
    to: "#4BA5E2",
    accent: "#93C5FD",
  },
  {
    id: "haritha",
    name: "Haritha Emerald",
    from: "#064E3B",
    via: "#047857",
    to: "#10B981",
    accent: "#6EE7B7",
  },
  {
    id: "surya",
    name: "Surya Amber",
    from: "#7C2D12",
    via: "#D97706",
    to: "#F59E0B",
    accent: "#FDE68A",
  },
  {
    id: "aruna",
    name: "Aruna Rose",
    from: "#881337",
    via: "#E11D48",
    to: "#FB7185",
    accent: "#FECDD3",
  },
  {
    id: "midnight",
    name: "Midnight Navy",
    from: "#0F172A",
    via: "#1E3A8A",
    to: "#38BDF8",
    accent: "#7DD3FC",
  },
];

export const POSTER_FIELD_META: {
  key: PosterFieldKey;
  label: string;
  description: string;
}[] = [
  {
    key: "programmeTitle",
    label: "Programme Title",
    description: "Main heading displayed on the top poster card",
  },
  {
    key: "dateTime",
    label: "Tuesday Date & Time",
    description: "Formatted Tuesday date badge and session timing",
  },
  {
    key: "venue",
    label: "Venue / Hall",
    description: "Auditorium or classroom location pill",
  },
  {
    key: "topic",
    label: "Theme / Speech Topic",
    description: "Malayalam or English weekly Samajam topic panel",
  },
  {
    key: "qiraath",
    label: "Qira'ath",
    description: "Student assigned for opening Qira'ath recitation",
  },
  {
    key: "welcomeSpeech",
    label: "Welcome Speech",
    description: "Student delivering the welcome speech",
  },
  {
    key: "inaugurator",
    label: "Inaugurator",
    description: "Student or guest delivering opening prayer/inauguration",
  },
  {
    key: "chair",
    label: "Chairperson",
    description: "Student presiding over the Tuesday programme",
  },
  {
    key: "anchor",
    label: "Anchor / Compere",
    description: "Stage coordinator introducing segments",
  },
  {
    key: "reviewer",
    label: "Reviewer",
    description: "Student or mentor reviewing the programme",
  },
  {
    key: "speakers",
    label: "Orators / Speakers Lineup",
    description: "List of participating orators & speakers",
  },
  {
    key: "motivator",
    label: "Motivator",
    description: "Student delivering the motivational segment",
  },
  {
    key: "qTalk",
    label: "Q-Talk",
    description: "Student presenting the Q-Talk segment",
  },
  {
    key: "debaters",
    label: "Debaters",
    description: "Students participating in the debate segment",
  },
  {
    key: "singers",
    label: "Singers",
    description: "Students performing songs / nasheed",
  },
  {
    key: "footerNote",
    label: "Association Footer",
    description: "Bottom notice text for parents and students",
  },
];

function getStudent(id: string) {
  return INITIAL_STUDENTS.find((s) => s.id === id) ?? INITIAL_STUDENTS[0];
}

function makeRole(
  id: string,
  role: string,
  studentId: string,
  speechTitle?: string
): ProgrammeRoleAssignment {
  const st = getStudent(studentId);
  return {
    id,
    role,
    studentId: st.id,
    studentName: st.name,
    className: st.className,
    teamId: st.teamId,
    speechTitle,
  };
}

export const INITIAL_PROGRAMME_DETAILS: ProgrammeDetailRecord[] = [
  {
    id: "cal-25",
    sequenceNo: 25,
    date: "2026-12-08",
    dateDisplay: formatTuesdayDisplay("2026-12-08"),
    meetingTime: "Tuesday · 4:00 PM",
    venue: "Main Samajam Hall",
    type: "team",
    teamId: "team-haritha",
    title: "Team Haritha Main Programme",
    topic: "പ്രകൃതിയും മനുഷ്യനും (Nature & Us)",
    status: "planned",
    posterReady: true,
    attendanceLabel: "Scheduled · 18 active students",
    notes:
      "Malayalam theme opening followed by 3 student speeches and eco-pledge skit.",
    roles: [
      makeRole("r-25-1", "Inaugurator", "st-1"),
      makeRole("r-25-2", "Chair", "st-5"),
      makeRole("r-25-3", "Anchor", "st-9"),
      makeRole(
        "r-25-4",
        "Speaker",
        "st-13",
        "മരങ്ങളും നമ്മുടെ ഭാവിയും (Trees & Future)"
      ),
      makeRole(
        "r-25-5",
        "Speaker",
        "st-17",
        "Plastic-Free School Campus"
      ),
      makeRole("r-25-6", "Setup", "st-1"),
    ],
  },
  {
    id: "cal-26",
    sequenceNo: 26,
    date: "2026-12-15",
    dateDisplay: formatTuesdayDisplay("2026-12-15"),
    meetingTime: "Tuesday · 4:00 PM",
    venue: "Main Samajam Hall",
    type: "general",
    title: "General Group Samajam #26",
    topic: "Weekly Student Assembly & Speeches",
    status: "planned",
    posterReady: true,
    attendanceLabel: "Scheduled · All 4 teams",
    notes: "General assembly rotation with cross-team speech showcase.",
    roles: [
      makeRole("r-26-1", "Inaugurator", "st-4"),
      makeRole("r-26-2", "Chair", "st-10"),
      makeRole("r-26-3", "Anchor", "st-2"),
      makeRole(
        "r-26-4",
        "Speaker",
        "st-8",
        "Good Habits Start Young"
      ),
    ],
  },
  {
    id: "cal-28",
    sequenceNo: 28,
    date: "2026-12-29",
    dateDisplay: formatTuesdayDisplay("2026-12-29"),
    meetingTime: "Tuesday · 4:00 PM",
    venue: "Main Samajam Hall",
    type: "team",
    teamId: "team-neela",
    title: "Team Neela Main Programme",
    topic: "Clean Campus, Bright Future",
    status: "planned",
    posterReady: true,
    attendanceLabel: "Scheduled · Team Neela",
    notes: "Quiz segment + science demonstration after student speeches.",
    roles: [
      makeRole("r-28-1", "Inaugurator", "st-2"),
      makeRole("r-28-2", "Chair", "st-10"),
      makeRole("r-28-3", "Anchor", "st-14"),
      makeRole(
        "r-28-4",
        "Speaker",
        "st-6",
        "Smart Habits for Clean Classrooms"
      ),
      makeRole("r-28-5", "Vote of Thanks", "st-14"),
    ],
  },
  {
    id: "cal-31",
    sequenceNo: 31,
    date: "2027-01-19",
    dateDisplay: formatTuesdayDisplay("2027-01-19"),
    meetingTime: "Tuesday · 4:00 PM",
    venue: "Auditorium Block B",
    type: "team",
    teamId: "team-surya",
    title: "Team Surya Main Programme",
    topic: "ശാസ്ത്രവും സമൂഹവും (Science & Society)",
    status: "planned",
    posterReady: false,
    attendanceLabel: "Preparation stage",
    notes: "Shortlist Class 6 & Class 8 science talks before Jan 12.",
    roles: [
      makeRole("r-31-1", "Inaugurator", "st-15"),
      makeRole("r-31-2", "Chair", "st-3"),
      makeRole("r-31-3", "Anchor", "st-7"),
      makeRole(
        "r-31-4",
        "Speaker",
        "st-11",
        "Curiosity Behind Everyday Inventions"
      ),
    ],
  },
  {
    id: "cal-24",
    sequenceNo: 24,
    date: "2026-12-01",
    dateDisplay: formatTuesdayDisplay("2026-12-01"),
    meetingTime: "Tuesday · 4:00 PM",
    venue: "Main Samajam Hall",
    type: "general",
    title: "General Group Samajam #24",
    topic: "Reading Habit & Storytelling",
    status: "done",
    posterReady: true,
    attendanceLabel: "16/18 attended (88.9%)",
    notes: "Highest attendance of the cycle. Storytelling session well received.",
    roles: [
      makeRole("r-24-1", "Inaugurator", "st-2"),
      makeRole("r-24-2", "Chair", "st-1"),
      makeRole("r-24-3", "Anchor", "st-12"),
      makeRole("r-24-4", "Speaker", "st-16", "Books That Changed My Week"),
      makeRole("r-24-5", "Speaker", "st-4", "വായനയുടെ ലോകം (World of Reading)"),
      makeRole("r-24-6", "Vote of Thanks", "st-8"),
    ],
  },
  {
    id: "cal-23",
    sequenceNo: 23,
    date: "2026-11-24",
    dateDisplay: formatTuesdayDisplay("2026-11-24"),
    meetingTime: "Tuesday · 4:00 PM",
    venue: "Main Samajam Hall",
    type: "team",
    teamId: "team-aruna",
    title: "Team Aruna Main Programme",
    topic: "നമ്മുടെ ഭാഷ നമ്മുടെ അഭിമാനം",
    status: "done",
    posterReady: true,
    attendanceLabel: "15/18 attended (83.3%)",
    notes: "Full Malayalam programme with bilingual poster archived.",
    roles: [
      makeRole("r-23-1", "Inaugurator", "st-4"),
      makeRole("r-23-2", "Chair", "st-8"),
      makeRole("r-23-3", "Anchor", "st-12"),
      makeRole("r-23-4", "Speaker", "st-16", "മലയാള കവിതയും സംസ്കാരവും"),
      makeRole("r-23-5", "Speaker", "st-18", "Storytelling in Mother Tongue"),
      makeRole("r-23-6", "Setup", "st-4"),
    ],
  },
];

export const INITIAL_POSTER_TEMPLATES: PosterTemplate[] = [
  {
    id: "tpl-official-programme",
    name: "Official Programme Sheet (/posters/programme.png)",
    type: "general",
    description:
      "Official Samajam 4:5 maroon programme template with Qira'ath, Welcome Speech, Inauguration, Anchor, Reviewer, Orators, Motivator, Q-Talk, Debaters, Singers, and Topic.",
    aspectRatio: "4:5",
    layoutMode: "programme-sheet",
    gradientId: "aruna",
    backgroundImageUrl: "/posters/programme.png",
    isDefault: true,
    usageCount: 38,
    enabledFields: [
      "qiraath",
      "welcomeSpeech",
      "inaugurator",
      "anchor",
      "reviewer",
      "speakers",
      "motivator",
      "qTalk",
      "debaters",
      "singers",
      "topic",
    ],
  },
];

export function getGradientById(id: string): PosterGradientPreset {
  return (
    POSTER_GRADIENT_PRESETS.find((g) => g.id === id) ??
    POSTER_GRADIENT_PRESETS[0]
  );
}

export interface BuildPosterDraftOptions {
  filterTeamId?: string;
  teams?: { id: string; name: string; shortName?: string }[];
  associationName?: string;
}

function cleanStudentName(name: string): string {
  return name.split(" (")[0].trim();
}

export function buildPosterDraftFromProgramme(
  prog: ProgrammeDetailRecord,
  options?: BuildPosterDraftOptions
): PosterDraftData {
  const filterTeamId =
    options?.filterTeamId && options.filterTeamId !== "all"
      ? options.filterTeamId
      : undefined;

  const scopedRoles = filterTeamId
    ? prog.roles.filter((r) => r.teamId === filterTeamId)
    : prog.roles;

  const findFirstRole = (...aliases: string[]) =>
    scopedRoles.find((r) =>
      aliases.some((a) => r.role.toLowerCase().includes(a.toLowerCase()))
    );

  const findAllRoles = (...aliases: string[]) =>
    scopedRoles.filter((r) =>
      aliases.some((a) => r.role.toLowerCase().includes(a.toLowerCase()))
    );

  const speakersList = findAllRoles("orator", "speaker", "speech").map((r) =>
    r.speechTitle
      ? `${cleanStudentName(r.studentName)} — ${r.speechTitle}`
      : cleanStudentName(r.studentName)
  );

  const debatersList = findAllRoles("debater", "debate").map((r) =>
    cleanStudentName(r.studentName)
  );

  const singersList = findAllRoles("singer", "song", "nasheed").map((r) =>
    cleanStudentName(r.studentName)
  );

  const effectiveTeamId = filterTeamId ?? prog.teamId;
  const teamObj = effectiveTeamId
    ? options?.teams?.find((t) => t.id === effectiveTeamId) ??
      CALENDAR_TEAMS.find((t) => t.id === effectiveTeamId)
    : undefined;

  const teamName = teamObj?.name;

  return {
    associationName: options?.associationName || "KUTTIKAL SAMAJAM",
    programmeTitle: prog.title,
    subtitleBadge: teamName
      ? `${teamName.toUpperCase()} · SLOT #${prog.sequenceNo}`
      : `TUESDAY SAMAJAM · SLOT #${prog.sequenceNo}`,
    teamName,
    dateDisplay: prog.dateDisplay,
    dateIso: prog.date,
    timeLabel: prog.meetingTime,
    venue: prog.venue,
    topic: prog.topic,
    qiraath: cleanStudentName(
      findFirstRole("qira'ath", "qiraath", "qirath", "prayer")?.studentName ?? ""
    ),
    welcomeSpeech: cleanStudentName(
      findFirstRole("welcome speech", "welcome")?.studentName ?? ""
    ),
    inaugurator: cleanStudentName(
      findFirstRole("inaugurator", "inauguration")?.studentName ?? ""
    ),
    chair: cleanStudentName(
      findFirstRole("chair", "chairperson")?.studentName ?? ""
    ),
    anchor: cleanStudentName(
      findFirstRole("anchor", "compere")?.studentName ?? ""
    ),
    reviewer: cleanStudentName(
      findFirstRole("reviewer", "review", "chair")?.studentName ?? ""
    ),
    speakers: speakersList,
    motivator: cleanStudentName(
      findFirstRole("motivator", "motivation")?.studentName ?? ""
    ),
    qTalk: cleanStudentName(
      findFirstRole("q-talk", "qtalk", "q talk")?.studentName ?? ""
    ),
    debaters: debatersList,
    singers: singersList,
    footerNote: "All students are requested to be seated by 3:50 PM",
  };
}
