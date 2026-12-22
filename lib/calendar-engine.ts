export type CalendarEventType = "general" | "team" | "special";

export type CalendarEventStatus = "planned" | "done" | "postponed" | "cancelled";

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD (Tuesday)
  type: CalendarEventType;
  teamId?: string;
  title: string;
  topic: string;
  status: CalendarEventStatus;
  sequenceNo: number;
  rolesCount: number;
  posterReady: boolean;
  attendanceCount?: number;
  note?: string;
}

export interface ShiftPreviewRow {
  eventId: string;
  title: string;
  type: CalendarEventType;
  teamId?: string;
  oldDate: string;
  newDate: string;
  changeNote: string;
}

export interface TeamCycleInfo {
  id: string;
  name: string;
  shortName: string;
  dotClass: string;
  colorHex?: string;
  rotationOrder: number;
}

export const CALENDAR_TEAMS: TeamCycleInfo[] = [
  {
    id: "team-haritha",
    name: "Team Haritha",
    shortName: "Haritha",
    dotClass: "bg-emerald-500",
    rotationOrder: 1,
  },
  {
    id: "team-neela",
    name: "Team Neela",
    shortName: "Neela",
    dotClass: "bg-sky-500",
    rotationOrder: 2,
  },
  {
    id: "team-surya",
    name: "Team Surya",
    shortName: "Surya",
    dotClass: "bg-amber-500",
    rotationOrder: 3,
  },
  {
    id: "team-aruna",
    name: "Team Aruna",
    shortName: "Aruna",
    dotClass: "bg-rose-500",
    rotationOrder: 4,
  },
];

