import { NextResponse } from "next/server";
import { resolveUserRole } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  deriveTimelineGroup,
  formatTodoDueLabel,
  mapTodoRow,
  TODO_SELECT_COLUMNS,
  type AdminTodoRow,
  type TodoSubtaskRow,
} from "@/lib/supabase/todos";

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

async function leaderCanAccessTodo(
  supabase: Awaited<ReturnType<typeof createClient>>,
  todoId: string,
  leaderTeamId: string
) {
  const { data } = await supabase
    .from("admin_todos")
    .select("team_id")
    .eq("id", todoId)
    .maybeSingle();
  if (!data) return false;
  return Boolean(data.team_id && data.team_id === leaderTeamId);
}

function normalizeTeamIdForDb(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "general" || trimmed === "all") return null;
  return trimmed;
}

export async function GET(request: Request) {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const requestedTeamId = searchParams.get("teamId")?.trim() || "";
  const scopedTeamId =
    auth.role === "leader"
      ? auth.leader?.teamId || null
      : requestedTeamId && requestedTeamId !== "all" && requestedTeamId !== "general"
        ? requestedTeamId
        : null;

  let query = auth.supabase
    .from("admin_todos")
    .select(TODO_SELECT_COLUMNS)
    .order("created_at", { ascending: false });

  if (auth.role === "leader") {
    const teamId = auth.leader?.teamId;
    if (teamId) {
      query = query.or(`team_id.eq.${teamId},team_id.is.null`);
    } else {
      query = query.is("team_id", null);
    }
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const todos = ((data ?? []) as AdminTodoRow[]).map(mapTodoRow);

  if (scopedTeamId) {
    const { data: progressRows } = await auth.supabase
      .from("team_general_subtask_progress")
      .select("subtask_id, done")
      .eq("team_id", scopedTeamId);

    const progressMap = new Map<string, boolean>(
      (progressRows ?? []).map((row) => [
        String(row.subtask_id),
        Boolean(row.done),
      ])
    );

    return NextResponse.json(
      {
        todos: todos.map((todo) =>
          todo.teamId === "general"
            ? {
                ...todo,
                subtasks: todo.subtasks.map((sub) => ({
                  ...sub,
                  done: progressMap.get(sub.id) ?? false,
                })),
              }
            : todo
        ),
      },
      {
        headers: {
          "Cache-Control": "private, max-age=0, must-revalidate",
        },
      }
    );
  }

  return NextResponse.json(
    { todos },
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

  // Add a single subtask to an existing todo
  if (body.action === "add_subtask") {
    const todoId = typeof body.todoId === "string" ? body.todoId : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const assigneeId =
      typeof body.assigneeId === "string" && body.assigneeId.trim()
        ? body.assigneeId.trim()
        : null;

    if (!todoId || !title) {
      return NextResponse.json(
        { error: "todoId and subtask title are required" },
        { status: 400 }
      );
    }

    if (auth.role === "leader") {
      const teamId = auth.leader?.teamId;
      if (
        !teamId ||
        !(await leaderCanAccessTodo(auth.supabase, todoId, teamId))
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const { count } = await auth.supabase
      .from("admin_todo_subtasks")
      .select("id", { count: "exact", head: true })
      .eq("todo_id", todoId);

    const { data, error } = await auth.supabase
      .from("admin_todo_subtasks")
      .insert({
        todo_id: todoId,
        title,
        done: false,
        assignee_id: assigneeId,
        sort_order: count ?? 0,
      })
      .select("id, todo_id, title, done, assignee_id, sort_order")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const row = data as TodoSubtaskRow;
    return NextResponse.json(
      {
        subtask: {
          id: row.id,
          title: row.title,
          done: row.done,
          assigneeId: row.assignee_id ?? undefined,
        },
      },
      { status: 201 }
    );
  }

  // Create new todo + subtasks
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return NextResponse.json(
      { error: "Task title is required" },
      { status: 400 }
    );
  }

  const description =
    (typeof body.description === "string" && body.description.trim()) ||
    "Samajam action item assigned to team leaders.";
  const category =
    typeof body.category === "string" ? body.category : "team-prep";
  const teamId =
    auth.role === "leader"
      ? auth.leader?.teamId || null
      : normalizeTeamIdForDb(body.teamId);
  const priority =
    typeof body.priority === "string" ? body.priority : "medium";
  const dueDate =
    (typeof body.dueDate === "string" && body.dueDate.trim()) ||
    new Date().toISOString().slice(0, 10);
  const leadAssigneeId =
    (typeof body.leadAssigneeId === "string" && body.leadAssigneeId.trim()) ||
    (auth.role === "leader" ? auth.leader?.id : undefined) ||
    "admin";
  const assigneeIds = Array.from(new Set([leadAssigneeId, "admin"]));
  const timelineGroup = deriveTimelineGroup(dueDate);
  const timelineTimeLabel =
    timelineGroup === "today"
      ? "Today · 4:00 PM"
      : formatTodoDueLabel(dueDate);

  const subtaskTitles = Array.isArray(body.subtasks)
    ? (body.subtasks as unknown[])
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim())
    : [];

  // When Main Admin creates a "General" category todo (or teamId === null),
  // fan it out into an independent personal todo for each team so every team
  // can track and edit its own completion freely.
  let targetTeamIds: (string | null)[] = [teamId];
  if (auth.role === "admin" && (category === "general" || teamId === null)) {
    const { data: teamRows } = await auth.supabase
      .from("teams")
      .select("id")
      .order("rotation_order", { ascending: true });
    if (teamRows && teamRows.length > 0) {
      targetTeamIds = teamRows.map((t) => String(t.id));
    }
  }

  const { data: insertedTodos, error: insertError } = await auth.supabase
    .from("admin_todos")
    .insert(
      targetTeamIds.map((targetTeamId) => ({
        title,
        description,
        category,
        team_id: targetTeamId,
        priority,
        due_date: dueDate,
        lead_assignee_id: leadAssigneeId,
        assignee_ids: assigneeIds,
        timeline_group: timelineGroup,
        timeline_time_label: timelineTimeLabel,
      }))
    )
    .select(
      "id, title, description, category, team_id, priority, due_date, lead_assignee_id, assignee_ids, timeline_group, timeline_time_label"
    );

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  const createdRows = (insertedTodos ?? []) as AdminTodoRow[];
  const subtasksByTodoId = new Map<string, TodoSubtaskRow[]>();

  if (subtaskTitles.length > 0 && createdRows.length > 0) {
    const subtaskInserts = createdRows.flatMap((todoRow) =>
      subtaskTitles.map((subTitle, idx) => ({
        todo_id: todoRow.id,
        title: subTitle,
        done: false,
        assignee_id: leadAssigneeId,
        sort_order: idx,
      }))
    );

    const { data: subData, error: subError } = await auth.supabase
      .from("admin_todo_subtasks")
      .insert(subtaskInserts)
      .select("id, todo_id, title, done, assignee_id, sort_order");

    if (subError) {
      return NextResponse.json({ error: subError.message }, { status: 500 });
    }

    for (const sub of (subData ?? []) as TodoSubtaskRow[]) {
      const list = subtasksByTodoId.get(sub.todo_id) ?? [];
      list.push(sub);
      subtasksByTodoId.set(sub.todo_id, list);
    }
  }

  const mappedTodos = createdRows.map((row) =>
    mapTodoRow({
      ...row,
      admin_todo_subtasks: subtasksByTodoId.get(row.id) ?? [],
    })
  );

  return NextResponse.json(
    {
      todo: mappedTodos[0],
      todos: mappedTodos,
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

  // Toggle single subtask
  if (body.action === "toggle_subtask") {
    const subtaskId =
      typeof body.subtaskId === "string" ? body.subtaskId : "";
    const done = Boolean(body.done);
    if (!subtaskId) {
      return NextResponse.json(
        { error: "subtaskId is required" },
        { status: 400 }
      );
    }

    const requestedTeamId =
      typeof body.teamId === "string" &&
      body.teamId.trim() &&
      body.teamId !== "general" &&
      body.teamId !== "all"
        ? body.teamId.trim()
        : null;

    const effectiveTeamId =
      auth.role === "leader" ? auth.leader?.teamId || null : requestedTeamId;

    if (auth.role === "leader" || effectiveTeamId) {
      const { data: subRow } = await auth.supabase
        .from("admin_todo_subtasks")
        .select("todo_id")
        .eq("id", subtaskId)
        .maybeSingle();
      if (!subRow?.todo_id || (auth.role === "leader" && !effectiveTeamId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const { data: todoRow } = await auth.supabase
        .from("admin_todos")
        .select("team_id")
        .eq("id", subRow.todo_id)
        .maybeSingle();
      if (!todoRow) {
        return NextResponse.json({ error: "Todo not found" }, { status: 404 });
      }
      if (todoRow.team_id === null && effectiveTeamId) {
        const { error: progError } = await auth.supabase
          .from("team_general_subtask_progress")
          .upsert(
            {
              team_id: effectiveTeamId,
              subtask_id: subtaskId,
              done,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "team_id,subtask_id" }
          );
        if (progError) {
          return NextResponse.json(
            { error: progError.message },
            { status: 500 }
          );
        }
        return NextResponse.json({ ok: true });
      }
      if (auth.role === "leader" && todoRow.team_id !== effectiveTeamId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const { error } = await auth.supabase
      .from("admin_todo_subtasks")
      .update({ done })
      .eq("id", subtaskId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  // Mark all subtasks of a todo done
  if (body.action === "mark_all_done") {
    const todoId = typeof body.todoId === "string" ? body.todoId : "";
    if (!todoId) {
      return NextResponse.json(
        { error: "todoId is required" },
        { status: 400 }
      );
    }

    if (auth.role === "leader") {
      const teamId = auth.leader?.teamId;
      if (
        !teamId ||
        !(await leaderCanAccessTodo(auth.supabase, todoId, teamId))
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const { error } = await auth.supabase
      .from("admin_todo_subtasks")
      .update({ done: true })
      .eq("todo_id", todoId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  // Update todo fields
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "Todo id is required" }, { status: 400 });
  }

  if (auth.role === "leader") {
    const teamId = auth.leader?.teamId;
    if (!teamId || !(await leaderCanAccessTodo(auth.supabase, id, teamId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.title === "string" && body.title.trim()) {
    updates.title = body.title.trim();
  }
  if (typeof body.description === "string") {
    updates.description = body.description.trim();
  }
  if (typeof body.category === "string") {
    updates.category = body.category;
  }
  if ("teamId" in body && auth.role === "admin") {
    updates.team_id = normalizeTeamIdForDb(body.teamId);
  }
  if (typeof body.priority === "string") {
    updates.priority = body.priority;
  }
  if (typeof body.dueDate === "string" && body.dueDate.trim()) {
    const dueDate = body.dueDate.trim();
    updates.due_date = dueDate;
    updates.timeline_group = deriveTimelineGroup(dueDate);
    updates.timeline_time_label = formatTodoDueLabel(dueDate);
  }
  if (typeof body.leadAssigneeId === "string" && body.leadAssigneeId.trim()) {
    updates.lead_assignee_id = body.leadAssigneeId.trim();
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No fields to update" },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("admin_todos")
    .update(updates)
    .eq("id", id)
    .select(TODO_SELECT_COLUMNS)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ todo: mapTodoRow(data as AdminTodoRow) });
}

export async function DELETE(request: Request) {
  const auth = await requireActor();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const subtaskId = searchParams.get("subtaskId");
  const id = searchParams.get("id");

  if (subtaskId) {
    if (auth.role === "leader") {
      const teamId = auth.leader?.teamId;
      const { data: subRow } = await auth.supabase
        .from("admin_todo_subtasks")
        .select("todo_id")
        .eq("id", subtaskId)
        .maybeSingle();
      if (
        !teamId ||
        !subRow?.todo_id ||
        !(await leaderCanAccessTodo(auth.supabase, subRow.todo_id, teamId))
      ) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    const { error } = await auth.supabase
      .from("admin_todo_subtasks")
      .delete()
      .eq("id", subtaskId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, subtaskId });
  }

  if (!id) {
    return NextResponse.json(
      { error: "Todo id or subtaskId is required" },
      { status: 400 }
    );
  }

  if (auth.role === "leader") {
    const teamId = auth.leader?.teamId;
    if (!teamId || !(await leaderCanAccessTodo(auth.supabase, id, teamId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { error } = await auth.supabase
    .from("admin_todos")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id });
}
