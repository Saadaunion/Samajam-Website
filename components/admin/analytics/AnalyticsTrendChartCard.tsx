"use client";

import React, { useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  TEAM_META_LIST,
  type AnalyticsTimeframe,
  type MonthlyTrendPoint,
  type TeamVisualMeta,
} from "@/lib/analytics-mock-data";

export interface DynamicTrendPoint extends MonthlyTrendPoint {
  teamScores?: Record<string, number>;
}

interface AnalyticsTrendChartCardProps {
  points: DynamicTrendPoint[];
  teams?: TeamVisualMeta[];
  timeframe: AnalyticsTimeframe;
  onTimeframeChange: (tf: AnalyticsTimeframe) => void;
  teamFilter: string;
  onSelectTeam: (teamId: string) => void;
}

const SVG_W = 640;
const SVG_H = 224;
const PAD_X = 12;
const PAD_TOP = 14;
const PAD_BOTTOM = 14;
const MIN_Y = 60;
const MAX_Y = 100;
const Y_TICKS = [100, 90, 80, 70, 60] as const;

function clampVal(pct: number): number {
  return Math.max(MIN_Y, Math.min(MAX_Y, pct));
}

function yForPct(pct: number): number {
  const ratio = (MAX_Y - clampVal(pct)) / (MAX_Y - MIN_Y);
  return PAD_TOP + ratio * (SVG_H - PAD_TOP - PAD_BOTTOM);
}

function yPercent(pct: number): number {
  return (yForPct(pct) / SVG_H) * 100;
}