const MONTHS_SHORT = [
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
];

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function parseISODateUTC(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

export function toISODateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODateUTC(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODateUTC(d);
}

export function isTuesdayISO(iso: string): boolean {
  return parseISODateUTC(iso).getUTCDay() === 2;
}

export function nextOrSameTuesdayISO(iso: string): string {
  const d = parseISODateUTC(iso);
  const diff = (2 - d.getUTCDay() + 7) % 7;
  d.setUTCDate(d.getUTCDate() + diff);
  return toISODateUTC(d);
}

export function formatTuesdayDisplay(iso: string): string {
  if (!iso || iso === "New") return iso;
  const d = parseISODateUTC(iso);
  return `${WEEKDAYS_SHORT[d.getUTCDay()]}, ${d.getUTCDate()} ${
    MONTHS_SHORT[d.getUTCMonth()]
  } ${d.getUTCFullYear()}`;
}

export const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: "cal-21",
    date: "2026-11-10",
    type: "general",
    title: "General Group Samajam #21",
    topic: "Kindness & Community Living",
    status: "done",
    sequenceNo: 21,
    rolesCount: 6,
    posterReady: true,
    attendanceCount: 122,
  },
  {
    id: "cal-22",
    date: "2026-11-17",
    type: "general",
    title: "General Group Samajam #22",
    topic: "Science & Curiosity Speeches",
    status: "done",
    sequenceNo: 22,
    rolesCount: 6,
    posterReady: true,
    attendanceCount: 125,
  },
  {
    id: "cal-23",
    date: "2026-11-24",
    type: "team",
    teamId: "team-aruna",
    title: "Team Aruna Main Programme",
    topic: "നമ്മുടെ ഭാഷ നമ്മുടെ അഭിമാനം",
    status: "done",
    sequenceNo: 23,
    rolesCount: 7,
    posterReady: true,
    attendanceCount: 128,
  },
  {
    id: "cal-24",
    date: "2026-12-01",
    type: "general",
    title: "General Group Samajam #24",
    topic: "Reading Habit & Storytelling",
    status: "done",
    sequenceNo: 24,
    rolesCount: 6,
    posterReady: true,
    attendanceCount: 130,
  },
  {
    id: "cal-25",
    date: "2026-12-08",
    type: "team",
    teamId: "team-haritha",
    title: "Team Haritha Main Programme",
    topic: "പ്രകൃതിയും മനുഷ്യനും (Nature & Us)",
    status: "planned",
    sequenceNo: 25,
    rolesCount: 6,
    posterReady: true,
  },
  {
    id: "cal-26",
    date: "2026-12-15",
    type: "general",
    title: "General Group Samajam #26",
    topic: "Weekly Student Assembly & Speeches",
    status: "planned",
    sequenceNo: 26,
    rolesCount: 4,
    posterReady: true,
  },
  {
    id: "cal-27",
    date: "2026-12-22",
    type: "general",
    title: "General Group Samajam #27",
    topic: "Year-End Reflections & Poetry",
    status: "planned",
    sequenceNo: 27,
    rolesCount: 3,
    posterReady: false,
  },
  {
    id: "cal-28",
    date: "2026-12-29",
    type: "team",
    teamId: "team-neela",
    title: "Team Neela Main Programme",
    topic: "Clean Campus, Bright Future",
    status: "planned",
    sequenceNo: 28,
    rolesCount: 5,
    posterReady: true,
  },
  {
    id: "cal-29",
    date: "2027-01-05",
    type: "general",
    title: "General Group Samajam #29",
    topic: "New Year Goals & Discipline",
    status: "planned",
    sequenceNo: 29,
    rolesCount: 2,
    posterReady: false,
  },
  {
    id: "cal-30",
    date: "2027-01-12",
    type: "general",
    title: "General Group Samajam #30",
    topic: "Healthy Living & Sportsmanship",
    status: "planned",
    sequenceNo: 30,
    rolesCount: 2,
    posterReady: false,
  },
  {
    id: "cal-31",
    date: "2027-01-19",
    type: "team",
    teamId: "team-surya",
    title: "Team Surya Main Programme",
    topic: "ശാസ്ത്രവും സമൂഹവും (Science & Society)",
    status: "planned",
    sequenceNo: 31,
    rolesCount: 4,
    posterReady: false,
  },
  {
    id: "cal-32",
    date: "2027-01-26",
    type: "general",
    title: "General Group Samajam #32",
    topic: "Republic Day Reflections",
    status: "planned",
    sequenceNo: 32,
    rolesCount: 2,
    posterReady: false,
  },
];

export function generateDefaultSchedule({
  startDate,
  weeks,
  generalWeeksPerCycle,
  teams,
  startSequenceNo = 1,
  initialTeamIndex = 0,
}: {
  startDate: string;
  weeks: number;
  generalWeeksPerCycle: number;
  teams: TeamCycleInfo[];
  startSequenceNo?: number;
  initialTeamIndex?: number;
}): CalendarEvent[] {
  const sortedTeams = [...teams].sort(
    (a, b) => a.rotationOrder - b.rotationOrder
  );
  const safeGeneralWeeks = Math.max(1, generalWeeksPerCycle);
  const cycleLen = safeGeneralWeeks + 1;
  let cursorDate = nextOrSameTuesdayISO(startDate);
  let seq = startSequenceNo;
  let teamIdx = initialTeamIndex;

  const result: CalendarEvent[] = [];
  for (let i = 0; i < weeks; i++) {
    const posInCycle = i % cycleLen;
    const isGeneral = posInCycle < safeGeneralWeeks || sortedTeams.length === 0;

    if (isGeneral) {
      result.push({
        id: `cal-gen-${cursorDate}-${seq}`,
        date: cursorDate,
        type: "general",
        title: `General Group Samajam #${seq}`,
        topic: "Weekly Student Assembly & Speeches",
        status: "planned",
        sequenceNo: seq,
        rolesCount: 0,
        posterReady: false,
      });
    } else {
      const team = sortedTeams[teamIdx % sortedTeams.length];
      teamIdx += 1;
      result.push({
        id: `cal-team-${cursorDate}-${seq}`,
        date: cursorDate,
        type: "team",
        teamId: team.id,
        title: `${team.name} Main Programme`,
        topic: `${team.shortName} Cultural & Speech Showcase`,
        status: "planned",
        sequenceNo: seq,
        rolesCount: 0,
        posterReady: false,
      });
    }

    seq += 1;
    cursorDate = addDaysISO(cursorDate, 7);
  }

  return result;
}

