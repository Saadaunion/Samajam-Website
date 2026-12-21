import { NextResponse } from "next/server";
import type {
  ProgrammeDetailRecord,
  ProgrammeRoleAssignment,
} from "@/lib/programmes-posters-data";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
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
    role: resolved.kind,
    leader: resolved.kind === "leader" ? resolved.leader : null,
  };
}

async function leaderOwnsProgramme(
  supabase: Awaited<ReturnType<typeof createClient>>,
  programmeId: string,
  leaderTeamId: string
) {
  const { data } = await supabase
    .from("programmes")
    .select("team_id")
    .eq("id", programmeId)
    .maybeSingle();
  return Boolean(data && data.team_id && data.team_id === leaderTeamId);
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

const PROGRAMME_SELECT_COLUMNS =
  "id, sequence_no, date, date_display, meeting_time, venue, type, team_id, title, topic, status, poster_done, programme_roles(id, role, student_id, student_name, class_name, team_id, speech_title)";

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
    attendanceLabel:
      row.status === "done" ? "Recorded · Completed" : "Scheduled · Upcoming",
    notes: row.topic,
    roles,
  };
}

export async function GET() {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const { data, error } = await auth.supabase
    .from("programmes")
    .select(PROGRAMME_SELECT_COLUMNS)
    .order("sequence_no", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      programmes: ((data ?? []) as ProgrammeRow[]).map(mapProgramme),
    },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}

