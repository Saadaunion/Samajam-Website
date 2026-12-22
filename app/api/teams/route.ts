import { NextResponse } from "next/server";
import { isAdminUser, resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  LEADER_SELECT_COLUMNS,
  mapLeaderRow,
  mapTeamRow,
  TEAM_SELECT_COLUMNS,
  type TeamLeaderRow,
  type TeamRow,
} from "@/lib/supabase/teams";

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

function isValidTeamColor(val: unknown): val is string {
  return (
    typeof val === "string" &&
    (val === "emerald" ||
      val === "sky" ||
      val === "amber" ||
      val === "rose" ||
      /^#[0-9A-Fa-f]{6}$/.test(val))
  );
}

export async function GET() {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const [teamsRes, leadersRes] = await Promise.all([
    auth.supabase
      .from("teams")
      .select(TEAM_SELECT_COLUMNS)
      .order("rotation_order", { ascending: true }),
    auth.supabase
      .from("team_leaders")
      .select(LEADER_SELECT_COLUMNS)
      .order("created_at", { ascending: true }),
  ]);

  if (teamsRes.error) {
    return NextResponse.json(
      { error: teamsRes.error.message },
      { status: 500 }
    );
  }
  if (leadersRes.error) {
    return NextResponse.json(
      { error: leadersRes.error.message },
      { status: 500 }
    );
  }

  const leaders = ((leadersRes.data ?? []) as TeamLeaderRow[]).map(mapLeaderRow);
  const teams = ((teamsRes.data ?? []) as TeamRow[]).map((row) =>
    mapTeamRow(row, leaders)
  );

  return NextResponse.json(
    { teams, leaders },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Create inline leader
  if (body.action === "create_leader") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const teamId = typeof body.teamId === "string" ? body.teamId.trim() : null;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Leader name and email are required" },
        { status: 400 }
      );
    }

    const id = `ldr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const { data, error } = await auth.supabase
      .from("team_leaders")
      .insert({
        id,
        name,
        email,
        team_id: teamId || null,
        availability_pct: 85,
        tasks_count: 0,
        avatar_gradient: "from-sky-500 to-blue-600",
      })
      .select(LEADER_SELECT_COLUMNS)
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: `Leader email "${email}" already exists.` },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { leader: mapLeaderRow(data as TeamLeaderRow) },
      { status: 201 }
    );
  }

  // Create team
  const rawName = typeof body.name === "string" ? body.name.trim() : "";
  if (!rawName) {
    return NextResponse.json(
      { error: "Team name is required" },
      { status: 400 }
    );
  }

  const normalizedName = rawName.toLowerCase().startsWith("team ")
    ? rawName
    : `Team ${rawName}`;
  const shortName =
    (typeof body.shortName === "string" && body.shortName.trim()) ||
    rawName.replace(/^Team\s+/i, "") ||
    rawName;
  const color = isValidTeamColor(body.color) ? body.color : "emerald";
  const motto =
    (typeof body.motto === "string" && body.motto.trim()) ||
    "Weekly Kuttikal Samajam team unit";

  const { count } = await auth.supabase
    .from("teams")
    .select("id", { count: "exact", head: true });

  const rotationOrder = (count ?? 0) + 1;

  const { data, error } = await auth.supabase
    .from("teams")
    .insert({
      name: normalizedName,
      short_name: shortName,
      color,
      rotation_order: rotationOrder,
      motto,
      attendance_pct: 80,
      programmes_handled: 0,
    })
    .select(TEAM_SELECT_COLUMNS)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { team: mapTeamRow(data as TeamRow, []) },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Reorder rotation
  if (body.action === "reorder" && Array.isArray(body.orderedIds)) {
    const orderedIds = (body.orderedIds as unknown[]).filter(
      (id): id is string => typeof id === "string" && id.length > 0
    );
    await Promise.all(
      orderedIds.map((id, idx) =>
        auth.supabase
          .from("teams")
          .update({ rotation_order: idx + 1 })
          .eq("id", id)
      )
    );
    return NextResponse.json({ ok: true });
  }

  // Assign up to 3 leaders to a team
  if (body.action === "assign_leaders") {
    const teamId = typeof body.teamId === "string" ? body.teamId : "";
    const leaderIds = Array.isArray(body.leaderIds)
      ? (body.leaderIds as unknown[])
          .filter((id): id is string => typeof id === "string")
          .slice(0, 3)
      : [];

    if (!teamId) {
      return NextResponse.json({ error: "teamId is required" }, { status: 400 });
    }

    // Clear previous leaders on this team that are not in leaderIds
    const { error: clearError } = await auth.supabase
      .from("team_leaders")
      .update({ team_id: null })
      .eq("team_id", teamId);

    if (clearError) {
      return NextResponse.json({ error: clearError.message }, { status: 500 });
    }

    if (leaderIds.length > 0) {
      const { error: assignError } = await auth.supabase
        .from("team_leaders")
        .update({ team_id: teamId })
        .in("id", leaderIds);

      if (assignError) {
        return NextResponse.json(
          { error: assignError.message },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ ok: true, teamId, leaderIds });
  }

  // Update leader email / name
  if (body.action === "update_leader") {
    const leaderId = typeof body.leaderId === "string" ? body.leaderId : "";
    if (!leaderId) {
      return NextResponse.json(
        { error: "leaderId is required" },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if (typeof body.email === "string" && body.email.trim()) {
      updates.email = body.email.trim().toLowerCase();
    }
    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = body.name.trim();
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No leader fields to update" },
        { status: 400 }
      );
    }

    const { data, error } = await auth.supabase
      .from("team_leaders")
      .update(updates)
      .eq("id", leaderId)
      .select(LEADER_SELECT_COLUMNS)
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Another leader already uses that email." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ leader: mapLeaderRow(data as TeamLeaderRow) });
  }

  // Update team details / settings
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "Team id is required" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    updates.name = body.name.trim();
    if (typeof body.shortName !== "string") {
      updates.short_name =
        body.name.trim().replace(/^Team\s+/i, "") || body.name.trim();
    }
  }
  if (typeof body.shortName === "string" && body.shortName.trim()) {
    updates.short_name = body.shortName.trim();
  }
  if (isValidTeamColor(body.color)) {
    updates.color = body.color;
  }
  if (typeof body.motto === "string") {
    updates.motto = body.motto.trim();
  }
  if (typeof body.rotationOrder === "number" && body.rotationOrder >= 1) {
    updates.rotation_order = Math.round(body.rotationOrder);
  }
  if (
    typeof body.targetAttendancePct === "number" &&
    body.targetAttendancePct >= 50 &&
    body.targetAttendancePct <= 100
  ) {
    updates.target_attendance_pct = Math.round(body.targetAttendancePct);
  }
  if (typeof body.defaultVenue === "string") {
    updates.default_venue = body.defaultVenue.trim();
  }
  if (typeof body.watchlistAlerts === "boolean") {
    updates.watchlist_alerts = body.watchlistAlerts;
  }
  if (typeof body.autoPosterTheme === "boolean") {
    updates.auto_poster_theme = body.autoPosterTheme;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from("teams")
    .update(updates)
    .eq("id", id)
    .select(TEAM_SELECT_COLUMNS)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: leadersData } = await auth.supabase
    .from("team_leaders")
    .select(LEADER_SELECT_COLUMNS)
    .eq("team_id", id);

  const leaders = ((leadersData ?? []) as TeamLeaderRow[]).map(mapLeaderRow);
  return NextResponse.json({ team: mapTeamRow(data as TeamRow, leaders) });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  if (!id) {
    return NextResponse.json({ error: "Team id is required" }, { status: 400 });
  }

  const { error } = await auth.supabase.from("teams").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Re-normalize rotation_order for remaining teams
  const { data: remaining } = await auth.supabase
    .from("teams")
    .select("id")
    .order("rotation_order", { ascending: true });

  if (remaining && remaining.length > 0) {
    await Promise.all(
      remaining.map((row, idx) =>
        auth.supabase
          .from("teams")
          .update({ rotation_order: idx + 1 })
          .eq("id", row.id)
      )
    );
  }

  return NextResponse.json({ ok: true, id });
}