export function previewEditSlot(
  events: CalendarEvent[],
  eventId: string,
  updates: {
    type: CalendarEventType;
    teamId?: string;
    title: string;
    topic: string;
  },
  continueRotation: boolean,
  teams: TeamCycleInfo[]
): { nextEvents: CalendarEvent[]; preview: ShiftPreviewRow[] } {
  const sortedTeams = [...teams].sort(
    (a, b) => a.rotationOrder - b.rotationOrder
  );
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const idx = sorted.findIndex((e) => e.id === eventId);
  if (idx === -1) return { nextEvents: events, preview: [] };

  const target = sorted[idx];
  const nextEvents = sorted.map((e) => ({ ...e }));

  nextEvents[idx] = {
    ...target,
    type: updates.type,
    teamId: updates.type === "team" ? updates.teamId : undefined,
    title: updates.title.trim() || target.title,
    topic: updates.topic.trim(),
  };

  const preview: ShiftPreviewRow[] = [
    {
      eventId: target.id,
      title: nextEvents[idx].title,
      type: nextEvents[idx].type,
      teamId: nextEvents[idx].teamId,
      oldDate: target.date,
      newDate: target.date,
      changeNote: `Slot updated (${target.type} → ${updates.type})`,
    },
  ];

  if (
    continueRotation &&
    updates.type === "team" &&
    updates.teamId &&
    sortedTeams.length > 0
  ) {
    const startTeamPos = Math.max(
      0,
      sortedTeams.findIndex((t) => t.id === updates.teamId)
    );
    let offset = 1;
    for (let i = idx + 1; i < nextEvents.length; i++) {
      const ev = nextEvents[i];
      if (ev.status === "planned" && ev.type === "team") {
        const nextTeam =
          sortedTeams[(startTeamPos + offset) % sortedTeams.length];
        if (ev.teamId !== nextTeam.id) {
          const prevTeamName =
            sortedTeams.find((t) => t.id === ev.teamId)?.shortName ?? "—";
          nextEvents[i] = {
            ...ev,
            teamId: nextTeam.id,
            title: `${nextTeam.name} Main Programme`,
          };
          preview.push({
            eventId: ev.id,
            title: nextEvents[i].title,
            type: ev.type,
            teamId: nextTeam.id,
            oldDate: ev.date,
            newDate: ev.date,
            changeNote: `Rotation updated (${prevTeamName} → ${nextTeam.shortName})`,
          });
        }
        offset += 1;
      }
    }
  }

  return { nextEvents, preview };
}

