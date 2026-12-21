"use client";

import React, { useMemo, useRef, useState } from "react";
import { Radio } from "lucide-react";
import {
  HISTORICAL_ATTENDANCE_POINTS,
  isAttendedStatus,
  type PassedSamajamSession,
} from "@/lib/attendance-mock-data";

interface AttendanceTrendCardProps {
  activeSession: PassedSamajamSession;
  allSessions: PassedSamajamSession[];
  selectedSessionId: string;
  latestSessionId: string;
  currentPct: number;
  currentTotal: number;
  onSelectSession: (sessionId: string) => void;
  /** Optional scope line shown under the heading (defaults to Samajam). */
  contextLabel?: string;
  /** Hides the 4w/8w toggle when the card is scoped to a single team. */
  showRangeToggle?: boolean;
  /** Optional action rendered next to the timeframe toggle. */
  headerAction?: React.ReactNode;
}

interface TrendStep {
  index: number;
  pct: number;
  sessionId?: string;
  dateShort: string;
  sequenceNo: number;
  label: string;
}

const TARGET_RATE = 85;
const MIN_Y = 60;
const MAX_Y = 100;
const SVG_W = 600;
const SVG_H = 148;
const PAD_TOP = 10;
const PAD_BOTTOM = 10;

function clampPct(p: number): number {
  return Math.max(MIN_Y, Math.min(MAX_Y, p));
}

function yCoordForPct(p: number): number {
  const ratio = (MAX_Y - clampPct(p)) / (MAX_Y - MIN_Y);
  return PAD_TOP + ratio * (SVG_H - PAD_TOP - PAD_BOTTOM);
}

function yPercentForPct(p: number): number {
  return (yCoordForPct(p) / SVG_H) * 100;
}

