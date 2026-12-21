"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  GitBranch,
  KeyRound,
  Layers,
  Link2,
  Maximize2,
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Table2,
  Zap,
} from "lucide-react";
import type {
  SchemaRelation,
  SchemaTable,
} from "@/app/api/developer/connection/route";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import {
  useSchemaConnectionsQuery,
  useTableSampleRowsQuery,
} from "@/lib/hooks/useSchemaConnections";

type ViewMode = "nodes" | "board";
type InspectorTab = "relations" | "rows";

interface NodePos {
  x: number;
  y: number;
}

const NODE_WIDTH = 276;
const HEADER_HEIGHT = 86;
const ROW_HEIGHT = 31;
const FOOTER_HEIGHT = 34;

const DEFAULT_POSITIONS: Record<string, NodePos> = {
  teams: { x: 48, y: 380 },
  samajam_settings: { x: 48, y: 740 },
  team_settings: { x: 440, y: 64 },
  team_leaders: { x: 440, y: 404 },
  students: { x: 440, y: 744 },
  programmes: { x: 440, y: 1084 },
  calendar_events: { x: 840, y: 64 },
  admin_todos: { x: 840, y: 404 },
  attendance_sessions: { x: 840, y: 744 },
  programme_roles: { x: 840, y: 1084 },
  admin_todo_subtasks: { x: 1240, y: 404 },
  attendance_records: { x: 1240, y: 744 },
};

function getInitialPositions(tables: SchemaTable[]): Record<string, NodePos> {
  const result: Record<string, NodePos> = {};
  let fallbackIndex = 0;
  for (const t of tables) {
    if (DEFAULT_POSITIONS[t.name]) {
      result[t.name] = { ...DEFAULT_POSITIONS[t.name] };
    } else {
      const col = fallbackIndex % 3;
      const row = Math.floor(fallbackIndex / 3);
      result[t.name] = {
        x: 60 + col * 340,
        y: 80 + row * 260,
      };
      fallbackIndex += 1;
    }
  }
  return result;
}

function getVisibleColumns(table: SchemaTable, expanded: boolean) {
  if (expanded) return table.columns;
  const keys = table.columns.filter((c) => c.isPrimaryKey || c.isForeignKey);
  const others = table.columns.filter((c) => !c.isPrimaryKey && !c.isForeignKey);
  return [...keys, ...others].slice(0, 5);
}

function buildCreateTableSql(
  table: SchemaTable,
  relations: SchemaRelation[]
): string {
  const lines = table.columns.map((col) => {
    const parts = [`  ${col.name} ${col.dataType}`];
    if (!col.nullable) parts.push("NOT NULL");
    if (col.defaultValue) parts.push(`DEFAULT ${col.defaultValue}`);
    if (col.isPrimaryKey) parts.push("PRIMARY KEY");
    const fk = relations.find(
      (r) => r.sourceTable === table.name && r.sourceColumn === col.name
    );
    if (fk) {
      parts.push(
        `REFERENCES public.${fk.targetTable}(${fk.targetColumn}) ON DELETE ${fk.deleteRule}`
      );
    }
    return parts.join(" ");
  });
  return `CREATE TABLE public.${table.name} (\n${lines.join(",\n")}\n);`;
}

