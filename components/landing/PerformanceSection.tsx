"use client";

import { useRef, useState } from "react";
import Link from "next/link";

const METRICS = [
  { value: "< 1.8s", label: "Attendance Sync" },
  { value: "4 Houses", label: "Unified Team Tracking" },
  { value: "~ 90%", label: "Less Manual Work" },
  { value: "83.3%", label: "Yearly Avg Attendance" },
];

// Deterministic bar heights (72 bars) showing growth across the 24-week cycle
const BAR_HEIGHTS = [
  24, 30, 22, 34, 28, 38, 31, 42, 36, 44, 35, 48,
  40, 46, 33, 50, 42, 39, 28, 22, 18, 24, 29, 36,
  44, 49, 41, 52, 47, 56, 51, 60, 54, 63, 58, 66,
  61, 68, 64, 72, 67, 75, 70, 78, 74, 81, 76, 84,
  79, 86, 82, 89, 85, 91, 87, 94, 88, 92, 86, 95,
  90, 96, 91, 97, 93, 98, 94, 96, 92, 95, 89, 93,
];

const X_TICKS = ["WK 01", "WK 04", "WK 08", "WK 12", "WK 16", "WK 20", "WK 24"];

export function PerformanceSection() {
  const [splitPercent, setSplitPercent] = useState(46);
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(12, Math.min(88, raw));
    setSplitPercent(clamped);
  };

  return (
    <section
      aria-label="Real-time Samajam performance"
      className="bg-white px-5 py-20 sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto max-w-[1060px]">
        {/* Top Row: Headline + 2x2 Metrics Grid */}
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-start">
          <div>
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-slate-400">
              <span>[ N.04 ]</span>
              <span className="ml-4 text-slate-500">&gt; PERFORMANCE</span>
            </p>

            <h2 className="mt-5 font-sans text-[clamp(2rem,3.8vw,3rem)] font-medium leading-[1.08] tracking-[-0.035em] text-slate-900">
              <span className="block">
                <span className="text-slate-300">/</span> Real-time attendance.
              </span>
              <span className="block">
                Zero manual guesswork.{" "}
                <span className="text-slate-300">/</span>
              </span>
            </h2>

            <Link
              href="/login"
              className="mt-7 inline-flex items-center gap-2.5 bg-[#0a101d] px-5 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-white transition-colors duration-200 hover:bg-[#234b84]"
            >
              <span className="h-1.5 w-1.5 bg-white" />
              <span>Get Started</span>
            </Link>
          </div>

          {/* 2x2 Bordered Metric Grid */}
          <div className="grid w-full max-w-[440px] grid-cols-2 border border-slate-200/80 bg-white">
            {METRICS.map((metric, idx) => (
              <div
                key={metric.label}
                className={`p-5 sm:p-6 ${
                  idx % 2 === 0 ? "border-r border-slate-200/80" : ""
                } ${idx < 2 ? "border-b border-slate-200/80" : ""}`}
              >
                <p className="font-sans text-[24px] font-medium tracking-[-0.03em] text-slate-900 sm:text-[28px]">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-[11.5px] text-slate-500">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Before / After Comparison Bar Chart */}
        <div className="mt-14 select-none sm:mt-16">
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Compare attendance visibility without and with Samajam"
            aria-valuemin={12}
            aria-valuemax={88}
            aria-valuenow={Math.round(splitPercent)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") {
                setSplitPercent((p) => Math.max(12, p - 4));
              } else if (e.key === "ArrowRight") {
                setSplitPercent((p) => Math.min(88, p + 4));
              }
            }}
            onPointerDown={(e) => {
              draggingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              updateFromClientX(e.clientX);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            className="relative h-[220px] w-full cursor-ew-resize overflow-hidden border-b border-slate-200 sm:h-[260px]"
          >
            {/* Bars Row */}
            <div className="flex h-full w-full items-end gap-[3px] sm:gap-[4px]">
              {BAR_HEIGHTS.map((height, idx) => {
                const barPosPercent = ((idx + 0.5) / BAR_HEIGHTS.length) * 100;
                const isAfter = barPosPercent >= splitPercent;
                // Before side shows lower, scattered heights; after side shows full tracked height
                const displayHeight = isAfter
                  ? height
                  : Math.max(12, Math.round(height * 0.48));

                return (
                  <div
                    key={idx}
                    className={`flex-1 transition-colors duration-150 ${
                      isAfter
                        ? "bg-[#3b6ff5]/85 hover:bg-[#234b84]"
                        : "bg-slate-200/75"
                    }`}
                    style={{ height: `${displayHeight}%` }}
                  />
                );
              })}
            </div>

            {/* Draggable Vertical Divider + Handle */}
            <div
              className="pointer-events-none absolute inset-y-0 z-10 w-[2px] -translate-x-1/2 bg-[#2563eb]"
              style={{ left: `${splitPercent}%` }}
            >
              {/* Left & Right Pill Labels + Center Blue Square Handle */}
              <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2">
                <span className="hidden whitespace-nowrap border border-slate-200/80 bg-white/95 px-2.5 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-slate-600 shadow-sm backdrop-blur-sm sm:inline-flex">
                  Without Samajam &lt;
                </span>

                <span className="flex h-9 w-8 items-center justify-center bg-[#2563eb] text-white shadow-[0_6px_18px_-4px_rgba(37,99,235,0.65)]">
                  <span className="h-3.5 w-[2.5px] rounded-full bg-white" />
                </span>

                <span className="hidden whitespace-nowrap border border-slate-200/80 bg-white/95 px-2.5 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-slate-700 shadow-sm backdrop-blur-sm sm:inline-flex">
                  &gt; With Samajam
                </span>
              </div>
            </div>
          </div>

          {/* X-axis week ticks */}
          <div className="mt-3 flex items-center justify-between font-mono text-[10px] tracking-[0.08em] text-slate-400">
            {X_TICKS.map((tick) => (
              <span key={tick}>{tick}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
