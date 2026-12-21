import { NextResponse } from "next/server";
import {
  isAttendedStatus,
  type AttendanceRecord,
  type AttendanceStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

interface SessionRow {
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
}

interface RecordRow {
  id: string;
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  note: string | null;
  marked_by: string;
  marked_at: string;
}

async function requireActor() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  const resolved = await resolveUserRole(supabase, user.email);
  if (resolved.kind === "unauthorized") {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return {
    supabase,
    user,
    role: resolved.kind,
    leader: resolved.kind === "leader" ? resolved.leader : null,
  };
}

async function syncStudentAttendanceStats(
  supabase: Awaited<ReturnType<typeof createClient>>,
  studentIds: string[]
) {
  if (studentIds.length === 0) return;

  const { data: allRecs } = await supabase
    .from("attendance_records")
    .select("student_id, status")
    .in("student_id", studentIds);

  const statsMap = new Map<string, { present: number; total: number }>();
  for (const id of studentIds) {
    statsMap.set(id, { present: 0, total: 0 });
  }
  for (const r of allRecs ?? []) {
    const sid = String(r.student_id);
    const entry = statsMap.get(sid);
    if (!entry) continue;
    entry.total += 1;
    if (isAttendedStatus(r.status as AttendanceStatus)) {
      entry.present += 1;
    }
  }

  await Promise.all(
    Array.from(statsMap.entries()).map(([sid, st]) => {
      const pct = st.total > 0 ? Math.round((st.present / st.total) * 100) : 100;
      return supabase
        .from("students")
        .update({
          days_present: st.present,
          total_days: st.total,
          attendance_pct: pct,
        })
        .eq("id", sid);
    })
  );
}

export async function GET() {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const [sessionsRes, recordsRes] = await Promise.all([
    auth.supabase
      .from("attendance_sessions")
      .select(
        "id, date, date_short, date_display, sequence_no, type, team_id, title, topic, submitted_by_count"
      )
      .order("sequence_no", { ascending: true }),
    auth.supabase
      .from("attendance_records")
      .select("id, session_id, student_id, status, note, marked_by, marked_at"),
  ]);

  if (sessionsRes.error) {
    return NextResponse.json(
      { error: sessionsRes.error.message },
      { status: 500 }
    );
  }
  if (recordsRes.error) {
    return NextResponse.json(
      { error: recordsRes.error.message },
      { status: 500 }
    );
  }

  const recordsBySession = new Map<string, AttendanceRecord[]>();
  for (const r of (recordsRes.data ?? []) as RecordRow[]) {
    const list = recordsBySession.get(r.session_id) ?? [];
    list.push({
      studentId: r.student_id,
      status: r.status,
      note: r.note ?? undefined,
      markedBy: r.marked_by,
      markedAt: r.marked_at,
    });
    recordsBySession.set(r.session_id, list);
  }

  const sessions: PassedSamajamSession[] = (
    (sessionsRes.data ?? []) as SessionRow[]
  ).map((s) => ({
    id: s.id,
    date: s.date,
    dateShort: s.date_short,
    dateDisplay: s.date_display,
    sequenceNo: s.sequence_no,
    type: s.type,
    teamId: s.team_id ?? undefined,
    title: s.title,
    topic: s.topic,
    submittedByCount: s.submitted_by_count,
    records: recordsBySession.get(s.id) ?? [],
  }));

  return NextResponse.json(
    { sessions },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  const status = body.status as AttendanceStatus;
  const note =
    typeof body.note === "string" && body.note.trim() ? body.note.trim() : null;

  if (
    !sessionId ||
    (status !== "present" &&
      status !== "late" &&
      status !== "excused" &&
      status !== "absent")
  ) {
    return NextResponse.json(
      { error: "sessionId and valid status are required" },
      { status: 400 }
    );
  }

  const markedBy =
    auth.role === "admin"
      ? "Main Admin"
      : auth.leader?.name ?? "Team Leader";
  const markedAt = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  const targetStudentIds: string[] = Array.isArray(body.studentIds)
    ? body.studentIds.filter((x: unknown): x is string => typeof x === "string")
    : typeof body.studentId === "string" && body.studentId
      ? [body.studentId]
      : [];

  if (targetStudentIds.length === 0) {
    return NextResponse.json(
      { error: "studentId or studentIds is required" },
      { status: 400 }
    );
  }

  if (auth.role === "leader") {
    const teamId = auth.leader?.teamId;
    if (!teamId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { data: studentRows } = await auth.supabase
      .from("students")
      .select("id, team_id")
      .in("id", targetStudentIds);
    const allOwned =
      (studentRows ?? []).length === targetStudentIds.length &&
      (studentRows ?? []).every((s) => s.team_id === teamId);
    if (!allOwned) {
      return NextResponse.json(
        { error: "You can only update attendance for your own team" },
        { status: 403 }
      );
    }
  }

  const { data: existingRows } = await auth.supabase
    .from("attendance_records")
    .select("id, student_id")
    .eq("session_id", sessionId)
    .in("student_id", targetStudentIds);

  const existingByStudent = new Map<string, string>(
    (existingRows ?? []).map((r) => [String(r.student_id), String(r.id)])
  );

  const toUpdateIds: string[] = [];
  const toInsertStudents: string[] = [];
  for (const sid of targetStudentIds) {
    const recId = existingByStudent.get(sid);
    if (recId) toUpdateIds.push(recId);
    else toInsertStudents.push(sid);
  }

  if (toUpdateIds.length > 0) {
    const updatePayload: Record<string, unknown> = {
      status,
      marked_by: markedBy,
      marked_at: markedAt,
    };
    if (note !== null) updatePayload.note = note;
    const { error } = await auth.supabase
      .from("attendance_records")
      .update(updatePayload)
      .in("id", toUpdateIds);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  if (toInsertStudents.length > 0) {
    const { error } = await auth.supabase.from("attendance_records").insert(
      toInsertStudents.map((sid) => ({
        session_id: sessionId,
        student_id: sid,
        status,
        note,
        marked_by: markedBy,
        marked_at: markedAt,
      }))
    );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  await syncStudentAttendanceStats(auth.supabase, targetStudentIds);

  return NextResponse.json({
    ok: true,
    updatedCount: targetStudentIds.length,
    markedBy,
    markedAt,
  });
}
