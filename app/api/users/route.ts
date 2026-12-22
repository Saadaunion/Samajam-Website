import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";
import type {
  ManagedUserAccount,
  UserAccountRole,
  UserAccountStatus,
  UserPermissions,
} from "@/lib/users-leaders-data";

interface LeaderUserRow {
  id: string;
  name: string;
  email: string;
  team_id: string | null;
  availability_pct: number;
  tasks_count: number;
  avatar_gradient: string;
  avatar_url: string | null;
  role: string;
  status: string;
  google_verified: boolean;
  permissions: Partial<UserPermissions> | null;
  joined_label: string;
  last_login_label: string;
}

const USER_SELECT_COLUMNS =
  "id, name, email, team_id, availability_pct, tasks_count, avatar_gradient, avatar_url, role, status, google_verified, permissions, joined_label, last_login_label";

function mapLeaderToUser(row: LeaderUserRow): ManagedUserAccount {
  const role: UserAccountRole =
    row.role === "main_admin" ? "main_admin" : "team_leader";
  const status: UserAccountStatus =
    row.status === "suspended" ? "suspended" : "active";

  const perms: UserPermissions = {
    canMarkAttendance: row.permissions?.canMarkAttendance ?? true,
    canEditRoles: row.permissions?.canEditRoles ?? true,
    canExportPosters: row.permissions?.canExportPosters ?? true,
    canManageCalendar:
      row.permissions?.canManageCalendar ?? role === "main_admin",
  };

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role,
    teamId: row.team_id ?? undefined,
    status,
    googleVerified: row.google_verified,
    availabilityPct: row.availability_pct,
    tasksCount: row.tasks_count,
    avatarGradient: row.avatar_gradient,
    avatarUrl: row.avatar_url ?? undefined,
    joinedLabel: row.joined_label,
    lastLoginLabel: row.last_login_label,
    permissions: perms,
    devices: [
      {
        id: `${row.id}-dev-1`,
        deviceName: "Chrome Web Session",
        deviceType: "desktop",
        browser: "Chrome 131",
        os: "macOS",
        ipAddress: "103.42.19.24",
        location: "Kozhikode, Kerala",
        lastActive: row.last_login_label,
        isCurrent: true,
        trusted: true,
      },
    ],
    recentActivity: [
      {
        id: `${row.id}-act-1`,
        action: "Leader Account Active",
        detail: `${row.name} (${row.email})`,
        timeLabel: row.last_login_label,
      },
    ],
  };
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
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { data, error } = await auth.supabase
    .from("team_leaders")
    .select(USER_SELECT_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { users: ((data ?? []) as LeaderUserRow[]).map(mapLeaderToUser) },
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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role: UserAccountRole =
    body.role === "main_admin" ? "main_admin" : "team_leader";
  const teamId =
    role === "team_leader" &&
    typeof body.teamId === "string" &&
    body.teamId.trim()
      ? body.teamId.trim()
      : null;

  if (!name || !email) {
    return NextResponse.json(
      { error: "Name and email are required" },
      { status: 400 }
    );
  }

  const id = `ldr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const permissions: UserPermissions = {
    canMarkAttendance: true,
    canEditRoles: true,
    canExportPosters: true,
    canManageCalendar: role === "main_admin",
  };

  const { data, error } = await auth.supabase
    .from("team_leaders")
    .insert({
      id,
      name,
      email,
      team_id: teamId,
      role,
      status: "active",
      google_verified: true,
      permissions,
      availability_pct: 90,
      tasks_count: 0,
      avatar_gradient: "from-[#234B84] to-[#4BA5E2]",
      joined_label: "Term 2 · Dec 2026",
      last_login_label: "Invited just now",
    })
    .select(USER_SELECT_COLUMNS)
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: `Email "${email}" is already registered.` },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { user: mapLeaderToUser(data as LeaderUserRow) },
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

  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "User id is required" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    updates.name = body.name.trim();
  }
  if (typeof body.email === "string" && body.email.trim()) {
    updates.email = body.email.trim().toLowerCase();
  }
  if (body.role === "main_admin" || body.role === "team_leader") {
    updates.role = body.role;
    if (body.role === "main_admin") {
      updates.team_id = null;
    }
  }
  if ("teamId" in body && updates.role !== "main_admin") {
    updates.team_id =
      typeof body.teamId === "string" && body.teamId.trim()
        ? body.teamId.trim()
        : null;
  }
  if (body.status === "active" || body.status === "suspended") {
    updates.status = body.status;
  }
  if (body.permissions && typeof body.permissions === "object") {
    updates.permissions = body.permissions;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No fields to update" },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("team_leaders")
    .update(updates)
    .eq("id", id)
    .select(USER_SELECT_COLUMNS)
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

  return NextResponse.json({ user: mapLeaderToUser(data as LeaderUserRow) });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  if (!id) {
    return NextResponse.json({ error: "User id is required" }, { status: 400 });
  }

  const { error } = await auth.supabase
    .from("team_leaders")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id });
}
