import type {
  ManagedTeam,
  TeamBadgeColor,
  TeamLeaderProfile,
} from "@/lib/teams-mock-data";

export interface TeamWithSettings extends ManagedTeam {
  targetAttendancePct: number;
  defaultVenue: string;
  watchlistAlerts: boolean;
  autoPosterTheme: boolean;
}

export interface TeamRow {
  id: string;
  name: string;
  short_name: string;
  color: string;
  rotation_order: number;
  motto: string;
  attendance_pct: number;
  programmes_handled: number;
  target_attendance_pct: number;
  default_venue: string;
  watchlist_alerts: boolean;
  auto_poster_theme: boolean;
}

export interface TeamLeaderRow {
  id: string;
  name: string;
  email: string;
  team_id: string | null;
  availability_pct: number;
  tasks_count: number;
  avatar_gradient: string;
  avatar_url: string | null;
}

export const TEAM_SELECT_COLUMNS =
  "id, name, short_name, color, rotation_order, motto, attendance_pct, programmes_handled, target_attendance_pct, default_venue, watchlist_alerts, auto_poster_theme";

export const LEADER_SELECT_COLUMNS =
  "id, name, email, team_id, availability_pct, tasks_count, avatar_gradient, avatar_url";

function toBadgeColor(raw: string): TeamBadgeColor {
  if (
    raw === "emerald" ||
    raw === "sky" ||
    raw === "amber" ||
    raw === "rose" ||
    /^#[0-9A-Fa-f]{6}$/.test(raw)
  ) {
    return raw;
  }
  return "emerald";
}

export function mapLeaderRow(row: TeamLeaderRow): TeamLeaderProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    teamId: row.team_id ?? "",
    availabilityPct: row.availability_pct,
    tasksCount: row.tasks_count,
    avatarGradient: row.avatar_gradient,
    avatarUrl: row.avatar_url ?? undefined,
  };
}

export function mapTeamRow(
  row: TeamRow,
  leaders: TeamLeaderProfile[]
): TeamWithSettings {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    color: toBadgeColor(row.color),
    rotationOrder: row.rotation_order,
    motto: row.motto,
    attendancePct: row.attendance_pct,
    programmesHandled: row.programmes_handled,
    leaderIds: leaders.filter((l) => l.teamId === row.id).map((l) => l.id),
    targetAttendancePct: row.target_attendance_pct,
    defaultVenue: row.default_venue,
    watchlistAlerts: row.watchlist_alerts,
    autoPosterTheme: row.auto_poster_theme,
  };
}
