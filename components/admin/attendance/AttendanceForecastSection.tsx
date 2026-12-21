"use client";

import React, { useMemo, useState } from "react";
import { TrendingUp } from "lucide-react";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";

export type ForecastPeriod = "term" | "month" | "quarter";

export interface ForecastPeriodData {
  label: string;
  headline: string;
  denominator: string;
  deltaText: string;
  targetPill: string;
  projectedPill: string;
  splitCol: number;
  startLabel: string;
  midLabel: string;
  endLabel: string;
  // Number of active colored rows (out of 11) per column around the split
  columnHeights: number[];
}

export interface AttendanceForecastConfig {
  data: Record<ForecastPeriod, ForecastPeriodData>;
  /** Numeric denominator used for hover projections (default 140). */
  totalCount: number;
}

export interface AttendanceForecastSectionProps {
  title?: string;
  config?: AttendanceForecastConfig;
}

const TOTAL_COLS = 72;
const TOTAL_ROWS = 11;

const FORECAST_DATA: Record<ForecastPeriod, ForecastPeriodData> = {
  term: {
    label: "Term",
    headline: "126",
    denominator: "/ 140",
    deltaText: "+4.8% vs last Tuesday",
    targetPill: "Term Target Achieved 90%",
    projectedPill: "+9.4% Participation Projected",
    splitCol: 38,
    startLabel: "Nov 10",
    midLabel: "Dec 08 · Today",
    endLabel: "Jan 26",
    columnHeights: [
      11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10,
      10, 10, 10, 9, 9, 9, 9, 9, 9, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 6, 6, 5, 4,
    ],
  },
  month: {
    label: "Month",
    headline: "129",
    denominator: "/ 140",
    deltaText: "+6.2% vs Nov avg",
    targetPill: "Monthly Target Achieved 92%",
    projectedPill: "+11.2% Participation Projected",
    splitCol: 42,
    startLabel: "Dec 01",
    midLabel: "Dec 08 · Today",
    endLabel: "Dec 29",
    columnHeights: [
      11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10,
      10, 10, 10, 10, 10, 10, 9, 9, 9, 9, 9, 9, 9, 8, 8, 8, 8, 8, 7, 7, 7, 7,
      6, 6, 5, 4,
    ],
  },
  quarter: {
    label: "Quarter",
    headline: "121",
    denominator: "/ 140",
    deltaText: "+3.5% vs Q3",
    targetPill: "Quarter Target Achieved 86%",
    projectedPill: "+8.1% Participation Projected",
    splitCol: 35,
    startLabel: "Oct 06",
    midLabel: "Dec 08 · Today",
    endLabel: "Feb 16",
    columnHeights: [
      11, 11, 11, 11, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9,
      9, 9, 9, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 6, 6, 6, 5, 4,
    ],
  },
};

function getDotColor(rowIdx: number, colIdx: number, activeRows: number): string {
  // Top row index is 0, bottom row index is TOTAL_ROWS - 1 (10)
  const distFromBottom = TOTAL_ROWS - 1 - rowIdx;
  if (activeRows === 0 || distFromBottom >= activeRows) {
    return "#E2E8F0"; // muted slate for projected / unfilled cells
  }

  // Tiered colors matching Kuttikal Samajam theme:
  // Top 3 rows -> Emerald (#10B981), Middle 4 rows -> Sky Blue (#0EA5E9), Bottom 4 rows -> Amber (#F59E0B)
  if (rowIdx <= 2) return "#10B981";
  if (rowIdx <= 6) return "#0EA5E9";
  return "#F59E0B";
}

