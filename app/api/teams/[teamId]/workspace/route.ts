import { NextResponse } from "next/server";
import type {
  AttendanceRecord,
  AttendanceStatus,
  PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import type {
  ProgrammeDetailRecord,
  ProgrammeRoleAssignment,
} from "@/lib/programmes-posters-data";
import { isAdminUser } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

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

function formatDateDisplay(iso: string): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const [y, m, d] = parts;
  return `${MONTHS[(m ?? 1) - 1] ?? "Dec"} ${String(d).padStart(2, "0")}, ${y}`;
}

function formatDateShort(iso: string): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const [, m, d] = parts;
  return `${MONTHS[(m ?? 1) - 1] ?? "Dec"} ${String(d).padStart(2, "0")}`;
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!(await isAdminUser(supabase, user.email))) {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { supabase };
}

interface ProgrammeRoleRow {
  id: string;
  role: string;
  student_id: string | null;
  student_name: string;
  class_name: string;
  team_id: string | null;
  speech_title: string | null;
}

interface ProgrammeRow {
  id: string;
  sequence_no: number;
  date: string;
  date_display: string;
  meeting_time: string;
  venue: string;
  type: "general" | "team" | "special";
  team_id: string | null;
  title: string;
  topic: string;
  status: "planned" | "done";
  poster_done: boolean;
  programme_roles?: ProgrammeRoleRow[];
}

interface AttendanceRecordRow {
  student_id: string;
  status: AttendanceStatus;
  note: string | null;
  marked_by: string;
  marked_at: string;
}

interface AttendanceSessionRow {
  id: string;
  date: string;
  date_short: string;
  date_display: string;
  sequence_no: number;
  type: "general" | "team" | "special";
  team_id: string | null;
  title: string;
  topic: string;
  submitted_by_count: number;
  attendance_records?: AttendanceRecordRow[];
}

function mapProgramme(row: ProgrammeRow): ProgrammeDetailRecord {
  const roles: ProgrammeRoleAssignment[] = (row.programme_roles ?? []).map(
    (r) => ({
      id: r.id,
      role: r.role,
      studentId: r.student_id ?? "",
      studentName: r.student_name,
      className: r.class_name,
      teamId: r.team_id ?? "",
      speechTitle: r.speech_title ?? undefined,
    })
  );

  return {
    id: row.id,
    sequenceNo: row.sequence_no,
    date: row.date,
    dateDisplay: row.date_display || formatDateDisplay(row.date),
    meetingTime: row.meeting_time,
    venue: row.venue,
    type: row.type,
    teamId: row.team_id ?? undefined,
    title: row.title,
    topic: row.topic,
    status: row.status,
    posterReady: row.poster_done,
    attendanceLabel: row.status === "done" ? "Recorded" : "Upcoming",
    notes: row.topic,
    roles,
  };
}

