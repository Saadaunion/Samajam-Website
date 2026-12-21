"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export interface CustomDatePickerProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  size?: "sm" | "md";
  rounded?: "xl" | "full";
  highlightTuesdays?: boolean;
  allowClear?: boolean;
  className?: string;
}

interface ParsedYMD {
  year: number;
  month: number; // 0-indexed (0..11)
  day: number;
}

interface CalendarCell {
  iso: string;
  day: number;
  inMonth: boolean;
  isTuesday: boolean;
}

const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAYS_MIN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const WEEKDAYS_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function parseYMD(iso: string): ParsedYMD | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return { year: y, month: m - 1, day: d };
}

function toYMD(year: number, month: number, day: number): string {
  const dt = new Date(Date.UTC(year, month, day));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getLocalTodayYMD(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso: string): string {
  const parsed = parseYMD(iso);
  if (!parsed) return "";
  const dayStr = String(parsed.day).padStart(2, "0");
  return `${dayStr} ${MONTHS_SHORT[parsed.month]} ${parsed.year}`;
}

function formatAccessibleDate(iso: string): string {
  const parsed = parseYMD(iso);
  if (!parsed) return iso;
  const dt = new Date(Date.UTC(parsed.year, parsed.month, parsed.day));
  const weekday = WEEKDAYS_FULL[dt.getUTCDay()];
  return `${weekday}, ${parsed.day} ${MONTHS_FULL[parsed.month]} ${parsed.year}`;
}

function getCalendarCells(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(Date.UTC(year, month, 1));
  const startOffset = firstDay.getUTCDay();
  const gridStart = new Date(Date.UTC(year, month, 1 - startOffset));
  const cells: CalendarCell[] = [];

  for (let i = 0; i < 42; i++) {
    const dt = new Date(gridStart.getTime());
    dt.setUTCDate(gridStart.getUTCDate() + i);
    const cy = dt.getUTCFullYear();
    const cm = dt.getUTCMonth();
    const cd = dt.getUTCDate();
    cells.push({
      iso: toYMD(cy, cm, cd),
      day: cd,
      inMonth: cy === year && cm === month,
      isTuesday: dt.getUTCDay() === 2,
    });
  }
  return cells;
}

function shiftISODays(iso: string, delta: number): string {
  const parsed = parseYMD(iso);
  if (!parsed) return iso;
  const dt = new Date(Date.UTC(parsed.year, parsed.month, parsed.day + delta));
  return toYMD(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
}

export function CustomDatePicker({
  id,
  ariaLabel,
  value,
  onChange,
  placeholder = "Select date",
  size = "md",
  rounded = "xl",
  highlightTuesdays = true,
  allowClear = true,
  className = "",
}: CustomDatePickerProps) {
  const initialParsed = parseYMD(value);
  const [open, setOpen] = useState(false);
  const [todayISO, setTodayISO] = useState("");
  const [viewYear, setViewYear] = useState(initialParsed?.year ?? 2026);
  const [viewMonth, setViewMonth] = useState(initialParsed?.month ?? 11);
  const [pickerMode, setPickerMode] = useState<"days" | "months">("days");
  const [focusedISO, setFocusedISO] = useState(value);
  const [placement, setPlacement] = useState<{
    vertical: "down" | "up";
    horizontal: "left" | "right";
  }>({ vertical: "down", horizontal: "left" });

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const cells = useMemo(
    () => getCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const openPicker = () => {
    const today = getLocalTodayYMD();
    const target = parseYMD(value) ?? parseYMD(today);

    if (rootRef.current && typeof window !== "undefined") {
      const rect = rootRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const spaceRight = window.innerWidth - rect.left;

      setPlacement({
        vertical: spaceBelow < 350 && spaceAbove > spaceBelow ? "up" : "down",
        horizontal: spaceRight < 290 ? "right" : "left",
      });
    }

    setTodayISO(today);
    if (target) {
      setViewYear(target.year);
      setViewMonth(target.month);
    }
    setFocusedISO(value || today);
    setPickerMode("days");
    setOpen(true);
  };

  const handleToggle = () => {
    if (open) {
      setOpen(false);
    } else {
      openPicker();
    }
  };

  const stepMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth());
  };

  const focusDayButton = (targetIso: string) => {
    requestAnimationFrame(() => {
      const btn = gridRef.current?.querySelector<HTMLButtonElement>(
        `button[data-date="${targetIso}"]`
      );
      btn?.focus();
    });
  };

  const handleGridKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    cellIso: string
  ) => {
    let nextIso: string | null = null;

    if (e.key === "ArrowLeft") {
      nextIso = shiftISODays(cellIso, -1);
    } else if (e.key === "ArrowRight") {
      nextIso = shiftISODays(cellIso, 1);
    } else if (e.key === "ArrowUp") {
      nextIso = shiftISODays(cellIso, -7);
    } else if (e.key === "ArrowDown") {
      nextIso = shiftISODays(cellIso, 7);
    } else if (e.key === "Home") {
      const parsed = parseYMD(cellIso);
      if (parsed) {
        const dt = new Date(Date.UTC(parsed.year, parsed.month, parsed.day));
        nextIso = shiftISODays(cellIso, -dt.getUTCDay());
      }
    } else if (e.key === "End") {
      const parsed = parseYMD(cellIso);
      if (parsed) {
        const dt = new Date(Date.UTC(parsed.year, parsed.month, parsed.day));
        nextIso = shiftISODays(cellIso, 6 - dt.getUTCDay());
      }
    } else if (e.key === "PageUp") {
      const parsed = parseYMD(cellIso);
      if (parsed) {
        const targetYear = e.shiftKey ? parsed.year - 1 : parsed.year;
        const targetMonth = e.shiftKey ? parsed.month : parsed.month - 1;
        const lastDay = new Date(
          Date.UTC(targetYear, targetMonth + 1, 0)
        ).getUTCDate();
        nextIso = toYMD(targetYear, targetMonth, Math.min(parsed.day, lastDay));
      }
    } else if (e.key === "PageDown") {
      const parsed = parseYMD(cellIso);
      if (parsed) {
        const targetYear = e.shiftKey ? parsed.year + 1 : parsed.year;
        const targetMonth = e.shiftKey ? parsed.month : parsed.month + 1;
        const lastDay = new Date(
          Date.UTC(targetYear, targetMonth + 1, 0)
        ).getUTCDate();
        nextIso = toYMD(targetYear, targetMonth, Math.min(parsed.day, lastDay));
      }
    }

    if (!nextIso) return;
    e.preventDefault();
    const nextParsed = parseYMD(nextIso);
    if (nextParsed) {
      setViewYear(nextParsed.year);
      setViewMonth(nextParsed.month);
    }
    setFocusedISO(nextIso);
    focusDayButton(nextIso);
  };

  const handleSelectDate = (iso: string) => {
    onChange(iso);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleClear = () => {
    onChange("");
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleToday = () => {
    const today = getLocalTodayYMD();
    const parsed = parseYMD(today);
    setTodayISO(today);
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
    onChange(today);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const formattedDisplay = formatDisplayDate(value);
  const sizeClasses =
    size === "sm" ? "py-1.5 px-3 text-xs gap-2" : "py-1.5 px-3.5 text-sm gap-2";
  const radiusClass = rounded === "full" ? "rounded-full" : "rounded-xl";
  const activeTabTarget =
    cells.find((c) => c.iso === focusedISO)?.iso ??
    cells.find((c) => c.iso === value)?.iso ??
    cells.find((c) => c.inMonth)?.iso;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={ariaLabel}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between border bg-white font-medium shadow-2xs transition focus-visible:border-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/10 ${
          open
            ? "border-slate-900 ring-2 ring-slate-900/10"
            : "border-slate-200 hover:border-slate-300"
        } ${sizeClasses} ${radiusClass}`}
      >
        <span
          className={`truncate ${
            formattedDisplay ? "text-slate-800" : "text-slate-400"
          }`}
        >
          {formattedDisplay || placeholder}
        </span>
        <CalendarDays
          className={`h-3.5 w-3.5 shrink-0 transition-colors ${
            open ? "text-slate-900" : "text-slate-400"
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-modal="false"
          aria-label={ariaLabel ? `${ariaLabel} calendar` : "Choose date"}
          className={`absolute z-50 w-[284px] rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xl shadow-slate-900/12 ${
            placement.vertical === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          } ${placement.horizontal === "right" ? "right-0" : "left-0"}`}
        >
          {/* Header Bar */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setPickerMode((prev) => (prev === "days" ? "months" : "days"))
              }
              aria-expanded={pickerMode === "months"}
              className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-semibold text-slate-900 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
            >
              <span>
                {MONTHS_FULL[viewMonth]} {viewYear}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-500 transition-transform duration-150 ${
                  pickerMode === "months" ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  pickerMode === "days"
                    ? stepMonth(-1)
                    : setViewYear((y) => y - 1)
                }
                aria-label={
                  pickerMode === "days" ? "Previous month" : "Previous year"
                }
                className="flex h-7 w-7 min-h-[28px] min-w-[28px] items-center justify-center rounded-xl border border-slate-200/80 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  pickerMode === "days"
                    ? stepMonth(1)
                    : setViewYear((y) => y + 1)
                }
                aria-label={pickerMode === "days" ? "Next month" : "Next year"}
                className="flex h-7 w-7 min-h-[28px] min-w-[28px] items-center justify-center rounded-xl border border-slate-200/80 text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {pickerMode === "days" ? (
            <>
              {/* Weekday Row */}
              <div className="mb-1.5 grid grid-cols-7 text-center">
                {WEEKDAYS_MIN.map((dayName, idx) => (
                  <span
                    key={dayName}
                    className={`py-1 text-[11px] font-semibold ${
                      highlightTuesdays && idx === 2
                        ? "text-[#234B84]"
                        : "text-slate-400"
                    }`}
                  >
                    {dayName}
                  </span>
                ))}
              </div>

              {/* 6x7 Day Grid */}
              <div ref={gridRef} className="grid grid-cols-7 gap-y-1">
                {cells.map((cell) => {
                  const isSelected = cell.iso === value;
                  const isToday = Boolean(todayISO) && cell.iso === todayISO;
                  const isTueInMonth =
                    highlightTuesdays && cell.inMonth && cell.isTuesday;

                  let stateClass =
                    "font-normal text-slate-300 hover:bg-slate-50 hover:text-slate-500";

                  if (isSelected) {
                    stateClass =
                      "bg-[#12161E] font-semibold text-white shadow-sm";
                  } else if (isToday) {
                    stateClass =
                      "bg-sky-50 font-semibold text-[#234B84] ring-1 ring-sky-300 hover:bg-sky-100";
                  } else if (isTueInMonth) {
                    stateClass =
                      "bg-sky-50/55 font-semibold text-[#234B84] hover:bg-sky-100/80";
                  } else if (cell.inMonth) {
                    stateClass =
                      "font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950";
                  }

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      data-date={cell.iso}
                      tabIndex={cell.iso === activeTabTarget ? 0 : -1}
                      aria-label={formatAccessibleDate(cell.iso)}
                      aria-pressed={isSelected}
                      aria-current={isToday ? "date" : undefined}
                      onClick={() => handleSelectDate(cell.iso)}
                      onKeyDown={(e) => handleGridKeyDown(e, cell.iso)}
                      className={`relative mx-auto flex h-8 w-8 min-h-[32px] min-w-[32px] flex-col items-center justify-center rounded-xl text-xs transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900 ${stateClass}`}
                    >
                      <span>{cell.day}</span>
                      {isTueInMonth && (
                        <span
                          className={`absolute bottom-1 h-1 w-1 rounded-full ${
                            isSelected ? "bg-sky-400" : "bg-[#4BA5E2]"
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            /* Months Quick-Picker Grid */
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {MONTHS_SHORT.map((mName, idx) => {
                const isActiveMonth = idx === viewMonth;
                return (
                  <button
                    key={mName}
                    type="button"
                    aria-pressed={isActiveMonth}
                    onClick={() => {
                      setViewMonth(idx);
                      setPickerMode("days");
                    }}
                    className={`rounded-xl py-2.5 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900 ${
                      isActiveMonth
                        ? "bg-[#12161E] font-semibold text-white shadow-sm"
                        : "font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                    }`}
                  >
                    {mName}
                  </button>
                );
              })}
            </div>
          )}

          {/* Footer Bar */}
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
            {allowClear ? (
              <button
                type="button"
                disabled={!value}
                onClick={handleClear}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
              >
                Clear
              </button>
            ) : (
              <span />
            )}

            {highlightTuesdays && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#4BA5E2]"
                  aria-hidden="true"
                />
                Tue
              </span>
            )}

            <button
              type="button"
              onClick={handleToday}
              className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-[#234B84] ring-1 ring-sky-200/80 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