export function AttendanceForecastSection({
  title = "Attendance & Participation Forecast",
  config,
}: AttendanceForecastSectionProps = {}) {
  const [period, setPeriod] = useState<ForecastPeriod>("term");
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  const data = (config?.data ?? FORECAST_DATA)[period];
  const totalCount = config?.totalCount ?? 140;

  const colSpacing = 12;
  const rowSpacing = 12;
  const padX = 8;
  const padTop = 34;
  const svgWidth = padX * 2 + (TOTAL_COLS - 1) * colSpacing;
  const svgHeight = padTop + (TOTAL_ROWS - 1) * rowSpacing + 16;

  const splitX = padX + data.splitCol * colSpacing;
  const splitPct = Math.round((data.splitCol / (TOTAL_COLS - 1)) * 100);

  const hoverSummary = useMemo(() => {
    if (hoveredCol === null) return null;
    const isProjected = hoveredCol > data.splitCol;
    const activeRows = data.columnHeights[hoveredCol] ?? 8;
    let simulatedCount: number;
    if (config) {
      const projectionSpan = Math.max(1, TOTAL_COLS - data.splitCol);
      simulatedCount = isProjected
        ? Math.min(
            totalCount,
            Math.round(
              totalCount * 0.88 +
                ((hoveredCol - data.splitCol) / projectionSpan) *
                  totalCount *
                  0.12
            )
          )
        : Math.round(totalCount * (0.62 + (activeRows / TOTAL_ROWS) * 0.38));
    } else {
      simulatedCount = isProjected
        ? Math.min(
            138,
            124 +
              Math.round(
                ((hoveredCol - data.splitCol) / (TOTAL_COLS - data.splitCol)) *
                  14
              )
          )
        : Math.round(92 + (activeRows / TOTAL_ROWS) * 44);
    }
    const pct =
      totalCount > 0 ? Math.round((simulatedCount / totalCount) * 100) : 0;
    return {
      col: hoveredCol,
      label: isProjected
        ? `Projected Slot #${25 + (hoveredCol - data.splitCol)} · ${simulatedCount}/${totalCount} (${pct}%)`
        : `Session #${hoveredCol + 1} · ${simulatedCount}/${totalCount} (${pct}%)`,
    };
  }, [hoveredCol, data, config, totalCount]);

  return (
    <section
      aria-labelledby="forecast-heading"
      className="mt-5 rounded-[24px] bg-white p-6 shadow-sm shadow-blue-950/5"
    >
      {/* Top Header Row */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h2
            id="forecast-heading"
            className="text-[15px] font-medium text-slate-700"
          >
            {title}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
            <p className="text-[32px] font-semibold tracking-tight tabular-nums text-slate-900">
              {data.headline}{" "}
              <span className="text-lg font-medium text-slate-400">
                {data.denominator}
              </span>
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              {data.deltaText}
            </span>
          </div>
        </div>

        {/* Right Controls & 3-Tier Dot Legend */}
        <div className="flex flex-col items-start gap-3 md:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-200/80">
              {data.targetPill}
            </span>

            <CustomSelect
              ariaLabel="Select forecast period"
              size="sm"
              rounded="full"
              value={period}
              onChange={(val) => {
                setPeriod(val as ForecastPeriod);
                setHoveredCol(null);
              }}
              className="w-28"
              options={[
                { value: "term", label: "Term" },
                { value: "month", label: "Month" },
                { value: "quarter", label: "Quarter" },
              ]}
            />
          </div>

          {/* Tiered Color Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Above Target
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              On Track
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Needs Focus
            </span>
          </div>
        </div>
      </div>

      {/* Dot-Matrix Chart */}
      <div className="relative mt-6">
        {/* Floating Projection / Hover Pill */}
        <div
          className="pointer-events-none hidden sm:flex items-center rounded-full border border-slate-200/80 bg-white/95 px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur-xs"
          style={{
            position: "absolute",
            top: "2px",
            left: `calc(${Math.min(72, splitPct + 2)}%)`,
          }}
        >
          {hoverSummary ? (
            <span>{hoverSummary.label}</span>
          ) : (
            <span>
              <span className="text-emerald-600">
                {data.projectedPill.split(" ")[0]}
              </span>{" "}
              {data.projectedPill.split(" ").slice(1).join(" ")}
            </span>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="min-w-[640px] w-full h-auto"
            role="img"
            aria-label="Attendance and participation forecast dot matrix"
            onMouseLeave={() => setHoveredCol(null)}
          >
            {/* Dots Grid */}
            {Array.from({ length: TOTAL_COLS }).map((_, colIdx) => {
              const cx = padX + colIdx * colSpacing;
              const activeRows = data.columnHeights[colIdx] ?? 0;
              const isHovered = hoveredCol === colIdx;

              return (
                <g
                  key={colIdx}
                  onMouseEnter={() => setHoveredCol(colIdx)}
                  className="cursor-pointer"
                >
                  {/* Invisible wider hit column for smooth hovering */}
                  <rect
                    x={cx - colSpacing / 2}
                    y={padTop - 8}
                    width={colSpacing}
                    height={TOTAL_ROWS * rowSpacing + 12}
                    fill="transparent"
                  />
                  {Array.from({ length: TOTAL_ROWS }).map((__, rowIdx) => {
                    const cy = padTop + rowIdx * rowSpacing;
                    const fill = getDotColor(rowIdx, colIdx, activeRows);
                    return (
                      <circle
                        key={rowIdx}
                        cx={cx}
                        cy={cy}
                        r={isHovered ? 3.5 : 3.0}
                        fill={fill}
                        opacity={
                          hoveredCol !== null && !isHovered && fill === "#E2E8F0"
                            ? 0.65
                            : 1
                        }
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Current Tuesday Vertical Marker (follows the hovered column) */}
            <g
              style={{
                transform: `translateX(${
                  hoveredCol !== null
                    ? (hoveredCol - data.splitCol) * colSpacing
                    : 0
                }px)`,
                transition: "transform 90ms ease-out",
                pointerEvents: "none",
              }}
            >
              <line
                x1={splitX}
                y1={padTop - 16}
                x2={splitX}
                y2={padTop + (TOTAL_ROWS - 1) * rowSpacing + 8}
                stroke="#0F172A"
                strokeWidth="1.5"
              />
              <circle
                cx={splitX}
                cy={padTop - 16}
                r="3.2"
                fill="#0F172A"
              />
            </g>
          </svg>
        </div>

        {/* Bottom Date Axis */}
        <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
          <span>{data.startLabel}</span>
          <span className="font-semibold text-slate-900">{data.midLabel}</span>
          <span>{data.endLabel}</span>
        </div>
      </div>
    </section>
  );
}