function buildSmoothSplinePath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(
      1
    )} ${pts[1].y.toFixed(1)}`;
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const tension = 0.22;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = Math.max(
      PAD_TOP,
      Math.min(SVG_H - PAD_BOTTOM, p1.y + (p2.y - p0.y) * tension)
    );
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = Math.max(
      PAD_TOP,
      Math.min(SVG_H - PAD_BOTTOM, p2.y - (p3.y - p1.y) * tension)
    );

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(
      1
    )} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}

export function AnalyticsTrendChartCard({
  points,
  teams,
  timeframe,
  onTimeframeChange,
  teamFilter,
  onSelectTeam,
}: AnalyticsTrendChartCardProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [calloutDismissed, setCalloutDismissed] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);

  const teamList = useMemo(
    () => (teams && teams.length > 0 ? teams : TEAM_META_LIST),
    [teams]
  );

  const teamMetaMap = useMemo(() => {
    const map: Record<string, TeamVisualMeta> = {};
    for (const t of teamList) {
      map[t.id] = t;
    }
    return map;
  }, [teamList]);

  const primarySeriesKey: string =
    teamFilter !== "all" && teamMetaMap[teamFilter] ? teamFilter : "overall";

  const coords = useMemo(() => {
    const n = Math.max(1, points.length);
    const usableW = SVG_W - PAD_X * 2;
    return points.map((pt, idx) => {
      const x = n === 1 ? SVG_W / 2 : PAD_X + (idx / (n - 1)) * usableW;
      const xPct = (x / SVG_W) * 100;

      // Primary series: active selected team or overall peak curve
      const primaryVal =
        primarySeriesKey === "overall"
          ? Math.min(97, pt.overall + 4.2)
          : (pt.teamScores?.[primarySeriesKey] ??
             (pt as unknown as Record<string, number>)[primarySeriesKey] ??
             pt.overall);

      // Secondary blue comparison trajectory
      const secondaryVal =
        primarySeriesKey === "overall" ? pt.overall : pt.overall;

      // Baseline reference wave
      const baselineWave = 73.5 + Math.sin(idx * 0.9 + 0.4) * 4.5;

      return {
        pt,
        x,
        xPct,
        primaryVal,
        secondaryVal,
        baselineVal: baselineWave,
        yPrimary: yForPct(primaryVal),
        yPrimaryPct: yPercent(primaryVal),
        ySecondary: yForPct(secondaryVal),
        yBaseline: yForPct(baselineWave),
      };
    });
  }, [points, primarySeriesKey]);

  const primaryPath = useMemo(
    () =>
      buildSmoothSplinePath(
        coords.map((c) => ({ x: c.x, y: c.yPrimary }))
      ),
    [coords]
  );

  const secondaryPath = useMemo(
    () =>
      buildSmoothSplinePath(
        coords.map((c) => ({ x: c.x, y: c.ySecondary }))
      ),
    [coords]
  );

  const baselinePath = useMemo(
    () =>
      buildSmoothSplinePath(
        coords.map((c) => ({ x: c.x, y: c.yBaseline }))
      ),
    [coords]
  );

  const primaryColorHex =
    primarySeriesKey === "overall"
      ? "#E8841E"
      : teamMetaMap[primarySeriesKey]?.strokeHex ?? "#E8841E";

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = chartRef.current;
    if (!el || coords.length === 0) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = (e.clientX - rect.left) / rect.width;
    const idx = Math.round(relX * (coords.length - 1));
    setHoveredIdx(Math.max(0, Math.min(coords.length - 1, idx)));
    if (calloutDismissed) setCalloutDismissed(false);
  };

  const defaultPinIdx = Math.max(0, coords.length - 2);
  const activeIdx =
    hoveredIdx !== null && hoveredIdx < coords.length
      ? hoveredIdx
      : defaultPinIdx;
  const activeCoord = coords[activeIdx];
  const deltaVsBaseline = activeCoord
    ? activeCoord.primaryVal - activeCoord.baselineVal
    : 0;

  const visibleXLabels = useMemo(() => {
    if (coords.length <= 8) return coords;
    const step = Math.ceil((coords.length - 1) / 6);
    return coords.filter(
      (_, idx) => idx === 0 || idx === coords.length - 1 || idx % step === 0
    );
  }, [coords]);

  const placeCalloutLeft = activeCoord ? activeCoord.xPct > 46 : true;

  const insights = useMemo(() => {
    if (coords.length === 0) {
      return {
        peakLabel: "—",
        peakVal: 0,
        deltaFromStart: 0,
        leadingTeamName: "Haritha",
        leadingTeamVal: 0,
        aboveTargetCount: 0,
      };
    }

    let peak = coords[0];
    let aboveTargetCount = 0;
    for (const c of coords) {
      if (c.primaryVal >= peak.primaryVal) peak = c;
      if (c.primaryVal >= 85) aboveTargetCount += 1;
    }

    const deltaFromStart =
      coords[coords.length - 1].primaryVal - coords[0].primaryVal;

    const latestPt = points[points.length - 1];
    let bestTeam = teamList[0];
    let bestVal = -1;
    for (const t of teamList) {
      const val =
        latestPt.teamScores?.[t.id] ??
        (latestPt as unknown as Record<string, number>)[t.id] ??
        0;
      if (val > bestVal) {
        bestVal = val;
        bestTeam = t;
      }
    }

    return {
      peakLabel: peak.pt.label,
      peakVal: peak.primaryVal,
      deltaFromStart,
      leadingTeamName: bestTeam?.shortName ?? "—",
      leadingTeamVal: bestVal,
      aboveTargetCount,
    };
  }, [coords, points, teamList]);

  return (
    <article className="flex flex-col justify-between rounded-[26px] border border-white/90 bg-gradient-to-b from-white to-[#F4F6FA] p-6 shadow-xl shadow-blue-950/10 ring-1 ring-slate-200/60 lg:col-span-8">
      <div>
        {/* Header Row: Title + Compact Team Pills + Dark Pill Timeframe Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[17px] font-medium tracking-tight text-slate-800">
              Samajam Activity
            </h2>

            <div
              role="group"
              aria-label="Chart team filter legend"
              className="flex flex-wrap items-center gap-1"
            >
              <button
                type="button"
                onClick={() => onSelectTeam("all")}
                aria-pressed={teamFilter === "all"}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                  teamFilter === "all"
                    ? "bg-slate-900 font-semibold text-white"
                    : "bg-white/80 text-slate-600 ring-1 ring-slate-200/80 hover:bg-white"
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#E8841E]"
                  aria-hidden="true"
                />
                Overall
              </button>

              {teamList.map((team) => {
                const active = teamFilter === team.id;
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => onSelectTeam(active ? "all" : team.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? "bg-slate-900 font-semibold text-white"
                        : "bg-white/80 text-slate-600 ring-1 ring-slate-200/80 hover:bg-white"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${team.dotClass}`}
                      aria-hidden="true"
                    />
                    {team.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            role="group"
            aria-label="Chart timeframe"
            className="inline-flex items-center gap-1.5"
          >
            {(
              [
                { id: "quarter", label: "Weekly" },
                { id: "term", label: "Monthly" },
                { id: "year", label: "Yearly" },
              ] as const
            ).map((opt) => {
              const active = timeframe === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTimeframeChange(opt.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-[#18181B] text-white shadow-sm"
                      : "bg-white text-slate-600 ring-1 ring-slate-200/80 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart Canvas: Y-Axis + Multi-Spline Stage */}
        <div className="mt-6 flex items-stretch gap-2">
          {/* Left Y-Axis Labels */}
          <div
            aria-hidden="true"
            className="flex w-8 shrink-0 flex-col justify-between py-2 text-xs font-medium tabular-nums text-slate-500"
          >
            {Y_TICKS.map((tick) => (
              <span key={tick}>{tick}</span>
            ))}
          </div>

          {/* Interactive Plot Area */}
          <div
            ref={chartRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoveredIdx(null)}
            onClick={() => {
              if (calloutDismissed) setCalloutDismissed(false);
            }}
            className="relative h-[224px] flex-1 cursor-crosshair select-none"
          >
            {/* 2 Diagonal-Hatched Rounded Background Zones */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-2 bottom-2 left-[3%] w-[28%] rounded-2xl"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(-45deg, rgba(148,163,184,0.20) 0px, rgba(148,163,184,0.20) 1px, transparent 1px, transparent 6px)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-2 bottom-2 left-[55%] w-[26%] rounded-2xl"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(-45deg, rgba(148,163,184,0.20) 0px, rgba(148,163,184,0.20) 1px, transparent 1px, transparent 6px)",
              }}
            />

            {/* Horizontal Dashed Gridlines */}
            {Y_TICKS.map((tick) => (
              <div
                key={tick}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-300/75"
                style={{ top: `${yPercent(tick)}%` }}
              />
            ))}

            {/* Smooth Cubic Bezier SVG Splines */}
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              {/* Baseline Reference Curve */}
              <path
                d={baselinePath}
                fill="none"
                stroke="#9CA3AF"
                strokeWidth="1.45"
                vectorEffect="non-scaling-stroke"
              />

              {/* Secondary Comparison Curve */}
              <path
                d={secondaryPath}
                fill="none"
                stroke="#2563EB"
                strokeWidth="2.2"
                vectorEffect="non-scaling-stroke"
              />

              {/* Primary Highlight Peak Curve */}
              <path
                d={primaryPath}
                fill="none"
                stroke={primaryColorHex}
                strokeWidth="2.65"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Vertical Lollipop Pin + Round Dot */}
            {activeCoord && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2 z-10 w-[1.5px] transition-[left,top] duration-75 ease-out"
                  style={{
                    left: `${activeCoord.xPct}%`,
                    top: `${Math.max(4, activeCoord.yPrimaryPct - 7)}%`,
                    backgroundColor: primaryColorHex,
                  }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute z-20 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-white/85 shadow-sm transition-[left,top] duration-75 ease-out"
                  style={{
                    left: `${activeCoord.xPct}%`,
                    top: `${Math.max(4, activeCoord.yPrimaryPct - 7)}%`,
                    backgroundColor: primaryColorHex,
                  }}
                />
              </>
            )}

            {/* Dismissible Frosted Glass Callout Card */}
            {activeCoord && !calloutDismissed && (
              <div
                className="absolute top-[45%] z-30 min-w-[205px] -translate-y-1/2 rounded-[18px] border border-white bg-white/82 px-5 py-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.09)] backdrop-blur-md transition-[left,right] duration-100"
                style={
                  placeCalloutLeft
                    ? {
                        right: `calc(${100 - activeCoord.xPct}% + 20px)`,
                        maxWidth: "240px",
                      }
                    : {
                        left: `calc(${activeCoord.xPct}% + 20px)`,
                        maxWidth: "240px",
                      }
                }
              >
                <button
                  type="button"
                  aria-label="Dismiss peak activity callout"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCalloutDismissed(true);
                  }}
                  className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>

                <p className="text-[24px] font-semibold leading-tight tracking-tight tabular-nums text-slate-950">
                  {deltaVsBaseline >= 0 ? "+" : ""}
                  {deltaVsBaseline.toFixed(2)}%
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {primarySeriesKey === "overall"
                    ? "Samajam Attendance"
                    : teamMetaMap[primarySeriesKey]?.name}{" "}
                  ({activeCoord.primaryVal.toFixed(1)}% · {activeCoord.pt.label})
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom X-Axis Labels (Snug beneath chart stage) */}
        <div className="ml-10 mt-2.5 flex items-center justify-between text-xs font-medium tabular-nums text-slate-500">
          {visibleXLabels.map((c) => {
            const isCurrent = c.pt.id === activeCoord?.pt.id;
            return (
              <span
                key={c.pt.id}
                className={
                  isCurrent ? "font-semibold text-slate-900" : "text-slate-500"
                }
              >
                {c.pt.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Bottom Telemetry & Insights Cards Section */}
      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-4 sm:grid-cols-3">
        {/* Card 1: Peak Attendance */}
        <div className="rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">
              Peak Attendance
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                insights.deltaFromStart >= 0
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80"
                  : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80"
              }`}
            >
              {insights.deltaFromStart >= 0 ? "+" : ""}
              {insights.deltaFromStart.toFixed(1)}%
            </span>
          </div>
          <p className="mt-1.5 text-base font-semibold tracking-tight tabular-nums text-slate-900">
            {insights.peakVal.toFixed(1)}%{" "}
            <span className="text-xs font-medium text-slate-500">
              · {insights.peakLabel}
            </span>
          </p>
        </div>

        {/* Card 2: Live Curve Readout */}
        <div className="rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">
              Curve Readout
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 tabular-nums">
              {activeCoord?.pt.label ?? "—"}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs font-semibold tabular-nums text-slate-900">
            <span className="inline-flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: primaryColorHex }}
                aria-hidden="true"
              />
              {activeCoord ? activeCoord.primaryVal.toFixed(1) : "—"}%
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full bg-[#2563EB]"
                aria-hidden="true"
              />
              {activeCoord ? activeCoord.secondaryVal.toFixed(1) : "—"}%
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <span
                className="h-2 w-2 rounded-full bg-[#9CA3AF]"
                aria-hidden="true"
              />
              {activeCoord ? activeCoord.baselineVal.toFixed(1) : "—"}%
            </span>
          </div>
        </div>

        {/* Card 3: Target Consistency */}
        <div className="rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">
              Top Team · {insights.leadingTeamName} ({insights.leadingTeamVal}%)
            </span>
            <span className="text-[11px] font-semibold tabular-nums text-[#234B84]">
              {insights.aboveTargetCount}/{points.length} ≥ 85%
            </span>
          </div>
          <div
            aria-hidden="true"
            className="mt-2.5 flex items-center justify-between gap-0.5"
          >
            {coords.map((c) => (
              <span
                key={c.pt.id}
                className={`h-2 flex-1 rounded-full ${
                  c.primaryVal >= 85 ? "bg-[#2563EB]" : "bg-slate-200"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
