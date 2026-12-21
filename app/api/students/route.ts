import { NextResponse } from "next/server";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  mapStudentRow,
  STUDENT_SELECT_COLUMNS,
  type StudentRow,
} from "@/lib/supabase/students";

interface CreateStudentInput {
  name?: string;
  admissionNo?: string;
  className?: string;
  teamId?: string;
  avatarUrl?: string | null;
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

function normalizeStudentInput(input: CreateStudentInput) {
  const name = (input.name ?? "").trim();
  const admissionNo = (input.admissionNo ?? "").trim().toUpperCase();
  const className = (input.className ?? "").trim();
  const rawTeamId = (input.teamId ?? "").trim();
  const teamId = rawTeamId.length > 0 ? rawTeamId : null;
  const rawAvatar = typeof input.avatarUrl === "string" ? input.avatarUrl.trim() : "";
  const avatarUrl = rawAvatar.length > 0 ? rawAvatar : null;

  return { name, admissionNo, className, teamId, avatarUrl };
}

export async function GET() {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  let query = auth.supabase
    .from("students")
    .select(STUDENT_SELECT_COLUMNS)
    .order("created_at", { ascending: false });

  if (auth.role === "leader") {
    if (!auth.leader?.teamId) {
      return NextResponse.json({ students: [] });
    }
    query = query.eq("team_id", auth.leader.teamId);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const students = ((data ?? []) as StudentRow[]).map(mapStudentRow);
  return NextResponse.json(
    { students },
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

  // Bulk import branch
  if (Array.isArray(body.students)) {
    const normalized = (body.students as CreateStudentInput[])
      .map(normalizeStudentInput)
      .filter((s) => s.name && s.admissionNo && s.className)
      .map((s) =>
        auth.role === "leader" && auth.leader?.teamId
          ? { ...s, teamId: auth.leader.teamId }
          : s
      );

    if (normalized.length === 0) {
      return NextResponse.json(
        { error: "No valid student rows provided" },
        { status: 400 }
      );
    }

    // Deduplicate within payload by admissionNo
    const seen = new Set<string>();
    const uniquePayload = normalized.filter((s) => {
      if (seen.has(s.admissionNo)) return false;
      seen.add(s.admissionNo);
      return true;
    });

    // Skip rows whose admission_no already exists in DB
    const { data: existingRows, error: lookupError } = await auth.supabase
      .from("students")
      .select("admission_no")
      .in(
        "admission_no",
        uniquePayload.map((s) => s.admissionNo)
      );

    if (lookupError) {
      return NextResponse.json({ error: lookupError.message }, { status: 500 });
    }

    const existingSet = new Set(
      (existingRows ?? []).map((r) => String(r.admission_no).toUpperCase())
    );
    const toInsert = uniquePayload.filter(
      (s) => !existingSet.has(s.admissionNo)
    );

    if (toInsert.length === 0) {
      return NextResponse.json(
        {
          students: [],
          insertedCount: 0,
          skippedCount: uniquePayload.length,
        },
        { status: 200 }
      );
    }

    const { data, error } = await auth.supabase
      .from("students")
      .insert(
        toInsert.map((s) => ({
          admission_no: s.admissionNo,
          name: s.name,
          class_name: s.className,
          team_id: s.teamId,
          avatar_url: s.avatarUrl,
        }))
      )
      .select(STUDENT_SELECT_COLUMNS);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const students = ((data ?? []) as StudentRow[]).map(mapStudentRow);
    return NextResponse.json(
      {
        students,
        insertedCount: students.length,
        skippedCount: uniquePayload.length - students.length,
      },
      { status: 201 }
    );
  }

  // Single student creation
  const normalized = normalizeStudentInput(body as CreateStudentInput);
  if (auth.role === "leader") {
    if (!auth.leader?.teamId) {
      return NextResponse.json({ error: "No team assigned" }, { status: 403 });
    }
    normalized.teamId = auth.leader.teamId;
  }
  if (!normalized.name || !normalized.admissionNo || !normalized.className) {
    return NextResponse.json(
      { error: "Name, Admission No, and Class are required" },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("students")
    .insert({
      admission_no: normalized.admissionNo,
      name: normalized.name,
      class_name: normalized.className,
      team_id: normalized.teamId,
      avatar_url: normalized.avatarUrl,
    })
    .select(STUDENT_SELECT_COLUMNS)
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        {
          error: `Admission No "${normalized.admissionNo}" already exists.`,
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    { student: mapStudentRow(data as StudentRow) },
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

  // Bulk active/inactive toggle
  if (Array.isArray(body.ids) && typeof body.active === "boolean") {
    const ids = body.ids.filter((id: unknown): id is string => typeof id === "string");
    if (ids.length === 0) {
      return NextResponse.json({ error: "No student IDs provided" }, { status: 400 });
    }

    let updateQuery = auth.supabase
      .from("students")
      .update({ active: body.active })
      .in("id", ids);

    if (auth.role === "leader") {
      if (!auth.leader?.teamId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      updateQuery = updateQuery.eq("team_id", auth.leader.teamId);
    }

    const { data, error } = await updateQuery.select(STUDENT_SELECT_COLUMNS);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      students: ((data ?? []) as StudentRow[]).map(mapStudentRow),
    });
  }

  // Single student edit / status toggle
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "Student id is required" }, { status: 400 });
  }

  if (auth.role === "leader") {
    const teamId = auth.leader?.teamId;
    const { data: existingStudent } = await auth.supabase
      .from("students")
      .select("team_id")
      .eq("id", id)
      .maybeSingle();
    if (!teamId || !existingStudent || existingStudent.team_id !== teamId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.name === "string") {
    const trimmed = body.name.trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });
    }
    updates.name = trimmed;
  }
  if (typeof body.admissionNo === "string") {
    const trimmed = body.admissionNo.trim().toUpperCase();
    if (!trimmed) {
      return NextResponse.json(
        { error: "Admission No cannot be empty" },
        { status: 400 }
      );
    }
    updates.admission_no = trimmed;
  }
  if (typeof body.className === "string") {
    updates.class_name = body.className.trim();
  }
  if (auth.role === "admin") {
    if (typeof body.teamId === "string") {
      const trimmed = body.teamId.trim();
      updates.team_id = trimmed.length > 0 ? trimmed : null;
    } else if (body.teamId === null) {
      updates.team_id = null;
    }
  }
  if (typeof body.active === "boolean") {
    updates.active = body.active;
  }
  if (typeof body.rolesCount === "number" && body.rolesCount >= 0) {
    updates.roles_count = Math.round(body.rolesCount);
  }
  if (typeof body.avatarUrl === "string") {
    const trimmed = body.avatarUrl.trim();
    updates.avatar_url = trimmed.length > 0 ? trimmed : null;
  } else if (body.avatarUrl === null) {
    updates.avatar_url = null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from("students")
    .update(updates)
    .eq("id", id)
    .select(STUDENT_SELECT_COLUMNS)
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Another student already uses that Admission No." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ student: mapStudentRow(data as StudentRow) });
}
