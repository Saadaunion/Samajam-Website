"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Database,
  Download,
  GitBranch,
  KeyRound,
  Link2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Table2,
  Trash2,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import {
  useDeleteDatabaseDataMutation,
  useSchemaConnectionsQuery,
  useTableSampleRowsQuery,
} from "@/lib/hooks/useSchemaConnections";

const DELETE_CONFIRM_PHRASE = "Delete Table Data";

type DatabaseTab = "data" | "details" | "usage";

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined) return "null";
  if (typeof val === "boolean") return val ? "true" : "false";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export function DatabaseExplorerClient() {
  const {
    data: schemaData,
    isLoading: isSchemaLoading,
    isFetching: isSchemaFetching,
    refetch: refetchSchema,
  } = useSchemaConnectionsQuery();

  const tables = useMemo(() => schemaData?.tables ?? [], [schemaData?.tables]);
  const relations = useMemo(
    () => schemaData?.relations ?? [],
    [schemaData?.relations]
  );

  const [selectedTableName, setSelectedTableName] = useState<string | null>(
    null
  );
  const [tableSearch, setTableSearch] = useState("");
  const [rowSearch, setRowSearch] = useState("");
  const [activeTab, setActiveTab] = useState<DatabaseTab>("data");
  const [usageScope, setUsageScope] = useState<"all" | "top4" | "realtime">(
    "all"
  );
  const [schemaExpanded, setSchemaExpanded] = useState(true);
  const [logFilter, setLogFilter] = useState<"all" | "realtime" | "rls">("all");
  const [toast, setToast] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    mode: "row" | "table" | "all_tables";
    table?: string;
    pkColumn?: string;
    pkValue?: string | number;
    label: string;
  } | null>(null);
  const [confirmPhraseInput, setConfirmPhraseInput] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteDatabaseMutation = useDeleteDatabaseDataMutation();

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const activeTableName = useMemo(() => {
    if (selectedTableName && tables.some((t) => t.name === selectedTableName)) {
      return selectedTableName;
    }
    return tables[0]?.name ?? null;
  }, [selectedTableName, tables]);

  const activeTable = useMemo(
    () => tables.find((t) => t.name === activeTableName) ?? null,
    [tables, activeTableName]
  );

  const primaryKeyCol = useMemo(
    () =>
      activeTable?.columns.find((c) => c.isPrimaryKey)?.name ??
      (activeTable?.columns.some((c) => c.name === "id") ? "id" : null),
    [activeTable]
  );

  const openDeleteDialog = (target: {
    mode: "row" | "table" | "all_tables";
    table?: string;
    pkColumn?: string;
    pkValue?: string | number;
    label: string;
  }) => {
    setDeleteTarget(target);
    setConfirmPhraseInput("");
    setDeleteError(null);
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget || confirmPhraseInput !== DELETE_CONFIRM_PHRASE) return;

    setDeleteError(null);
    try {
      await deleteDatabaseMutation.mutateAsync({
        mode: deleteTarget.mode,
        table: deleteTarget.table,
        pkColumn: deleteTarget.pkColumn,
        pkValue: deleteTarget.pkValue,
        confirmPhrase: confirmPhraseInput,
      });
      const msg =
        deleteTarget.mode === "all_tables"
          ? "Cleared all table data"
          : deleteTarget.mode === "table"
            ? `Cleared all rows from ${deleteTarget.table}`
            : `Deleted row from ${deleteTarget.table}`;
      setDeleteTarget(null);
      setConfirmPhraseInput("");
      showToast(msg);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete table data"
      );
    }
  };

  const {
    data: rowsData,
    isLoading: isRowsLoading,
    isFetching: isRowsFetching,
    refetch: refetchRows,
  } = useTableSampleRowsQuery(activeTableName, 50);

  const rows = useMemo(() => rowsData?.rows ?? [], [rowsData?.rows]);

  const filteredTables = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return tables;
    return tables.filter((t) => t.name.toLowerCase().includes(q));
  }, [tables, tableSearch]);

  const filteredRows = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      Object.values(row).some((val) =>
        formatCellValue(val).toLowerCase().includes(q)
      )
    );
  }, [rows, rowSearch]);

  const totalRows = useMemo(
    () => tables.reduce((acc, t) => acc + t.rowCount, 0),
    [tables]
  );
  const totalPolicies = useMemo(
    () => tables.reduce((acc, t) => acc + t.policyCount, 0),
    [tables]
  );
  const realtimeTablesCount = useMemo(
    () => tables.filter((t) => t.realtimeEnabled).length,
    [tables]
  );

  const topUsageTables = useMemo(() => {
    const sorted = [...tables].sort((a, b) => b.rowCount - a.rowCount);
    const top4 = sorted.slice(0, 4);
    const otherCount = sorted
      .slice(4)
      .reduce((acc, t) => acc + t.rowCount, 0);
    const colors = [
      "bg-[#2563EB]",
      "bg-sky-500",
      "bg-emerald-500",
      "bg-amber-400",
    ];
    const items = top4.map((t, idx) => ({
      name: t.name,
      count: t.rowCount,
      pct: totalRows > 0 ? Math.round((t.rowCount / totalRows) * 100) : 0,
      color: colors[idx] ?? "bg-slate-400",
    }));
    if (otherCount > 0) {
      items.push({
        name: "Other tables",
        count: otherCount,
        pct: totalRows > 0 ? Math.round((otherCount / totalRows) * 100) : 0,
        color: "bg-slate-300",
      });
    }
    return items;
  }, [tables, totalRows]);

  const handleExportCsv = () => {
    if (!activeTable || filteredRows.length === 0) {
      showToast("No rows available to export");
      return;
    }
    const cols = activeTable.columns.map((c) => c.name);
    const csvRows = [
      cols.join(","),
      ...filteredRows.map((row) =>
        cols
          .map((c) => {
            const raw = formatCellValue(row[c]).replace(/"/g, '""');
            return `"${raw}"`;
          })
          .join(",")
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeTable.name}-readonly.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredRows.length} row(s) from ${activeTable.name}`);
  };

  return (
    <AdminShell
      activeNavId="database"
      selectedTeamId="all"
      onSelectTeam={() => undefined}
      toastMessage={toast}
    >
      <div className="mt-5 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Catalog Breadcrumb Bar (Image 2 inspired) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-medium text-slate-500">Catalog</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
            <span className="font-medium text-slate-500">public</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
            <span className="font-semibold text-slate-900">
              {activeTable?.name ?? "loading..."}
            </span>
            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
              Read-only
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                refetchSchema();
                refetchRows();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-slate-500 ${
                  isSchemaFetching || isRowsFetching ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              Refresh
            </button>
            <button
              type="button"
              disabled={!activeTable || activeTable.rowCount === 0}
              onClick={() =>
                activeTable &&
                openDeleteDialog({
                  mode: "table",
                  table: activeTable.name,
                  label: `All ${activeTable.rowCount} row(s) in public.${activeTable.name}`,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Table
            </button>
            <button
              type="button"
              disabled={tables.length === 0 || totalRows === 0}
              onClick={() =>
                openDeleteDialog({
                  mode: "all_tables",
                  label: `All data across ${tables.length} tables (${totalRows} total rows)`,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All Tables
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!activeTable || filteredRows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#12161E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Main Split Layout: Left Schema Tree + Right Table Viewer */}
        <div className="grid min-h-[700px] grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)]">
          {/* Left Catalog Tree (Image 2 style) */}
          <aside className="border-b border-slate-100 bg-slate-50/40 p-4 lg:border-b-0 lg:border-r">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Type to search tables..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="mt-4">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Samajam Postgres
              </p>

              <button
                type="button"
                onClick={() => setSchemaExpanded((prev) => !prev)}
                className="mt-2 flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <span className="flex items-center gap-1.5">
                  {schemaExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <Database className="h-3.5 w-3.5 text-[#234B84]" />
                  <span>public</span>
                </span>
                <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-slate-600">
                  {filteredTables.length}
                </span>
              </button>

              {schemaExpanded && (
                <div className="mt-1 space-y-0.5 pl-4">
                  {isSchemaLoading ? (
                    <div className="space-y-1.5 py-2">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-7 animate-pulse rounded-lg bg-slate-200/60"
                        />
                      ))}
                    </div>
                  ) : (
                    filteredTables.map((t) => {
                      const active = t.name === activeTableName;
                      return (
                        <button
                          key={t.name}
                          type="button"
                          onClick={() => {
                            setSelectedTableName(t.name);
                            setRowSearch("");
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                            active
                              ? "bg-white font-semibold text-slate-950 shadow-2xs ring-1 ring-slate-200/80"
                              : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <Table2
                              className={`h-3.5 w-3.5 shrink-0 ${
                                active ? "text-[#234B84]" : "text-slate-400"
                              }`}
                            />
                            <span className="truncate text-[12px]">
                              {t.name}
                            </span>
                          </span>
                          <span className="ml-2 shrink-0 text-[10.5px] tabular-nums text-slate-400">
                            {t.rowCount}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-slate-200/70 pt-4">
              <Link
                href="/admin/connection"
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:text-[#234B84]"
              >
                <span className="flex items-center gap-2">
                  <GitBranch className="h-3.5 w-3.5 text-sky-600" />
                  Schema Connections
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              </Link>
            </div>
          </aside>

          {/* Right Main Content */}
          <div className="min-w-0 p-5 sm:p-6">
            {/* Horizontal Pill Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div
                role="tablist"
                aria-label="Database explorer views"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1"
              >
                {(
                  [
                    { id: "data", label: "Sample Data" },
                    { id: "details", label: "Schema Details" },
                    { id: "usage", label: "Storage & Usage" },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeTab === "data" && (
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={rowSearch}
                    onChange={(e) => setRowSearch(e.target.value)}
                    placeholder="Filter loaded rows..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* TAB 1: SAMPLE DATA (READ-ONLY LIVE TABLE) */}
            {activeTab === "data" && (
              <div className="mt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Showing{" "}
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {filteredRows.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {activeTable?.rowCount ?? 0}
                    </span>{" "}
                    live row(s) in{" "}
                    <span className="font-semibold text-slate-800">
                      public.{activeTable?.name ?? "—"}
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Admin delete protected · Type confirmation required
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-200/90">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-slate-50/90 text-[11px] font-semibold text-slate-600">
                      <tr>
                        <th className="w-10 border-b border-r border-slate-200/80 px-3 py-2.5 text-center text-slate-400">
                          #
                        </th>
                        {(activeTable?.columns ?? []).map((col) => (
                          <th
                            key={col.name}
                            className="whitespace-nowrap border-b border-r border-slate-200/80 px-3.5 py-2.5 last:border-r-0"
                          >
                            <div className="flex items-center gap-1.5">
                              {col.isPrimaryKey ? (
                                <KeyRound className="h-3 w-3 text-amber-500" />
                              ) : col.isForeignKey ? (
                                <Link2 className="h-3 w-3 text-sky-500" />
                              ) : null}
                              <span>{col.name}</span>
                              <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-normal text-slate-500">
                                {col.dataType}
                              </span>
                            </div>
                          </th>
                        ))}
                        {primaryKeyCol && (
                          <th className="w-16 border-b border-slate-200/80 px-3 py-2.5 text-right text-slate-500">
                            Delete
                          </th>
                        )}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 bg-white">
                      {isRowsLoading || isSchemaLoading ? (
                        Array.from({ length: 6 }).map((_, idx) => (
                          <tr key={idx} className="animate-pulse">
                            <td className="border-r border-slate-100 px-3 py-3">
                              <div className="mx-auto h-3 w-4 rounded bg-slate-100" />
                            </td>
                            {(activeTable?.columns ?? [{ name: "a" }, { name: "b" }, { name: "c" }]).map(
                              (col) => (
                                <td
                                  key={col.name}
                                  className="border-r border-slate-100 px-3.5 py-3 last:border-r-0"
                                >
                                  <div className="h-3.5 w-24 rounded bg-slate-100" />
                                </td>
                              )
                            )}
                          </tr>
                        ))
                      ) : filteredRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={(activeTable?.columns.length ?? 0) + 1}
                            className="px-4 py-12 text-center text-xs text-slate-500"
                          >
                            No rows match the current filter.
                          </td>
                        </tr>
                      ) : (
                        filteredRows.map((row, idx) => (
                          <tr
                            key={idx}
                            className="transition hover:bg-sky-50/35"
                          >
                            <td className="border-r border-slate-100 px-3 py-2.5 text-center text-[11.5px] text-slate-400 tabular-nums">
                              {idx + 1}
                            </td>
                            {(activeTable?.columns ?? []).map((col) => {
                              const raw = row[col.name];
                              const text = formatCellValue(raw);
                              const isNull = raw === null || raw === undefined;
                              return (
                                <td
                                  key={col.name}
                                  title={text}
                                  className="max-w-[260px] truncate border-r border-slate-100 px-3.5 py-2.5 text-[12px] last:border-r-0"
                                >
                                  {isNull ? (
                                    <span className="italic text-slate-300">
                                      null
                                    </span>
                                  ) : typeof raw === "boolean" ? (
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                        raw
                                          ? "bg-emerald-50 text-emerald-700"
                                          : "bg-slate-100 text-slate-600"
                                      }`}
                                    >
                                      {text}
                                    </span>
                                  ) : (
                                    <span className="text-slate-800">
                                      {text}
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                            {primaryKeyCol && activeTable && (
                              <td className="px-3 py-2 text-right">
                                <button
                                  type="button"
                                  aria-label={`Delete row ${idx + 1} from ${activeTable.name}`}
                                  onClick={() => {
                                    const pkVal = row[primaryKeyCol];
                                    if (
                                      pkVal === undefined ||
                                      pkVal === null
                                    ) {
                                      return;
                                    }
                                    openDeleteDialog({
                                      mode: "row",
                                      table: activeTable.name,
                                      pkColumn: primaryKeyCol,
                                      pkValue: pkVal as string | number,
                                      label: `Row (${primaryKeyCol}: ${String(pkVal)}) in public.${activeTable.name}`,
                                    });
                                  }}
                                  className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: SCHEMA DETAILS */}
            {activeTab === "details" && activeTable && (
              <div className="mt-5 space-y-5">
                <div className="overflow-x-auto rounded-2xl border border-slate-200/90">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-slate-50/90 text-[11px] font-semibold text-slate-500">
                      <tr>
                        <th className="border-b border-r border-slate-200/80 px-4 py-2.5">
                          Column
                        </th>
                        <th className="border-b border-r border-slate-200/80 px-4 py-2.5">
                          Type
                        </th>
                        <th className="border-b border-r border-slate-200/80 px-4 py-2.5">
                          Nullable
                        </th>
                        <th className="border-b border-r border-slate-200/80 px-4 py-2.5">
                          Key
                        </th>
                        <th className="border-b border-slate-200/80 px-4 py-2.5">
                          Default
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {activeTable.columns.map((col) => (
                        <tr key={col.name} className="hover:bg-slate-50/70">
                          <td className="border-r border-slate-100 px-4 py-2.5 font-semibold text-slate-900">
                            {col.name}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-2.5 text-slate-600">
                            {col.dataType}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-2.5 text-slate-600">
                            {col.nullable ? "YES" : "NO"}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-2.5">
                            {col.isPrimaryKey ? (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700">
                                PK
                              </span>
                            ) : col.isForeignKey ? (
                              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10.5px] font-semibold text-[#234B84]">
                                FK
                              </span>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                          <td className="max-w-[240px] truncate px-4 py-2.5 text-[11.5px] text-slate-500">
                            {col.defaultValue ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: STORAGE & USAGE (Images 1 & 3 inspired) */}
            {activeTab === "usage" && (
              <div className="mt-5 space-y-5">
                {/* Metadata Strip (Image 3 style) */}
                <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:grid-cols-4">
                  <div>
                    <p className="text-[11px] text-slate-400">Engine</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-900">
                      PostgreSQL (Supabase)
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Status</p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Active &amp; Healthy
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Realtime</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-900">
                      {realtimeTablesCount} / {tables.length} tables
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Access Mode</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-900">
                      Read-Only Explorer
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                  {/* Usage Breakdown Card (Image 1 clone in Samajam theme) */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs xl:col-span-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Samajam Postgres
                        </h3>
                        <p className="text-xs text-slate-500">
                          Live cluster · Read-only explorer
                        </p>
                      </div>
                      <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 text-[11px] font-medium">
                        {(
                          [
                            { id: "all", label: "All tables" },
                            { id: "top4", label: "Top 4" },
                            { id: "realtime", label: "Realtime" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setUsageScope(opt.id)}
                            className={`rounded-lg px-2 py-1 transition ${
                              usageScope === opt.id
                                ? "bg-white font-semibold text-slate-900 shadow-2xs"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-baseline justify-between">
                      <p className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
                        {totalRows}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          live records
                        </span>
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-slate-900">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                        {tables.length > 0
                          ? Math.round((realtimeTablesCount / tables.length) * 100)
                          : 100}
                        %
                      </span>
                    </div>

                    {/* Multi-Segment Bar */}
                    <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      {topUsageTables.map((item) => (
                        <div
                          key={item.name}
                          style={{ width: `${Math.max(5, item.pct)}%` }}
                          className={`${item.color} border-r border-white last:border-r-0`}
                        />
                      ))}
                    </div>

                    <div className="mt-4 space-y-2.5 text-xs">
                      {topUsageTables
                        .filter((item) =>
                          usageScope === "top4"
                            ? item.name !== "Other tables"
                            : usageScope === "realtime"
                              ? tables.find((t) => t.name === item.name)
                                  ?.realtimeEnabled ?? true
                              : true
                        )
                        .map((item) => (
                          <div
                            key={item.name}
                            className="flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2 w-2 rounded-full ${item.color}`}
                              />
                              <span className="text-slate-700">{item.name}</span>
                            </div>
                            <div className="flex items-center gap-3 tabular-nums">
                              <span className="font-semibold text-slate-900">
                                {item.count}
                              </span>
                              <span className="w-8 text-right text-slate-400">
                                {item.pct}%
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>

                    {/* Per-table Mini Bar Chart (Image 1 style) */}
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Per table</span>
                        <span className="text-slate-500">
                          Avg{" "}
                          <span className="font-semibold tabular-nums text-slate-900">
                            {tables.length > 0
                              ? Math.round(totalRows / tables.length)
                              : 0}
                          </span>{" "}
                          / table
                        </span>
                      </div>
                      <div className="mt-2.5 flex h-10 items-end gap-1">
                        {tables.map((t) => {
                          const maxRow = Math.max(
                            1,
                            ...tables.map((x) => x.rowCount)
                          );
                          const hPct = Math.max(
                            16,
                            Math.round((t.rowCount / maxRow) * 100)
                          );
                          return (
                            <div
                              key={t.name}
                              title={`${t.name}: ${t.rowCount} rows`}
                              style={{ height: `${hPct}%` }}
                              className="flex-1 rounded-t-sm bg-slate-200 transition hover:bg-[#2563EB]"
                            />
                          );
                        })}
                      </div>
                    </div>

                    {/* 3-Column Bottom Progress Strip */}
                    <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-xs">
                      <div>
                        <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          Tables
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        </p>
                        <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                          {tables.length}{" "}
                          <span className="font-normal text-slate-400">
                            of {tables.length}
                          </span>
                        </p>
                        <div className="mt-1.5 h-1 w-full rounded-full bg-slate-900" />
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Realtime</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                          {realtimeTablesCount}{" "}
                          <span className="font-normal text-slate-400">
                            of {tables.length}
                          </span>
                        </p>
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            style={{
                              width: `${
                                tables.length > 0
                                  ? Math.round(
                                      (realtimeTablesCount / tables.length) *
                                        100
                                    )
                                  : 100
                              }%`,
                            }}
                            className="h-full rounded-full bg-slate-900"
                          />
                        </div>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Policies</p>
                        <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                          {totalPolicies}{" "}
                          <span className="font-normal text-slate-400">
                            of ∞
                          </span>
                        </p>
                        <div
                          className="mt-1.5 h-1 w-full rounded-full bg-slate-100"
                          style={{
                            backgroundImage:
                              "repeating-linear-gradient(-45deg, #E2E8F0, #E2E8F0 4px, #F8FAFC 4px, #F8FAFC 8px)",
                          }}
                        />
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <span className="h-2 w-2 rounded-full bg-sky-500 ring-4 ring-sky-100" />
                        Read-only active
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          refetchSchema();
                          refetchRows();
                          showToast("Refreshed live Postgres metrics");
                        }}
                        className="rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                      >
                        Refresh data
                      </button>
                    </div>
                  </div>

                  {/* Table Audit / Sync Logs (Image 3 Build Logs style) */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 xl:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Schema &amp; Sync Logs
                      </h3>
                      <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 p-1 text-[11px] font-semibold">
                        {(
                          [
                            { id: "all", label: `All (${tables.length})` },
                            {
                              id: "realtime",
                              label: `Realtime (${realtimeTablesCount})`,
                            },
                            {
                              id: "rls",
                              label: `RLS (${tables.filter((t) => t.rlsEnabled).length})`,
                            },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setLogFilter(f.id)}
                            className={`rounded-full px-2.5 py-0.5 transition ${
                              logFilter === f.id
                                ? "bg-[#12161E] text-white"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 max-h-[300px] divide-y divide-slate-100 overflow-y-auto text-xs">
                      {tables
                        .filter((t) => {
                          if (logFilter === "realtime") return t.realtimeEnabled;
                          if (logFilter === "rls") return t.rlsEnabled;
                          return true;
                        })
                        .map((t) => (
                          <div
                            key={t.name}
                            className="flex items-center justify-between gap-3 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              {t.rlsEnabled ? (
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              ) : (
                                <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                              )}
                              <span className="truncate text-slate-800">
                                public.{t.name}
                              </span>
                            </div>
                            <span className="shrink-0 text-slate-500">
                              {t.rowCount} rows · {t.policyCount} policies ·{" "}
                              {t.realtimeEnabled ? "realtime on" : "standard"}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Strict Security Confirmation Modal */}
      <AdminModal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteDatabaseMutation.isPending) {
            setDeleteTarget(null);
            setConfirmPhraseInput("");
            setDeleteError(null);
          }
        }}
        title="Confirm Database Deletion"
        subtitle="This action permanently removes records from Postgres and cannot be undone."
        size="md"
      >
        {deleteTarget && (
          <form onSubmit={handleConfirmDelete} className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-3.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <div className="text-xs text-rose-900">
                <p className="font-semibold">Target to delete:</p>
                <p className="mt-1 break-all font-medium">{deleteTarget.label}</p>
              </div>
            </div>

            {deleteError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700"
              >
                {deleteError}
              </div>
            )}

            <div>
              <label
                htmlFor="db-delete-confirm-input"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                Type{" "}
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-rose-700 select-all">
                  {DELETE_CONFIRM_PHRASE}
                </span>{" "}
                to enable delete:
              </label>
              <input
                id="db-delete-confirm-input"
                type="text"
                autoFocus
                value={confirmPhraseInput}
                onChange={(e) => setConfirmPhraseInput(e.target.value)}
                placeholder={DELETE_CONFIRM_PHRASE}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleteDatabaseMutation.isPending}
                onClick={() => {
                  setDeleteTarget(null);
                  setConfirmPhraseInput("");
                }}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  confirmPhraseInput !== DELETE_CONFIRM_PHRASE ||
                  deleteDatabaseMutation.isPending
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {deleteDatabaseMutation.isPending
                  ? "Deleting..."
                  : deleteTarget.mode === "all_tables"
                    ? "Delete All Tables Data"
                    : deleteTarget.mode === "table"
                      ? "Delete Table Data"
                      : "Delete Row"}
              </button>
            </div>
          </form>
        )}
      </AdminModal>
    </AdminShell>
  );
}