export async function POST(request: Request) {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.action === "assign_role") {
    const programmeId =
      typeof body.programmeId === "string" ? body.programmeId : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const studentId =
      typeof body.studentId === "string" && body.studentId.trim()
        ? body.studentId.trim()
        : null;
    const studentName =
      typeof body.studentName === "string" ? body.studentName.trim() : "";
    const className =
      typeof body.className === "string" ? body.className.trim() : "";
    const teamId =
      typeof body.teamId === "string" && body.teamId.trim()
        ? body.teamId.trim()
        : null;
    const speechTitle =
      typeof body.speechTitle === "string" && body.speechTitle.trim()
        ? body.speechTitle.trim()
        : null;

    if (!programmeId || !role || !studentName) {
      return NextResponse.json(
        { error: "programmeId, role, and studentName are required" },
        { status: 400 }
      );
    }

    let effectiveTeamId = teamId;
    if (auth.role === "leader") {
      const leaderTeamId = auth.leader?.teamId;
      if (
        !leaderTeamId ||
        !(await leaderOwnsProgramme(auth.supabase, programmeId, leaderTeamId))
      ) {
        return NextResponse.json(
          { error: "Only that team's leaders can edit this programme" },
          { status: 403 }
        );
      }
      effectiveTeamId = leaderTeamId;
    }

    const { data, error } = await auth.supabase
      .from("programme_roles")
      .insert({
        programme_id: programmeId,
        role,
        student_id: studentId,
        student_name: studentName,
        class_name: className,
        team_id: effectiveTeamId,
        speech_title: speechTitle,
      })
      .select("id, role, student_id, student_name, class_name, team_id, speech_title")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const r = data as ProgrammeRoleRow;
    const assignment: ProgrammeRoleAssignment = {
      id: r.id,
      role: r.role,
      studentId: r.student_id ?? "",
      studentName: r.student_name,
      className: r.class_name,
      teamId: r.team_id ?? "",
      speechTitle: r.speech_title ?? undefined,
    };

    return NextResponse.json({ role: assignment }, { status: 201 });
  }

  // Create new programme (Main Admin only)
  if (auth.role !== "admin") {
    return NextResponse.json(
      { error: "Only Main Admin can create programmes" },
      { status: 403 }
    );
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return NextResponse.json(
      { error: "Programme title is required" },
      { status: 400 }
    );
  }

  const date =
    typeof body.date === "string" && body.date.trim()
      ? body.date.trim()
      : new Date().toISOString().slice(0, 10);
  const topic =
    (typeof body.topic === "string" && body.topic.trim()) ||
    "Weekly Samajam Theme";
  const venue =
    (typeof body.venue === "string" && body.venue.trim()) ||
    "Main Samajam Hall";
  const meetingTime =
    (typeof body.meetingTime === "string" && body.meetingTime.trim()) ||
    "Tuesday · 4:00 PM";
  const type =
    body.type === "general" || body.type === "special" ? body.type : "team";
  const teamId =
    type === "team" && typeof body.teamId === "string" && body.teamId.trim()
      ? body.teamId.trim()
      : null;

  const { data: maxRow } = await auth.supabase
    .from("programmes")
    .select("sequence_no")
    .order("sequence_no", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextSeq = (maxRow?.sequence_no ?? 20) + 1;

  const { data, error } = await auth.supabase
    .from("programmes")
    .insert({
      sequence_no: nextSeq,
      date,
      date_display: formatDateDisplay(date),
      meeting_time: meetingTime,
      venue,
      type,
      team_id: teamId,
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
    {
      programme: mapProgramme({
        ...(data as ProgrammeRow),
        programme_roles: [],
      }),
    },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json(
      { error: "Programme id is required" },
      { status: 400 }
    );
  }

  if (auth.role === "leader") {
    const leaderTeamId = auth.leader?.teamId;
    if (
      !leaderTeamId ||
      !(await leaderOwnsProgramme(auth.supabase, id, leaderTeamId))
    ) {
      return NextResponse.json(
        { error: "Only that team's leaders can edit this programme" },
        { status: 403 }
      );
    }
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.title === "string" && body.title.trim()) {
    updates.title = body.title.trim();
  }
  if (typeof body.topic === "string") {
    updates.topic = body.topic.trim();
  }
  if (typeof body.venue === "string" && body.venue.trim()) {
    updates.venue = body.venue.trim();
  }
  if (typeof body.meetingTime === "string" && body.meetingTime.trim()) {
    updates.meeting_time = body.meetingTime.trim();
  }
  if (typeof body.posterReady === "boolean") {
    updates.poster_done = body.posterReady;
  }
  if (auth.role === "admin") {
    if (typeof body.date === "string" && body.date.trim()) {
      updates.date = body.date.trim();
      updates.date_display = formatDateDisplay(body.date.trim());
    }
    if (
      body.type === "general" ||
      body.type === "team" ||
      body.type === "special"
    ) {
      updates.type = body.type;
      if (body.type !== "team") {
        updates.team_id = null;
      }
    }
    if (typeof body.teamId === "string" && updates.type !== "general") {
      updates.team_id = body.teamId.trim() || null;
    }
    if (body.status === "planned" || body.status === "done") {
      updates.status = body.status;
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No fields to update" },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("programmes")
    .update(updates)
    .eq("id", id)
    .select(PROGRAMME_SELECT_COLUMNS)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    programme: mapProgramme(data as ProgrammeRow),
  });
}

export async function DELETE(request: Request) {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const roleId = searchParams.get("roleId");
  const id = searchParams.get("id");

  if (roleId) {
    if (auth.role === "leader") {
      const leaderTeamId = auth.leader?.teamId;
      const { data: roleRow } = await auth.supabase
        .from("programme_roles")
        .select("programme_id")
        .eq("id", roleId)
        .maybeSingle();
      if (
        !leaderTeamId ||
        !roleRow?.programme_id ||
        !(await leaderOwnsProgramme(
          auth.supabase,
          roleRow.programme_id,
          leaderTeamId
        ))
      ) {
        return NextResponse.json(
          { error: "Only that team's leaders can edit this programme" },
          { status: 403 }
        );
      }
    }
    const { error } = await auth.supabase
      .from("programme_roles")
      .delete()
      .eq("id", roleId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, roleId });
  }

  if (auth.role !== "admin") {
    return NextResponse.json(
      { error: "Only Main Admin can delete programmes" },
      { status: 403 }
    );
  }

  if (!id) {
    return NextResponse.json(
      { error: "Programme id or roleId is required" },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase
    .from("programmes")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id });
}
