import { NextResponse } from "next/server";
import { getAdminEmails, isAdminUser } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

export interface MainAdminRecord {
  id: string;
  email: string;
  name: string;
  addedBy: string | null;
  createdAt: string;
}

interface MainAdminRow {
  id: string;
  email: string;
  name: string;
  added_by: string | null;
  created_at: string;
}

function mapRow(row: MainAdminRow): MainAdminRecord {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    addedBy: row.added_by,
    createdAt: row.created_at,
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
  return { supabase, userEmail: user.email ?? "" };
}

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { data, error } = await auth.supabase
    .from("main_admins")
    .select("id, email, name, added_by, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      envEmails: getAdminEmails(),
      admins: ((data ?? []) as MainAdminRow[]).map(mapRow),
    },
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

  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
    name?: unknown;
  } | null;

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid Google email address." },
      { status: 400 }
    );
  }

  if (getAdminEmails().includes(email)) {
    return NextResponse.json(
      { error: "This email is already configured as a Main Admin in .env." },
      { status: 409 }
    );
  }

  const { data, error } = await auth.supabase
    .from("main_admins")
    .insert({
      email,
      name: name || email.split("@")[0],
      added_by: auth.userEmail || null,
    })
    .select("id, email, name, added_by, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "This email is already a Main Admin." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { admin: mapRow(data as MainAdminRow) },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() ?? "";

  if (!id) {
    return NextResponse.json(
      { error: "Admin id is required" },
      { status: 400 }
    );
  }

  const { data: target } = await auth.supabase
    .from("main_admins")
    .select("id, email")
    .eq("id", id)
    .maybeSingle();

  if (
    target &&
    target.email.toLowerCase() === auth.userEmail.toLowerCase() &&
    !getAdminEmails().includes(target.email.toLowerCase())
  ) {
    return NextResponse.json(
      { error: "You cannot remove your own active Main Admin access." },
      { status: 400 }
    );
  }

  const { error } = await auth.supabase
    .from("main_admins")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