function mapSession(row: AttendanceSessionRow): PassedSamajamSession {
  const records: AttendanceRecord[] = (row.attendance_records ?? []).map(
    (r) => ({
      studentId: r.student_id,
      status: r.status,
      note: r.note ?? undefined,
      markedBy: r.marked_by,
      markedAt: r.marked_at,
    })
  );

  return {
    id: row.id,
    date: row.date,
    dateShort: row.date_short || formatDateShort(row.date),
    dateDisplay: row.date_display || formatDateDisplay(row.date),
    sequenceNo: row.sequence_no,
    type: row.type,
    teamId: row.team_id ?? undefined,
    title: row.title,
    topic: row.topic,
    submittedByCount: row.submitted_by_count,
    records,
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { teamId } = await context.params;

  const [programmesRes, sessionsRes] = await Promise.all([
    auth.supabase
      .from("programmes")
      .select(
        "id, sequence_no, date, date_display, meeting_time, venue, type, team_id, title, topic, status, poster_done, programme_roles(id, role, student_id, student_name, class_name, team_id, speech_title)"
      )
      .order("date", { ascending: true }),
    auth.supabase
      .from("attendance_sessions")
      .select(
        "id, date, date_short, date_display, sequence_no, type, team_id, title, topic, submitted_by_count, attendance_records(student_id, status, note, marked_by, marked_at)"
      )
      .order("sequence_no", { ascending: true }),
  ]);

  if (programmesRes.error) {
    return NextResponse.json(
      { error: programmesRes.error.message },
      { status: 500 }
    );
  }
  if (sessionsRes.error) {
    return NextResponse.json(
      { error: sessionsRes.error.message },
      { status: 500 }
    );
  }

  const allProgrammes = ((programmesRes.data ?? []) as ProgrammeRow[]).map(
    mapProgramme
  );
  const teamProgrammes = allProgrammes.filter(
    (p) => p.teamId === teamId || p.roles.some((r) => r.teamId === teamId)
  );
  const sessions = ((sessionsRes.data ?? []) as AttendanceSessionRow[]).map(
    mapSession
  );

  return NextResponse.json(
    { programmes: teamProgrammes, sessions },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ teamId: string }> }
) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { teamId } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.action === "create_programme") {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const date =
      typeof body.date === "string" && body.date.trim()
        ? body.date.trim()
        : new Date().toISOString().slice(0, 10);
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const venue =
      (typeof body.venue === "string" && body.venue.trim()) ||
      "Main Samajam Hall";
    const meetingTime =
      (typeof body.meetingTime === "string" && body.meetingTime.trim()) ||
      "02:30 PM";
    const type =
      body.type === "general" || body.type === "special" ? body.type : "team";

    if (!title) {
      return NextResponse.json(
        { error: "Programme title is required" },
        { status: 400 }
      );
    }

    const { count } = await auth.supabase
      .from("programmes")
      .select("id", { count: "exact", head: true });

    const { data, error } = await auth.supabase
      .from("programmes")
      .insert({
        sequence_no: (count ?? 0) + 1,
        date,
        date_display: formatDateDisplay(date),
        meeting_time: meetingTime,
        venue,
        type,
        team_id: type === "team" ? teamId : null,
        title,
        topic,
        status: "planned",
        poster_done: false,
      })
      .select(
        "id, sequence_no, date, date_display, meeting_time, venue, type, team_id, title, topic, status, poster_done"
      )
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { programme: mapProgramme({ ...(data as ProgrammeRow), programme_roles: [] }) },
      { status: 201 }
    );
  }

  if (body.action === "create_session") {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const date =
      typeof body.date === "string" && body.date.trim()
        ? body.date.trim()
        : new Date().toISOString().slice(0, 10);
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const records = Array.isArray(body.records)
      ? (body.records as { studentId: string; status: AttendanceStatus }[])
      : [];

    if (!title) {
      return NextResponse.json(
        { error: "Session title is required" },
        { status: 400 }
      );
    }

    const { count } = await auth.supabase
      .from("attendance_sessions")
      .select("id", { count: "exact", head: true });

    const { data: sessionData, error: sessionError } = await auth.supabase
      .from("attendance_sessions")
      .insert({
        date,
        date_short: formatDateShort(date),
        date_display: formatDateDisplay(date),
        sequence_no: (count ?? 0) + 1,
        type: "team",
        team_id: teamId,
        title,
        topic,
        submitted_by_count: records.length,
      })
      .select(
        "id, date, date_short, date_display, sequence_no, type, team_id, title, topic, submitted_by_count"
      )
      .single();

    if (sessionError) {
      return NextResponse.json(
        { error: sessionError.message },
        { status: 500 }
      );
    }

    let insertedRecords: AttendanceRecordRow[] = [];
    if (records.length > 0) {
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const { data: recData, error: recError } = await auth.supabase
        .from("attendance_records")
        .insert(
          records.map((r) => ({
            session_id: sessionData.id,
            student_id: r.studentId,
            status: r.status,
            marked_by: "Admin",
            marked_at: nowLabel,
          }))
        )
        .select("student_id, status, note, marked_by, marked_at");

      if (recError) {
        return NextResponse.json({ error: recError.message }, { status: 500 });
      }
      insertedRecords = (recData ?? []) as AttendanceRecordRow[];
    }

    return NextResponse.json(
      {
        session: mapSession({
          ...(sessionData as AttendanceSessionRow),
          attendance_records: insertedRecords,
        }),
      },
      { status: 201 }
    );
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
