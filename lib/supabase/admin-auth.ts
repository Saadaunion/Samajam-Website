import type { SupabaseClient } from "@supabase/supabase-js";

export function getAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getAdminEmails().includes(normalized);
}

export interface AuthenticatedLeaderInfo {
  id: string;
  name: string;
  email: string;
  teamId: string | null;
  role: string;
  status: string;
}

export async function getLeaderByEmail(
  supabase: SupabaseClient,
  email?: string | null
): Promise<AuthenticatedLeaderInfo | null> {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  const { data, error } = await supabase
    .from("team_leaders")
    .select("id, name, email, team_id, role, status")
    .ilike("email", normalized)
    .maybeSingle();

  if (error || !data) return null;
  if (data.status === "suspended") return null;

  return {
    id: data.id,
    name: data.name,
    email: data.email,
    teamId: data.team_id,
    role: data.role,
    status: data.status,
  };
}

export async function isAdminUser(
  supabase: SupabaseClient,
  email?: string | null
): Promise<boolean> {
  if (isAdminEmail(email)) return true;
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  const { data, error } = await supabase
    .from("main_admins")
    .select("id")
    .ilike("email", normalized)
    .maybeSingle();

  if (error || !data) return false;
  return true;
}

export async function resolveUserRole(
  supabase: SupabaseClient,
  email?: string | null
): Promise<
  | { kind: "admin" }
  | { kind: "leader"; leader: AuthenticatedLeaderInfo }
  | { kind: "unauthorized" }
> {
  if (await isAdminUser(supabase, email)) {
    return { kind: "admin" };
  }

  const leader = await getLeaderByEmail(supabase, email);
  if (leader) {
    return { kind: "leader", leader };
  }

  return { kind: "unauthorized" };
}
