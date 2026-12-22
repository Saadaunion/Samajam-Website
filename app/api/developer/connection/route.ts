import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/supabase/admin-auth";
import { createClient } from "@/lib/supabase/server";

export interface SchemaColumn {
  name: string;
  dataType: string;
  nullable: boolean;
  defaultValue: string | null;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
}

export interface SchemaTable {
  name: string;
  rowCount: number;
  rlsEnabled: boolean;
  policyCount: number;
  realtimeEnabled: boolean;
  columns: SchemaColumn[];
}

export interface SchemaRelation {
  id: string;
  sourceTable: string;
  sourceColumn: string;
  targetTable: string;
  targetColumn: string;
  deleteRule: string;
  updateRule: string;
}

export interface SchemaConnectionsPayload {
  tables: SchemaTable[];
  relations: SchemaRelation[];
  fetchedAt: string;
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

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const sampleTable = searchParams.get("table")?.trim();
  const rawLimit = Number(searchParams.get("limit") ?? "5");
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(100, Math.round(rawLimit)))
    : 5;

  if (sampleTable) {
    if (!/^[a-z_][a-z0-9_]*$/.test(sampleTable)) {
      return NextResponse.json(
        { error: "Invalid table name" },
        { status: 400 }
      );
    }

    const { data, error } = await auth.supabase
      .from(sampleTable)
      .select("*")
      .limit(limit);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { table: sampleTable, rows: data ?? [] },
      {
        headers: {
          "Cache-Control": "private, max-age=0, must-revalidate",
        },
      }
    );
  }

  const { data, error } = await auth.supabase.rpc("get_schema_connections");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const payload = data as SchemaConnectionsPayload;
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "private, max-age=0, must-revalidate",
    },
  });
}

const CONFIRM_PHRASE = "Delete Table Data";

const SAFE_DELETE_ORDER = [
  "attendance_records",
  "attendance_sessions",
  "programme_roles",
  "programmes",
  "calendar_events",
  "todo_subtasks",
  "todos",
  "students",
  "team_leaders",
  "teams",
  "team_settings",
  "settings",
];

function isValidIdent(name: string): boolean {
  return /^[a-z_][a-z0-9_]*$/.test(name);
}

function dynamicTable(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tableName: string
) {
  return (
    supabase as unknown as {
      from: (t: string) => {
        delete: () => {
          eq: (
            col: string,
            val: unknown
          ) => Promise<{ error: { message: string } | null }>;
          not: (
            col: string,
            op: string,
            val: null
          ) => Promise<{ error: { message: string } | null }>;
        };
      };
    }
  ).from(tableName);
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.confirmPhrase !== CONFIRM_PHRASE) {
    return NextResponse.json(
      { error: `Confirmation phrase must exactly match "${CONFIRM_PHRASE}".` },
      { status: 400 }
    );
  }

  const mode = body.mode as "row" | "table" | "all_tables" | undefined;

  if (mode === "row") {
    const table = typeof body.table === "string" ? body.table.trim() : "";
    const pkColumn =
      typeof body.pkColumn === "string" ? body.pkColumn.trim() : "";
    const pkValue = body.pkValue;

    if (!isValidIdent(table) || !isValidIdent(pkColumn)) {
      return NextResponse.json(
        { error: "Invalid table or primary key column" },
        { status: 400 }
      );
    }
    if (pkValue === undefined || pkValue === null || pkValue === "") {
      return NextResponse.json(
        { error: "Primary key value is required" },
        { status: 400 }
      );
    }

    const { error } = await dynamicTable(auth.supabase, table)
      .delete()
      .eq(pkColumn, pkValue);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, mode, table });
  }

  const { data: schemaData, error: schemaErr } = await auth.supabase.rpc(
    "get_schema_connections"
  );
  if (schemaErr) {
    return NextResponse.json({ error: schemaErr.message }, { status: 500 });
  }

  const tables = ((schemaData as SchemaConnectionsPayload)?.tables ?? []).map(
    (t) => t
  );

  if (mode === "table") {
    const tableName = typeof body.table === "string" ? body.table.trim() : "";
    if (!isValidIdent(tableName)) {
      return NextResponse.json({ error: "Invalid table name" }, { status: 400 });
    }
    const meta = tables.find((t) => t.name === tableName);
    const filterCol =
      meta?.columns.find((c) => c.isPrimaryKey)?.name ??
      meta?.columns[0]?.name;

    if (!filterCol) {
      return NextResponse.json(
        { error: `Table "${tableName}" has no columns to filter.` },
        { status: 400 }
      );
    }

    const { error } = await dynamicTable(auth.supabase, tableName)
      .delete()
      .not(filterCol, "is", null);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, mode, table: tableName });
  }

  if (mode === "all_tables") {
    const tableMap = new Map(tables.map((t) => [t.name, t]));
    const orderedNames = [
      ...SAFE_DELETE_ORDER.filter((n) => tableMap.has(n)),
      ...tables
        .map((t) => t.name)
        .filter((n) => !SAFE_DELETE_ORDER.includes(n)),
    ];

    for (const tableName of orderedNames) {
      const meta = tableMap.get(tableName);
      const filterCol =
        meta?.columns.find((c) => c.isPrimaryKey)?.name ??
        meta?.columns[0]?.name;
      if (!filterCol) continue;

      const { error } = await dynamicTable(auth.supabase, tableName)
        .delete()
        .not(filterCol, "is", null);

      if (error) {
        return NextResponse.json(
          { error: `Failed clearing "${tableName}": ${error.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      mode,
      clearedTables: orderedNames,
    });
  }

  return NextResponse.json({ error: "Invalid delete mode" }, { status: 400 });
}
