import { NextResponse } from "next/server";
import type {
  CalendarEvent,
  CalendarEventStatus,
  CalendarEventType,
} from "@/lib/calendar-engine";
import { isAdminUser, resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

interface CalendarEventRow {
  id: string;
  date: string;
  type: CalendarEventType;
  team_id: string | null;
  title: string;
  topic: string;
  status: CalendarEventStatus;
  sequence_no: number;
  roles_count: number;
  poster_ready: boolean;
  attendance_count: number | null;
  note: string | null;
}

const CALENDAR_SELECT_COLUMNS =
  "id, date, type, team_id, title, topic, status, sequence_no, roles_count, poster_ready, attendance_count, note";

function mapCalendarRow(row: CalendarEventRow): CalendarEvent {
  return {
    id: row.id,
    date: row.date,
    type: row.type,
    teamId: row.team_id ?? undefined,
    title: row.title,
    topic: row.topic,
    status: row.status,
    sequenceNo: row.sequence_no,
    rolesCount: row.roles_count,
    posterReady: row.poster_ready,
    attendanceCount: row.attendance_count ?? undefined,
    note: row.note ?? undefined,
  };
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
  return { supabase, role: resolved.kind };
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

export async function GET() {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const { data, error } = await auth.supabase
    .from("calendar_events")
    .select(CALENDAR_SELECT_COLUMNS)
    .order("date", { ascending: true })
    .order("sequence_no", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { events: ((data ?? []) as CalendarEventRow[]).map(mapCalendarRow) },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}

export async function PUT(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.events)) {
    return NextResponse.json(
      { error: "events array is required" },
      { status: 400 }
    );
  }

  const events = body.events as CalendarEvent[];
  const rows = events.map((ev) => ({
    id: ev.id,
    date: ev.date,
    type: ev.type,
    team_id: ev.teamId && ev.teamId.trim() ? ev.teamId.trim() : null,
    title: ev.title.trim(),
    topic: (ev.topic ?? "").trim(),
    status: ev.status,
    sequence_no: ev.sequenceNo,
    roles_count: ev.rolesCount ?? 0,
    poster_ready: Boolean(ev.posterReady),
    attendance_count:
      typeof ev.attendanceCount === "number" ? ev.attendanceCount : null,
    note: ev.note ?? null,
  }));

  if (rows.length > 0) {
    const { error: upsertError } = await auth.supabase
      .from("calendar_events")
      .upsert(rows, { onConflict: "id" });

    if (upsertError) {
      return NextResponse.json(
        { error: upsertError.message },
        { status: 500 }
      );
    }
  }

  // Delete any events removed during "replace_planned"
  const { data: existingIds, error: listError } = await auth.supabase
    .from("calendar_events")
    .select("id");

  if (listError) {
    return NextResponse.json({ error: listError.message }, { status: 500 });
  }

  const keepSet = new Set(rows.map((r) => r.id));
  const toDelete = (existingIds ?? [])
    .map((r) => r.id)
    .filter((id) => !keepSet.has(id));

  if (toDelete.length > 0) {
    const { error: delError } = await auth.supabase
      .from("calendar_events")
      .delete()
      .in("id", toDelete);

    if (delError) {
      return NextResponse.json({ error: delError.message }, { status: 500 });
    }
  }

  const { data: freshData, error: freshError } = await auth.supabase
    .from("calendar_events")
    .select(CALENDAR_SELECT_COLUMNS)
    .order("date", { ascending: true })
    .order("sequence_no", { ascending: true });

  if (freshError) {
    return NextResponse.json({ error: freshError.message }, { status: 500 });
  }

  return NextResponse.json({
    events: ((freshData ?? []) as CalendarEventRow[]).map(mapCalendarRow),
  });
}
