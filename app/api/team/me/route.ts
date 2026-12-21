import { NextResponse } from "next/server";
import type { StudentRecord } from "@/lib/students-mock-data";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  mapStudentRow,
  STUDENT_SELECT_COLUMNS,
  type StudentRow,
} from "@/lib/supabase/students";
import {
  LEADER_SELECT_COLUMNS,
  mapLeaderRow,
  mapTeamRow,
  TEAM_SELECT_COLUMNS,
  type TeamLeaderRow,
  type TeamRow,
} from "@/lib/supabase/teams";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resolved = await resolveUserRole(supabase, user.email);
  if (resolved.kind === "unauthorized") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (resolved.kind === "leader") {
    const teamId = resolved.leader.teamId;
    if (!teamId) {
      return NextResponse.json({
        role: "leader",
        leader: {
          id: resolved.leader.id,
          name: resolved.leader.name,
          email: resolved.leader.email,
          teamId: "",
          availabilityPct: 90,
          tasksCount: 0,
          avatarGradient: "from-sky-500 to-blue-600",
        },
        team: null,
        teams: [],
        leaders: [],
        students: [],
      });
    }

    const [teamRes, leadersRes, studentsRes] = await Promise.all([
      supabase
        .from("teams")
        .select(TEAM_SELECT_COLUMNS)
        .eq("id", teamId)
        .maybeSingle(),
      supabase
        .from("team_leaders")
        .select(LEADER_SELECT_COLUMNS)
        .eq("team_id", teamId),
      supabase
        .from("students")
        .select(STUDENT_SELECT_COLUMNS)
        .eq("team_id", teamId)
        .order("created_at", { ascending: false }),
    ]);

    if (teamRes.error) {
      return NextResponse.json(
        { error: teamRes.error.message },
        { status: 500 }
      );
    }

    const leaders = ((leadersRes.data ?? []) as TeamLeaderRow[]).map(
      mapLeaderRow
    );
    const team = teamRes.data
      ? mapTeamRow(teamRes.data as TeamRow, leaders)
      : null;
    const students: StudentRecord[] = (
      (studentsRes.data ?? []) as StudentRow[]
    ).map(mapStudentRow);
    const activeLeader =
      leaders.find((l) => l.id === resolved.leader.id) ?? leaders[0] ?? null;

    return NextResponse.json(
      {
        role: "leader",
        leader: activeLeader,
        team,
        teams: team ? [team] : [],
        leaders,
        students,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=0, must-revalidate",
        },
      }
    );
  }

  // Main Admin previewing /team
  const [teamsRes, leadersRes, studentsRes] = await Promise.all([
    supabase
      .from("teams")
      .select(TEAM_SELECT_COLUMNS)
      .order("rotation_order", { ascending: true }),
    supabase.from("team_leaders").select(LEADER_SELECT_COLUMNS),
    supabase
      .from("students")
      .select(STUDENT_SELECT_COLUMNS)
      .order("created_at", { ascending: false }),
  ]);

  const leaders = ((leadersRes.data ?? []) as TeamLeaderRow[]).map(
    mapLeaderRow
  );
  const teams = ((teamsRes.data ?? []) as TeamRow[]).map((row) =>
    mapTeamRow(row, leaders)
  );
  const students = ((studentsRes.data ?? []) as StudentRow[]).map(
    mapStudentRow
  );

  return NextResponse.json(
    {
      role: "admin",
      leader: leaders[0] ?? null,
      team: teams[0] ?? null,
      teams,
      leaders,
      students,
    },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}