export function ConnectionExplorerClient() {
  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useSchemaConnectionsQuery();

  const tables = useMemo(() => data?.tables ?? [], [data?.tables]);
  const relations = useMemo(() => data?.relations ?? [], [data?.relations]);

  const [viewMode, setViewMode] = useState<ViewMode>("nodes");
  const [selectedTableName, setSelectedTableName] = useState<string | null>(
    null
  );
  const [hoveredTableName, setHoveredTableName] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("relations");
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>(
    {}
  );
  const [animateFlow, setAnimateFlow] = useState(true);
  const [zoom, setZoom] = useState(0.8);
  const [boardSearch, setBoardSearch] = useState("");
  const [copiedSql, setCopiedSql] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [customPositions, setCustomPositions] = useState<
    Record<string, NodePos>
  >({});

  const positions = useMemo(
    () => ({ ...getInitialPositions(tables), ...customPositions }),
    [tables, customPositions]
  );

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

  const {
    data: sampleData,
    isLoading: isSampleLoading,
    isFetching: isSampleFetching,
  } = useTableSampleRowsQuery(
    inspectorOpen && inspectorTab === "rows" ? activeTableName : null
  );

  const canvasViewportRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    tableName: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handlePointerDownNode = (
    e: React.PointerEvent,
    tableName: string
  ) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const pos = positions[tableName] ?? { x: 40, y: 40 };
    dragRef.current = {
      tableName,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    setSelectedTableName(tableName);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMoveNode = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startClientX) / zoom;
    const dy = (e.clientY - drag.startClientY) / zoom;
    setCustomPositions((prev) => ({
      ...prev,
      [drag.tableName]: {
        x: Math.max(16, Math.round(drag.origX + dx)),
        y: Math.max(16, Math.round(drag.origY + dy)),
      },
    }));
  };

  const clampZoom = (next: number) =>
    Math.min(1.6, Math.max(0.35, Number(next.toFixed(2))));

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((z) => clampZoom(z + delta));
  };

  const handleFitToScreen = () => {
    const el = canvasViewportRef.current;
    if (!el) return;
    const fitX = (el.clientWidth - 32) / canvasBounds.width;
    const fitY = (el.clientHeight - 32) / canvasBounds.height;
    setZoom(clampZoom(Math.min(fitX, fitY, 1)));
    el.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  };

  const handlePointerUpNode = () => {
    dragRef.current = null;
  };

  const focusTable = hoveredTableName ?? activeTableName;

  const activeRelations = useMemo(() => {
    if (!activeTable) return { outgoing: [], incoming: [] };
    return {
      outgoing: relations.filter((r) => r.sourceTable === activeTable.name),
      incoming: relations.filter((r) => r.targetTable === activeTable.name),
    };
  }, [activeTable, relations]);

  const edgePaths = useMemo(() => {
    return relations
      .map((rel) => {
        const srcTable = tables.find((t) => t.name === rel.sourceTable);
        const tgtTable = tables.find((t) => t.name === rel.targetTable);
        if (!srcTable || !tgtTable) return null;

        const srcPos = positions[srcTable.name] ?? { x: 0, y: 0 };
        const tgtPos = positions[tgtTable.name] ?? { x: 0, y: 0 };

        const srcCols = getVisibleColumns(
          srcTable,
          Boolean(expandedTables[srcTable.name])
        );
        const tgtCols = getVisibleColumns(
          tgtTable,
          Boolean(expandedTables[tgtTable.name])
        );

        const srcIdx = Math.max(
          0,
          srcCols.findIndex((c) => c.name === rel.sourceColumn)
        );
        const tgtIdx = Math.max(
          0,
          tgtCols.findIndex((c) => c.name === rel.targetColumn)
        );

        const srcY = srcPos.y + HEADER_HEIGHT + srcIdx * ROW_HEIGHT + ROW_HEIGHT / 2;
        const tgtY = tgtPos.y + HEADER_HEIGHT + tgtIdx * ROW_HEIGHT + ROW_HEIGHT / 2;

        const goingRight = tgtPos.x >= srcPos.x;
        const x1 = goingRight ? srcPos.x + NODE_WIDTH : srcPos.x;
        const x2 = goingRight ? tgtPos.x : tgtPos.x + NODE_WIDTH;
        const dx = Math.max(60, Math.abs(x2 - x1) * 0.48);
        const c1x = goingRight ? x1 + dx : x1 - dx;
        const c2x = goingRight ? x2 - dx : x2 + dx;

        const d = `M ${x1} ${srcY} C ${c1x} ${srcY}, ${c2x} ${tgtY}, ${x2} ${tgtY}`;

        const isHighlighted =
          focusTable === rel.sourceTable || focusTable === rel.targetTable;
        const isOutgoing = focusTable === rel.sourceTable;

        return {
          rel,
          d,
          x1,
          y1: srcY,
          x2,
          y2: tgtY,
          isHighlighted,
          isOutgoing,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [relations, tables, positions, expandedTables, focusTable]);

  const canvasBounds = useMemo(() => {
    let maxX = 1380;
    let maxY = 960;
    for (const t of tables) {
      const p = positions[t.name];
      if (!p) continue;
      const visCols = getVisibleColumns(t, Boolean(expandedTables[t.name]));
      const h = HEADER_HEIGHT + visCols.length * ROW_HEIGHT + FOOTER_HEIGHT;
      maxX = Math.max(maxX, p.x + NODE_WIDTH + 80);
      maxY = Math.max(maxY, p.y + h + 80);
    }
    return { width: maxX, height: maxY };
  }, [tables, positions, expandedTables]);

  const filteredBoardTables = useMemo(() => {
    const q = boardSearch.trim().toLowerCase();
    if (!q) return tables;
    return tables.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.columns.some((c) => c.name.toLowerCase().includes(q))
    );
  }, [tables, boardSearch]);

  const handleCopySql = async (targetTable?: SchemaTable | null) => {
    const sql = targetTable
      ? buildCreateTableSql(targetTable, relations)
      : tables.map((t) => buildCreateTableSql(t, relations)).join("\n\n");
    try {
      await navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 1800);
      showToast(
        targetTable
          ? `Copied SQL for public.${targetTable.name}`
          : "Copied full schema SQL"
      );
    } catch {
      showToast("Clipboard unavailable");
    }
  };

  return (
    <AdminShell
      activeNavId="connection"
      selectedTeamId="all"
      onSelectTeam={() => undefined}
      toastMessage={toast}
    >
      <style jsx global>{`
        @keyframes schemaFlowDash {
          to {
            stroke-dashoffset: -24;
          }
        }
        .schema-edge-flow {
          stroke-dasharray: 6 6;
          animation: schemaFlowDash 1.15s linear infinite;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <div className="mt-5 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Workspace Header (matches reference UI) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-medium text-slate-500">Developer</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-900">Connection</span>
            {isFetching && !isLoading && (
              <span className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-[#234B84] ring-1 ring-sky-200/80">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" />
                Syncing
              </span>
            )}
          </div>

          {/* Center Nodes | Board Segmented Toggle */}
          <div
            role="group"
            aria-label="Schema view mode"
            className="inline-flex items-center rounded-xl bg-slate-100 p-1"
          >
            {(
              [
                { id: "nodes", label: "Nodes" },
                { id: "board", label: "Board" },
              ] as const
            ).map((tab) => {
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setViewMode(tab.id)}
                  className={`rounded-lg px-3.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-white text-slate-950 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Right Action Pills */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-slate-500 ${
                  isFetching ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              Refresh Schema
            </button>
            <button
              type="button"
              onClick={() => handleCopySql(null)}
              disabled={tables.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
            >
              {copiedSql ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              )}
              Export SQL
            </button>
            {!inspectorOpen && (
              <button
                type="button"
                onClick={() => setInspectorOpen(true)}
                aria-label="Open table inspector"
                className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
              >
                <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Main Split Body */}
        <div
          className={`grid grid-cols-1 ${
            inspectorOpen ? "xl:grid-cols-[minmax(0,1fr)_336px]" : ""
          }`}
        >
          {/* Left Workspace */}
          <div className="relative min-h-[780px] h-[calc(100vh-148px)] overflow-hidden bg-[#FAFBFD]">
            {isLoading ? (
              <div className="p-6">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-4 w-28 rounded bg-slate-200" />
                        <div className="h-5 w-16 rounded-full bg-slate-100" />
                      </div>
                      <div className="mt-3 h-8 rounded-lg bg-slate-100" />
                      <div className="mt-4 space-y-2">
                        <div className="h-4 w-full rounded bg-slate-100" />
                        <div className="h-4 w-5/6 rounded bg-slate-100" />
                        <div className="h-4 w-2/3 rounded bg-slate-100" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : isError ? (
              <div className="flex h-full min-h-[520px] flex-col items-center justify-center p-8 text-center">
                <Database className="h-10 w-10 text-rose-400" aria-hidden="true" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  Failed to introspect Supabase schema
                </h2>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  {error instanceof Error ? error.message : "Unknown error"}
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-4 rounded-xl bg-[#12161E] px-4 py-2 text-xs font-semibold text-white"
                >
                  Retry
                </button>
              </div>
            ) : viewMode === "nodes" ? (
              <>
                {/* Fixed Top-Left Status Pill */}
                <div className="absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-700 backdrop-blur">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  <span>
                    Live Postgres · {tables.length} tables · {relations.length}{" "}
                    links
                  </span>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setAnimateFlow((prev) => !prev)}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
                      animateFlow
                        ? "bg-sky-50 text-[#234B84]"
                        : "text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    <Zap className="h-3 w-3" aria-hidden="true" />
                    Flow {animateFlow ? "On" : "Off"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPositions({});
                      showToast("Node positions reset");
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset
                  </button>
                </div>

                {/* Fixed Bottom-Left Zoom Controls (no shadow) */}
                <div className="absolute bottom-4 left-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-700 backdrop-blur">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    title="Zoom out"
                    onClick={() => setZoom((z) => clampZoom(z - 0.1))}
                    disabled={zoom <= 0.35}
                    className="rounded-full p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    title="Reset zoom to 100%"
                    className="min-w-[46px] rounded-full px-1.5 py-0.5 text-center tabular-nums transition hover:bg-slate-100"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    title="Zoom in"
                    onClick={() => setZoom((z) => clampZoom(z + 0.1))}
                    disabled={zoom >= 1.6}
                    className="rounded-full p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label="Fit schema to view"
                    title="Fit to screen"
                    onClick={handleFitToScreen}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Maximize2 className="h-3 w-3" aria-hidden="true" />
                    Fit
                  </button>
                </div>

                <div
                  ref={canvasViewportRef}
                  onWheel={handleWheelZoom}
                  className="no-scrollbar relative h-full min-h-[780px] w-full overflow-auto"
                  style={{
                    backgroundImage:
                      "radial-gradient(#CBD5E1 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                >

                {/* Scaled Canvas Stage */}
                <div
                  className="relative origin-top-left"
                  style={{
                    width: canvasBounds.width * zoom,
                    height: canvasBounds.height * zoom,
                  }}
                >
                  <div
                    className="relative origin-top-left"
                    style={{
                      width: canvasBounds.width,
                      height: canvasBounds.height,
                      transform: `scale(${zoom})`,
                    }}
                  >
                    {/* Animated SVG Connection Layer */}
                    <svg
                      width={canvasBounds.width}
                      height={canvasBounds.height}
                      className="pointer-events-none absolute inset-0"
                    >
                      {edgePaths.map((edge) => {
                        const dimmed =
                          Boolean(focusTable) && !edge.isHighlighted;
                        const strokeColor = edge.isHighlighted
                          ? edge.isOutgoing
                            ? "#0EA5E9"
                            : "#10B981"
                          : "#CBD5E1";

                        return (
                          <g
                            key={edge.rel.id}
                            style={{
                              opacity: dimmed ? 0.22 : 1,
                              transition: "opacity 180ms ease",
                            }}
                          >
                            {/* Base smooth Bezier curve */}
                            <path
                              d={edge.d}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth={edge.isHighlighted ? 2.2 : 1.5}
                            />

                            {/* Animated flowing dashed overlay */}
                            {animateFlow && (
                              <path
                                d={edge.d}
                                fill="none"
                                stroke={
                                  edge.isHighlighted
                                    ? edge.isOutgoing
                                      ? "#38BDF8"
                                      : "#34D399"
                                    : "#94A3B8"
                                }
                                strokeWidth={edge.isHighlighted ? 2.4 : 1.4}
                                className="schema-edge-flow"
                                style={{
                                  opacity: edge.isHighlighted ? 0.95 : 0.45,
                                }}
                              />
                            )}

                            {/* Animated traveling pulse dot on highlighted edges */}
                            {animateFlow && edge.isHighlighted && (
                              <circle
                                r="3.5"
                                fill={edge.isOutgoing ? "#0284C7" : "#059669"}
                              >
                                <animateMotion
                                  dur="1.8s"
                                  repeatCount="indefinite"
                                  path={edge.d}
                                />
                              </circle>
                            )}

                            {/* Source & Target Port Circles */}
                            <circle
                              cx={edge.x1}
                              cy={edge.y1}
                              r="3.5"
                              fill="#FFFFFF"
                              stroke={strokeColor}
                              strokeWidth="1.8"
                            />
                            <circle
                              cx={edge.x2}
                              cy={edge.y2}
                              r="3.5"
                              fill="#FFFFFF"
                              stroke={strokeColor}
                              strokeWidth="1.8"
                            />
                          </g>
                        );
                      })}
                    </svg>

                    {/* Draggable Table Nodes */}
                    {tables.map((table) => {
                      const pos = positions[table.name] ?? { x: 40, y: 40 };
                      const isSelected = activeTableName === table.name;
                      const isExpanded = Boolean(expandedTables[table.name]);
                      const visibleCols = getVisibleColumns(table, isExpanded);
                      const isConnectedToFocus =
                        !focusTable ||
                        focusTable === table.name ||
                        relations.some(
                          (r) =>
                            (r.sourceTable === focusTable &&
                              r.targetTable === table.name) ||
                            (r.targetTable === focusTable &&
                              r.sourceTable === table.name)
                        );
                      const tableLinksCount = relations.filter(
                        (r) =>
                          r.sourceTable === table.name ||
                          r.targetTable === table.name
                      ).length;

                      return (
                        <div
                          key={table.name}
                          onPointerDown={(e) =>
                            handlePointerDownNode(e, table.name)
                          }
                          onPointerMove={handlePointerMoveNode}
                          onPointerUp={handlePointerUpNode}
                          onMouseEnter={() => setHoveredTableName(table.name)}
                          onMouseLeave={() => setHoveredTableName(null)}
                          style={{
                            left: pos.x,
                            top: pos.y,
                            width: NODE_WIDTH,
                            opacity: isConnectedToFocus ? 1 : 0.45,
                          }}
                          className={`absolute select-none rounded-2xl border bg-white transition-shadow duration-150 ${
                            isSelected
                              ? "z-10 border-sky-400 shadow-lg shadow-sky-950/10 ring-2 ring-sky-200/70"
                              : "border-slate-200/90 shadow-sm hover:border-slate-300 hover:shadow-md"
                          } cursor-grab active:cursor-grabbing`}
                        >
                          {/* Node Header */}
                          <div className="px-3.5 pt-3 pb-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1.5">
                                <Table2
                                  className="h-3.5 w-3.5 shrink-0 text-[#234B84]"
                                  aria-hidden="true"
                                />
                                <span className="truncate text-[13px] font-semibold text-slate-900">
                                  {table.name}
                                </span>
                              </div>
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                                  table.realtimeEnabled
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    table.realtimeEnabled
                                      ? "animate-pulse bg-emerald-500"
                                      : "bg-slate-400"
                                  }`}
                                />
                                {table.rowCount} rows
                              </span>
                            </div>

                            <div className="mt-2 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1 text-[10.5px] text-slate-500">
                              <span className="font-mono">
                                public.{table.name}
                              </span>
                              <span className="font-medium text-slate-600">
                                {table.rlsEnabled ? "RLS On" : "RLS Off"}
                              </span>
                            </div>
                          </div>

                          {/* Columns */}
                          <div className="border-t border-slate-100">
                            {visibleCols.map((col) => (
                              <div
                                key={col.name}
                                className="relative flex h-[31px] items-center justify-between px-3.5 text-[11.5px] hover:bg-sky-50/40"
                              >
                                {/* Left incoming handle on PK */}
                                {col.isPrimaryKey && (
                                  <span
                                    aria-hidden="true"
                                    className={`absolute -left-1.5 h-2.5 w-2.5 rounded-full border-2 bg-white ${
                                      isSelected
                                        ? "border-emerald-500"
                                        : "border-slate-300"
                                    }`}
                                  />
                                )}
                                {/* Right outgoing handle on FK */}
                                {col.isForeignKey && (
                                  <span
                                    aria-hidden="true"
                                    className={`absolute -right-1.5 h-2.5 w-2.5 rounded-full border-2 bg-white ${
                                      isSelected
                                        ? "border-sky-500"
                                        : "border-slate-300"
                                    }`}
                                  />
                                )}

                                <div className="flex min-w-0 items-center gap-1.5">
                                  {col.isPrimaryKey ? (
                                    <KeyRound
                                      className="h-3 w-3 shrink-0 text-amber-500"
                                      aria-hidden="true"
                                    />
                                  ) : col.isForeignKey ? (
                                    <Link2
                                      className="h-3 w-3 shrink-0 text-sky-500"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <span
                                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span
                                    className={`truncate font-mono ${
                                      col.isPrimaryKey || col.isForeignKey
                                        ? "font-semibold text-slate-800"
                                        : "text-slate-600"
                                    }`}
                                  >
                                    {col.name}
                                  </span>
                                </div>

                                <span className="ml-2 shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                                  {col.dataType}
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Footer */}
                          <div className="flex h-[34px] items-center justify-between border-t border-slate-100 px-3.5 text-[11px] text-slate-500">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedTables((prev) => ({
                                  ...prev,
                                  [table.name]: !prev[table.name],
                                }));
                              }}
                              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                              {table.columns.length} Columns
                            </button>
                            <span className="font-mono text-[10.5px] text-slate-400">
                              {tableLinksCount} links
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              </>
            ) : (
              /* Board Mode: Searchable Schema Cards */
              <div className="no-scrollbar h-full min-h-[780px] overflow-y-auto p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="relative w-full max-w-sm">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={boardSearch}
                      onChange={(e) => setBoardSearch(e.target.value)}
                      placeholder="Filter tables or columns..."
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <span className="text-xs text-slate-500">
                    Showing {filteredBoardTables.length} of {tables.length} tables
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredBoardTables.map((table) => {
                    const isSelected = activeTableName === table.name;
                    const tableRels = relations.filter(
                      (r) => r.sourceTable === table.name
                    );
                    return (
                      <div
                        key={table.name}
                        onClick={() => setSelectedTableName(table.name)}
                        className={`cursor-pointer rounded-2xl border bg-white p-4 transition ${
                          isSelected
                            ? "border-sky-400 ring-2 ring-sky-200/70"
                            : "border-slate-200/90 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Database
                              className="h-4 w-4 text-[#234B84]"
                              aria-hidden="true"
                            />
                            <h3 className="text-sm font-semibold text-slate-900">
                              public.{table.name}
                            </h3>
                          </div>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-700">
                            {table.rowCount} rows
                          </span>
                        </div>

                        <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/50">
                          {table.columns.map((col) => (
                            <div
                              key={col.name}
                              className="flex items-center justify-between px-3 py-1.5 text-xs"
                            >
                              <div className="flex items-center gap-1.5">
                                {col.isPrimaryKey ? (
                                  <KeyRound className="h-3 w-3 text-amber-500" />
                                ) : col.isForeignKey ? (
                                  <Link2 className="h-3 w-3 text-sky-500" />
                                ) : (
                                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                                )}
                                <span className="font-mono text-slate-800">
                                  {col.name}
                                </span>
                                {!col.nullable && (
                                  <span className="text-[10px] font-semibold text-slate-400">
                                    *
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-[11px] text-slate-500">
                                {col.dataType}
                              </span>
                            </div>
                          ))}
                        </div>

                        {tableRels.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {tableRels.map((rel) => (
                              <span
                                key={rel.id}
                                className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10.5px] font-medium text-[#234B84]"
                              >
                                <Link2 className="h-2.5 w-2.5" />
                                {rel.sourceColumn} → {rel.targetTable}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Inspector Sidebar (matches reference right panel) */}
          {inspectorOpen && activeTable && (
            <aside className="flex flex-col justify-between border-t border-slate-100 bg-white p-5 xl:border-l xl:border-t-0">
              <div>
                {/* Inspector Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      Table Inspector
                    </p>
                    <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-slate-900">
                      {activeTable.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectorOpen(false)}
                    aria-label="Close table inspector"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <PanelRightClose className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Inspector Sub-Tabs: Relations | Live Rows */}
                <div className="mt-4 flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectorTab("relations")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        inspectorTab === "relations"
                          ? "bg-slate-100 text-slate-900"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Relations
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectorTab("rows")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        inspectorTab === "rows"
                          ? "bg-slate-100 text-slate-900"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Live Rows
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {activeTable.rowCount} total
                  </span>
                </div>

                {/* List Section (Relations or Live Sample Rows) */}
                <div className="mt-3 max-h-[210px] space-y-2 overflow-y-auto pr-0.5">
                  {inspectorTab === "relations" ? (
                    activeRelations.outgoing.length === 0 &&
                    activeRelations.incoming.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                        Standalone configuration table (no foreign keys).
                      </div>
                    ) : (
                      <>
                        {activeRelations.outgoing.map((rel) => (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => setSelectedTableName(rel.targetTable)}
                            className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-left transition hover:border-sky-300 hover:bg-sky-50/40"
                          >
                            <div>
                              <p className="text-xs font-semibold text-slate-900">
                                → {rel.targetTable}
                              </p>
                              <p className="font-mono text-[10.5px] text-slate-500">
                                {rel.sourceColumn} → {rel.targetColumn}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="rounded-md bg-sky-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#234B84]">
                                Outgoing
                              </span>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {rel.deleteRule}
                              </p>
                            </div>
                          </button>
                        ))}
                        {activeRelations.incoming.map((rel) => (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => setSelectedTableName(rel.sourceTable)}
                            className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40"
                          >
                            <div>
                              <p className="text-xs font-semibold text-slate-900">
                                ← {rel.sourceTable}
                              </p>
                              <p className="font-mono text-[10.5px] text-slate-500">
                                {rel.sourceColumn} → {rel.targetColumn}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="rounded-md bg-emerald-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Incoming
                              </span>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {rel.deleteRule}
                              </p>
                            </div>
                          </button>
                        ))}
                      </>
                    )
                  ) : isSampleLoading || isSampleFetching ? (
                    <div className="space-y-2">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-12 animate-pulse rounded-xl bg-slate-100"
                        />
                      ))}
                    </div>
                  ) : (sampleData?.rows ?? []).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                      No rows currently stored in {activeTable.name}.
                    </div>
                  ) : (
                    (sampleData?.rows ?? []).map((row, idx) => {
                      const titleVal =
                        row.name ??
                        row.title ??
                        row.event_name ??
                        row.email ??
                        row.id ??
                        `Row ${idx + 1}`;
                      const subVal =
                        row.admission_no ??
                        row.short_name ??
                        row.team_id ??
                        row.status ??
                        row.date ??
                        "";
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900">
                              {String(titleVal)}
                            </p>
                            {subVal && (
                              <p className="truncate font-mono text-[10.5px] text-slate-500">
                                {String(subVal)}
                              </p>
                            )}
                          </div>
                          <span className="ml-2 shrink-0 rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
                            #{idx + 1}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Schema Rules Section */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <h3 className="text-xs font-semibold text-slate-900">Rules</h3>
                  <dl className="mt-2.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-400">Primary Key</dt>
                      <dd className="font-mono font-medium text-slate-800">
                        {activeTable.columns.find((c) => c.isPrimaryKey)?.name ??
                          "none"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-400">RLS Security</dt>
                      <dd className="inline-flex items-center gap-1 font-medium text-slate-800">
                        <ShieldCheck
                          className={`h-3.5 w-3.5 ${
                            activeTable.rlsEnabled
                              ? "text-emerald-600"
                              : "text-slate-400"
                          }`}
                        />
                        {activeTable.rlsEnabled
                          ? `Enabled (${activeTable.policyCount} policies)`
                          : "Disabled"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-400">Realtime</dt>
                      <dd className="inline-flex items-center gap-1 font-medium text-slate-800">
                        <Sparkles
                          className={`h-3.5 w-3.5 ${
                            activeTable.realtimeEnabled
                              ? "text-sky-600"
                              : "text-slate-400"
                          }`}
                        />
                        {activeTable.realtimeEnabled
                          ? "supabase_realtime"
                          : "Off"}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <dt className="text-slate-400">Key Badges</dt>
                      <dd className="flex flex-wrap justify-end gap-1">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {
                            activeTable.columns.filter((c) => c.isPrimaryKey)
                              .length
                          }{" "}
                          PK
                        </span>
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {
                            activeTable.columns.filter((c) => c.isForeignKey)
                              .length
                          }{" "}
                          FK
                        </span>
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {
                            activeTable.columns.filter((c) => !c.nullable)
                              .length
                          }{" "}
                          NOT NULL
                        </span>
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Live Metrics Strip */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <h3 className="text-xs font-semibold text-slate-900">
                    Live Summary
                  </h3>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-slate-50 py-2">
                      <p className="text-lg font-semibold tabular-nums text-slate-900">
                        {activeTable.rowCount}
                      </p>
                      <p className="text-[10.5px] text-slate-500">Rows</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 py-2">
                      <p className="text-lg font-semibold tabular-nums text-slate-900">
                        {activeTable.columns.length}
                      </p>
                      <p className="text-[10.5px] text-slate-500">Columns</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 py-2">
                      <p className="text-lg font-semibold tabular-nums text-slate-900">
                        {activeRelations.outgoing.length +
                          activeRelations.incoming.length}
                      </p>
                      <p className="text-[10.5px] text-slate-500">Links</p>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                    Drag nodes to rearrange the graph. Hover or select any table
                    to trace animated foreign-key flows.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleCopySql(activeTable)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#12161E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                <Layers className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                Copy {activeTable.name} SQL
              </button>
            </aside>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