export function previewPostponeOrCancel(
  events: CalendarEvent[],
  eventId: string,
  action: "postponed" | "cancelled",
  reason: string
): { nextEvents: CalendarEvent[]; preview: ShiftPreviewRow[] } {
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const idx = sorted.findIndex((e) => e.id === eventId);
  if (idx === -1) return { nextEvents: events, preview: [] };

  const target = sorted[idx];
  const nextEvents: CalendarEvent[] = sorted.slice(0, idx);
  const preview: ShiftPreviewRow[] = [];

  // Keep a holiday/postponed marker on the original Tuesday date
  nextEvents.push({
    id: `cal-${action}-${target.date}-${Date.now()}`,
    date: target.date,
    type: target.type,
    teamId: target.teamId,
    title:
      action === "postponed"
        ? `Postponed (${reason || "Holiday"})`
        : `Cancelled (${reason || "Holiday"})`,
    topic: `Programme "${target.title}" shifted forward +1 week`,
    status: action,
    sequenceNo: target.sequenceNo,
    rolesCount: 0,
    posterReady: false,
    note: reason || "Holiday",
  });

  // Shift the target programme (preserving its exact id, roles, attendance & poster)
  // and every subsequent planned programme forward by +7 days
  let cursorDate = addDaysISO(target.date, 7);
  const occupiedDates = new Set(nextEvents.map((e) => e.date));

  for (let i = idx; i < sorted.length; i++) {
    const ev = sorted[i];
    if (i > idx && ev.status !== "planned") {
      nextEvents.push(ev);
      occupiedDates.add(ev.date);
      continue;
    }

    while (occupiedDates.has(cursorDate)) {
      cursorDate = addDaysISO(cursorDate, 7);
    }

    const assignedDate = cursorDate;
    occupiedDates.add(assignedDate);
    cursorDate = addDaysISO(assignedDate, 7);

    nextEvents.push({
      ...ev,
      date: assignedDate,
      status: "planned",
    });

    preview.push({
      eventId: ev.id,
      title: ev.title,
      type: ev.type,
      teamId: ev.teamId,
      oldDate: ev.date,
      newDate: assignedDate,
      changeNote:
        i === idx
          ? `Moved forward (${action === "postponed" ? "Postponed" : "Cancelled"})`
          : "Shifted +1 week (rotation preserved)",
    });
  }

  nextEvents.sort((a, b) => a.date.localeCompare(b.date));
  return { nextEvents, preview };
}

export function previewInsertSpecial(
  events: CalendarEvent[],
  targetEventId: string,
  specialTitle: string,
  specialTopic: string,
  specialTeamId?: string
): { nextEvents: CalendarEvent[]; preview: ShiftPreviewRow[] } {
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const idx = sorted.findIndex((e) => e.id === targetEventId);
  if (idx === -1) return { nextEvents: events, preview: [] };

  const target = sorted[idx];
  const specialEvent: CalendarEvent = {
    id: `cal-special-${target.date}-${Date.now()}`,
    date: target.date,
    type: "special",
    teamId: specialTeamId || undefined,
    title: specialTitle.trim() || "Special Samajam Programme",
    topic: specialTopic.trim() || "Special Theme Session",
    status: "planned",
    sequenceNo: target.sequenceNo,
    rolesCount: 0,
    posterReady: false,
  };

  const preview: ShiftPreviewRow[] = [
    {
      eventId: specialEvent.id,
      title: specialEvent.title,
      type: "special",
      teamId: specialEvent.teamId,
      oldDate: "New",
      newDate: target.date,
      changeNote: "Inserted special programme",
    },
  ];

  const nextEvents: CalendarEvent[] = [...sorted.slice(0, idx), specialEvent];
  const occupiedDates = new Set(nextEvents.map((e) => e.date));
  let cursorDate = addDaysISO(target.date, 7);

  for (let i = idx; i < sorted.length; i++) {
    const ev = sorted[i];
    if (ev.status !== "planned") {
      nextEvents.push(ev);
      occupiedDates.add(ev.date);
      continue;
    }

    while (occupiedDates.has(cursorDate)) {
      cursorDate = addDaysISO(cursorDate, 7);
    }

    const assignedDate = cursorDate;
    occupiedDates.add(assignedDate);
    cursorDate = addDaysISO(assignedDate, 7);

    nextEvents.push({
      ...ev,
      date: assignedDate,
      sequenceNo: ev.sequenceNo + 1,
    });

    preview.push({
      eventId: ev.id,
      title: ev.title,
      type: ev.type,
      teamId: ev.teamId,
      oldDate: ev.date,
      newDate: assignedDate,
      changeNote:
        i === idx
          ? "Displaced by special (+1 week)"
          : "Shifted +1 week (rotation preserved)",
    });
  }

  nextEvents.sort((a, b) => a.date.localeCompare(b.date));
  return { nextEvents, preview };
}
