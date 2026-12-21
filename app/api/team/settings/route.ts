import { NextResponse } from "next/server";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_TEAM_PORTAL_SETTINGS,
  type TeamPortalSettings,
} from "@/lib/team-portal-data";

interface TeamSettingsRow {
  team_id: string;
  motto: string;
  target_attendance_pct: number;
  meeting_time: string;
  venue: string;
  notify_absentees: boolean;
  weekly_digest: boolean;
  reminder_24h: boolean;
  allow_co_leaders_edit: boolean;
}

function mapSettingsRow(
  row: TeamSettingsRow | null,
  fallback?: { motto?: string; targetAttendancePct?: number; venue?: string }
): TeamPortalSettings {
  if (!row) {
    return {
      ...DEFAULT_TEAM_PORTAL_SETTINGS,
      motto: fallback?.motto ?? DEFAULT_TEAM_PORTAL_SETTINGS.motto,
      targetAttendancePct:
        fallback?.targetAttendancePct ??
        DEFAULT_TEAM_PORTAL_SETTINGS.targetAttendancePct,
      venue: fallback?.venue || DEFAULT_TEAM_PORTAL_SETTINGS.venue,
    };
  }
  return {
    motto: row.motto,
    targetAttendancePct: row.target_attendance_pct,
    meetingTime: row.meeting_time,
    venue: row.venue,
    notifyAbsentees: row.notify_absentees,
    weeklyDigest: row.weekly_digest,
    reminder24h: row.reminder_24h,
    allowCoLeadersEdit: row.allow_co_leaders_edit,
  };
}

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const requestedTeamId = searchParams.get("teamId")?.trim() || "";

  const targetTeamId =
    resolved.kind === "leader"
      ? resolved.leader.teamId
      : requestedTeamId;

  if (!targetTeamId) {
    return NextResponse.json({ settings: DEFAULT_TEAM_PORTAL_SETTINGS });
  }

  const [settingsRes, teamRes] = await Promise.all([
    supabase
      .from("team_settings")
      .select(
        "team_id, motto, target_attendance_pct, meeting_time, venue, notify_absentees, weekly_digest, reminder_24h, allow_co_leaders_edit"
      )
      .eq("team_id", targetTeamId)
      .maybeSingle(),
    supabase
      .from("teams")
      .select("motto, target_attendance_pct, default_venue")
      .eq("id", targetTeamId)
      .maybeSingle(),
  ]);

  if (settingsRes.error) {
    return NextResponse.json(
      { error: settingsRes.error.message },
      { status: 500 }
    );
  }

  const settings = mapSettingsRow(
    settingsRes.data as TeamSettingsRow | null,
    teamRes.data
      ? {
          motto: teamRes.data.motto ?? "",
          targetAttendancePct: teamRes.data.target_attendance_pct ?? 85,
          venue: teamRes.data.default_venue ?? "",
        }
      : undefined
  );

  return NextResponse.json(
    { teamId: targetTeamId, settings },
    {
      headers: {
        "Cache-Control": "private, max-age=0, must-revalidate",
      },
    }
  );
}

export async function PATCH(request: Request) {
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

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const requestedTeamId =
    typeof body.teamId === "string" ? body.teamId.trim() : "";

  const targetTeamId =
    resolved.kind === "leader" ? resolved.leader.teamId : requestedTeamId;

  if (!targetTeamId) {
    return NextResponse.json(
      { error: "teamId is required" },
      { status: 400 }
    );
  }

  if (
    resolved.kind === "leader" &&
    requestedTeamId &&
    requestedTeamId !== resolved.leader.teamId
  ) {
    return NextResponse.json(
      { error: "You can only update your own team settings" },
      { status: 403 }
    );
  }

  const motto =
    typeof body.motto === "string"
      ? body.motto.trim()
      : DEFAULT_TEAM_PORTAL_SETTINGS.motto;
  const targetAttendancePct =
    typeof body.targetAttendancePct === "number" &&
    Number.isFinite(body.targetAttendancePct)
      ? Math.max(50, Math.min(100, Math.round(body.targetAttendancePct)))
      : DEFAULT_TEAM_PORTAL_SETTINGS.targetAttendancePct;
  const meetingTime =
    typeof body.meetingTime === "string" && body.meetingTime.trim()
      ? body.meetingTime.trim()
      : DEFAULT_TEAM_PORTAL_SETTINGS.meetingTime;
  const venue =
    typeof body.venue === "string" && body.venue.trim()
      ? body.venue.trim()
      : DEFAULT_TEAM_PORTAL_SETTINGS.venue;
  const notifyAbsentees =
    typeof body.notifyAbsentees === "boolean"
      ? body.notifyAbsentees
      : DEFAULT_TEAM_PORTAL_SETTINGS.notifyAbsentees;
  const weeklyDigest =
    typeof body.weeklyDigest === "boolean"
      ? body.weeklyDigest
      : DEFAULT_TEAM_PORTAL_SETTINGS.weeklyDigest;
  const reminder24h =
    typeof body.reminder24h === "boolean"
      ? body.reminder24h
      : DEFAULT_TEAM_PORTAL_SETTINGS.reminder24h;
  const allowCoLeadersEdit =
    typeof body.allowCoLeadersEdit === "boolean"
      ? body.allowCoLeadersEdit
      : DEFAULT_TEAM_PORTAL_SETTINGS.allowCoLeadersEdit;

  const [upsertRes, teamSyncRes] = await Promise.all([
    supabase
      .from("team_settings")
      .upsert(
        {
          team_id: targetTeamId,
          motto,
          target_attendance_pct: targetAttendancePct,
          meeting_time: meetingTime,
          venue,
          notify_absentees: notifyAbsentees,
          weekly_digest: weeklyDigest,
          reminder_24h: reminder24h,
          allow_co_leaders_edit: allowCoLeadersEdit,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "team_id" }
      )
      .select(
        "team_id, motto, target_attendance_pct, meeting_time, venue, notify_absentees, weekly_digest, reminder_24h, allow_co_leaders_edit"
      )
      .single(),
    supabase
      .from("teams")
      .update({
        motto,
        target_attendance_pct: targetAttendancePct,
        default_venue: venue,
        updated_at: new Date().toISOString(),
      })
      .eq("id", targetTeamId),
  ]);

  if (upsertRes.error) {
    return NextResponse.json(
      { error: upsertRes.error.message },
      { status: 500 }
    );
  }
  if (teamSyncRes.error) {
    return NextResponse.json(
      { error: teamSyncRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    teamId: targetTeamId,
    settings: mapSettingsRow(upsertRes.data as TeamSettingsRow),
  });
}