export function AttendanceTrendCard({
  activeSession,
  allSessions,
  selectedSessionId,
  latestSessionId,
  currentPct,
  currentTotal,
  onSelectSession,
  contextLabel,
  showRangeToggle = true,
  headerAction,
}: AttendanceTrendCardProps) {
  const [range, setRange] = useState<"4w" | "8w">("4w");
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);
  const chartAreaRef = useRef<HTMLDivElement>(null);

  const sessionSummaries = useMemo(() => {
    return allSessions.map((s) => {
      const total = s.records.length;
      const attended = s.records.filter((r) =>
        isAttendedStatus(r.status)
      ).length;
      const pct = total > 0 ? (attended / total) * 100 : 0;
      return {
        id: s.id,
        dateShort: s.dateShort,
        sequenceNo: s.sequenceNo,
        pct,
      };
    });
  }, [allSessions]);

  const { steps, markerBucketIdx, xLabels } = useMemo(() => {
    const out: TrendStep[] = [];

    if (range === "4w") {
      const perSession = 8;
      const offsets = [0, 0.8, 0, -0.7, 0];
      sessionSummaries.forEach((sess, sIdx) => {
        const prevPct =
          sIdx === 0
            ? HISTORICAL_ATTENDANCE_POINTS[
                HISTORICAL_ATTENDANCE_POINTS.length - 1
              ].pct
            : sessionSummaries[sIdx - 1].pct;
        for (let sub = 0; sub < perSession; sub++) {
          let pct: number;
          if (sub < 3) {
            const t = (sub + 1) / 3;
            pct = prevPct + (sess.pct - prevPct) * t;
          } else {
            pct = sess.pct + offsets[sub - 3];
          }
          out.push({
            index: out.length,
            pct: clampPct(pct),
            sessionId: sess.id,
            dateShort: sess.dateShort,
            sequenceNo: sess.sequenceNo,
            label: `${sess.dateShort} (#${sess.sequenceNo}): ${sess.pct.toFixed(
              1
            )}%`,
          });
        }
      });

      const selIdx = Math.max(
        0,
        sessionSummaries.findIndex((s) => s.id === selectedSessionId)
      );
      return {
        steps: out,
        markerBucketIdx: selIdx * perSession + 1,
        xLabels: sessionSummaries.map((s) => ({
          id: s.id,
          dateShort: s.dateShort,
          clickable: true,
        })),
      };
    }

    // 8w mode: 4 historical + 4 recent sessions, 4 buckets each = 32 buckets
    const combined = [
      ...HISTORICAL_ATTENDANCE_POINTS.map((h) => ({
        id: h.id,
        dateShort: h.dateShort,
        sequenceNo: h.sequenceNo,
        pct: h.pct,
        clickable: false,
      })),
      ...sessionSummaries.map((s) => ({
        ...s,
        clickable: true,
      })),
    ];

    const perSession = 4;
    combined.forEach((pt, idx) => {
      const prevPct = idx === 0 ? pt.pct - 2.2 : combined[idx - 1].pct;
      for (let sub = 0; sub < perSession; sub++) {
        let pct: number;
        if (sub === 0) {
          pct = prevPct + (pt.pct - prevPct) * 0.45;
        } else if (sub === 1) {
          pct = pt.pct - 0.5;
        } else {
          pct = pt.pct + (sub === 2 ? 0.4 : 0);
        }
        out.push({
          index: out.length,
          pct: clampPct(pct),
          sessionId: pt.clickable ? pt.id : undefined,
          dateShort: pt.dateShort,
          sequenceNo: pt.sequenceNo,
          label: `${pt.dateShort} (#${pt.sequenceNo}): ${pt.pct.toFixed(1)}%`,
        });
      }
    });

    const selIdx = Math.max(
      0,
      combined.findIndex((c) => c.id === selectedSessionId)
    );

    return {
      steps: out,
      markerBucketIdx: selIdx * perSession + 1,
      xLabels: [combined[0], combined[2], combined[4], combined[6], combined[7]],
    };
  }, [range, sessionSummaries, selectedSessionId]);

  const { steppedPath, endYPercent } = useMemo(() => {
    if (steps.length === 0) return { steppedPath: "", endYPercent: 50 };
    const colW = SVG_W / steps.length;
    let d = "";
    steps.forEach((st, i) => {
      const x1 = i * colW;
      const x2 = (i + 1) * colW;
      const y = yCoordForPct(st.pct);
      if (i === 0) {
        d += `M ${x1.toFixed(2)} ${y.toFixed(2)} L ${x2.toFixed(2)} ${y.toFixed(
          2
        )}`;
      } else {
        d += ` L ${x1.toFixed(2)} ${y.toFixed(2)} L ${x2.toFixed(2)} ${y.toFixed(
          2
        )}`;
      }
    });
    const lastStep = steps[steps.length - 1];
    return {
      steppedPath: d,
      endYPercent: yPercentForPct(lastStep.pct),
    };
  }, [steps]);

  const targetYPercent = yPercentForPct(TARGET_RATE);
  const grid95Percent = yPercentForPct(95);
  const grid75Percent = yPercentForPct(75);
  const activeIdx =
    hoveredBucketIdx !== null && hoveredBucketIdx < steps.length
      ? hoveredBucketIdx
      : markerBucketIdx;
  const activeStep = steps[activeIdx];
  const activeMarkerLeftPct =
    steps.length > 0 ? ((activeIdx + 0.5) / steps.length) * 100 : 0;
  const pillLeftPct = Math.min(82, Math.max(18, activeMarkerLeftPct));
  const hoverDotYPercent = activeStep
    ? yPercentForPct(activeStep.pct)
    : endYPercent;
  const deltaVsTarget = currentPct - TARGET_RATE;

  const handleChartPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = chartAreaRef.current;
    if (!el || steps.length === 0) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (e.clientX - rect.left) / rect.width;
    const idx = Math.max(
      0,
      Math.min(steps.length - 1, Math.floor(ratio * steps.length))
    );
    setHoveredBucketIdx(idx);
  };

  const handleChartAreaClick = () => {
    if (hoveredBucketIdx === null) return;
    const step = steps[hoveredBucketIdx];
    if (step?.sessionId) {
      onSelectSession(step.sessionId);
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-[24px] border border-white/80 bg-white p-6 shadow-xl shadow-blue-950/10 lg:col-span-7">
      <div>
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#234B84] to-[#4BA5E2] text-white shadow-sm">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[17px] font-semibold tracking-tight text-slate-900">
                Attendance at {currentPct.toFixed(1)}%
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {contextLabel
                  ? `${contextLabel} · ${currentTotal} active students`
                  : `Samajam · ${activeSession.submittedByCount} teams verified · ${currentTotal} active students`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {showRangeToggle && (
              <div
                role="group"
                aria-label="Chart timeframe"
                className="inline-flex items-center rounded-full bg-slate-100 p-1"
              >
                {(["4w", "8w"] as const).map((opt) => {
                  const active = range === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRange(opt)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}
            {headerAction}
          </div>
        </div>

        {/* Hero Metric + Target Comparison */}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-[40px] font-semibold leading-none tracking-tight tabular-nums text-slate-950">
              {currentPct.toFixed(1)}%
            </span>
            <span className="text-sm font-medium text-slate-500">
              of active students attended
            </span>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-medium text-slate-500 tabular-nums">
              Target rate{" "}
              <span className="font-semibold text-slate-900">85.0%</span>
            </p>
            <span
              className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                deltaVsTarget >= 0
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                  : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200"
              }`}
            >
              {deltaVsTarget >= 0 ? "+" : ""}
              {deltaVsTarget.toFixed(1)}%{" "}
              {deltaVsTarget >= 0 ? "above target" : "below target"}
            </span>
          </div>
        </div>
      </div>

      {/* Stepped Line Chart + 32-Block Status Strip */}
      <div className="mt-6">
        <div
          ref={chartAreaRef}
          onPointerMove={handleChartPointerMove}
          onPointerLeave={() => setHoveredBucketIdx(null)}
          className="relative pt-8"
        >
          {/* Floating Dark Milestone Pill */}
          <div
            className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 transition-[left] duration-75 ease-out"
            style={{ left: `${pillLeftPct}%` }}
          >
            <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#12161E] px-3 py-1 text-xs font-medium text-white shadow-md shadow-slate-950/20">
              <span
                className="flex h-2.5 w-2.5 items-center justify-center rounded-full border border-sky-300"
                aria-hidden="true"
              >
                <span className="h-1 w-1 rounded-full bg-sky-300" />
              </span>
              <span>
                Seq #{activeStep?.sequenceNo ?? activeSession.sequenceNo} ·{" "}
                {activeStep?.dateShort ?? activeSession.dateShort}
              </span>
              {hoveredBucketIdx !== null && activeStep && (
                <span className="font-semibold text-sky-300 tabular-nums">
                  · {activeStep.pct.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          {/* Chart SVG & Labels */}
          <div
            onClick={handleChartAreaClick}
            className={`relative h-[148px] w-full ${
              hoveredBucketIdx !== null && activeStep?.sessionId
                ? "cursor-pointer"
                : "cursor-crosshair"
            }`}
          >
            {/* Horizontal Guide Lines & Left Axis Labels */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-slate-100"
              style={{ top: `${grid95Percent}%` }}
            >
              <span className="-translate-y-4 inline-block text-[11px] font-medium tabular-nums text-slate-400">
                95%
              </span>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-slate-100"
              style={{ top: `${grid75Percent}%` }}
            >
              <span className="-translate-y-4 inline-block text-[11px] font-medium tabular-nums text-slate-400">
                75%
              </span>
            </div>

            {/* Dashed Target 85% Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-sky-400/80"
              style={{ top: `${targetYPercent}%` }}
            >
              <span className="-translate-y-4 inline-block rounded bg-white/90 pr-1.5 text-[11px] font-medium text-[#234B84] tabular-nums">
                Target 85%
              </span>
            </div>

            {/* Vertical Milestone Marker Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 bottom-0 z-10 w-px bg-slate-900/75 transition-[left] duration-75 ease-out"
              style={{ left: `${activeMarkerLeftPct}%` }}
            />

            {/* Stepped SVG Path */}
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <path
                d={steppedPath}
                fill="none"
                stroke="#2563EB"
                strokeWidth="2.25"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
              />
            </svg>

            {/* Hover Scrubber Dot on Curve */}
            {hoveredBucketIdx !== null && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute z-20 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#12161E] ring-2 ring-white shadow-sm transition-[left,top] duration-75 ease-out"
                style={{
                  left: `${activeMarkerLeftPct}%`,
                  top: `${hoverDotYPercent}%`,
                }}
              />
            )}

            {/* Perfectly Round Live Endpoint Marker */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 z-10 h-2.5 w-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB] ring-2 ring-white shadow-sm"
              style={{ top: `${endYPercent}%` }}
            />
          </div>

          {/* 32-Block Status Ticker Strip */}
          <div
            className="mt-2.5 flex items-center gap-[3px]"
            role="group"
            aria-label="Weekly attendance status blocks"
          >
            {steps.map((st) => {
              const colorClass =
                st.pct >= TARGET_RATE
                  ? "bg-[#2563EB]"
                  : st.pct >= 78
                  ? "bg-amber-400"
                  : "bg-slate-200";
              const isSelectedBucket = st.sessionId === selectedSessionId;
              const isHoveredBucket = hoveredBucketIdx === st.index;
              const ringClass = isSelectedBucket
                ? "ring-1 ring-[#12161E]/60 ring-offset-1"
                : "";
              const hoverClass = isHoveredBucket
                ? "scale-y-125 brightness-110"
                : "";

              if (st.sessionId) {
                return (
                  <button
                    key={st.index}
                    type="button"
                    title={st.label}
                    aria-label={st.label}
                    onFocus={() => setHoveredBucketIdx(st.index)}
                    onBlur={() => setHoveredBucketIdx(null)}
                    onClick={() => onSelectSession(st.sessionId!)}
                    className={`h-2.5 flex-1 rounded-[3px] transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-slate-900 ${colorClass} ${ringClass} ${hoverClass}`}
                  />
                );
              }

              return (
                <span
                  key={st.index}
                  title={st.label}
                  className={`h-2.5 flex-1 rounded-[3px] transition ${colorClass} ${hoverClass}`}
                />
              );
            })}
          </div>

          {/* X-Axis Clickable Labels */}
          <div className="mt-2.5 flex items-center justify-between text-xs">
            {xLabels.map((lbl) => {
              const isActive = lbl.id === selectedSessionId;
              const isLatest = lbl.id === latestSessionId;
              if (lbl.clickable) {
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    onClick={() => onSelectSession(lbl.id)}
                    className={`rounded-md px-1.5 py-0.5 transition ${
                      isActive
                        ? "font-semibold text-slate-950"
                        : "font-medium text-slate-400 hover:text-slate-700"
                    }`}
                  >
                    {lbl.dateShort}
                    {isLatest ? " · Latest" : ""}
                  </button>
                );
              }
              return (
                <span key={lbl.id} className="px-1.5 font-medium text-slate-400">
                  {lbl.dateShort}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}
