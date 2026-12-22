"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, ChevronsUpDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  dotClass?: string;
  dotColor?: string;
  hint?: string;
}

interface CustomSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  size?: "sm" | "md";
  rounded?: "xl" | "full";
  iconVariant?: "chevron" | "chevrons";
  leftIcon?: React.ReactNode;
  direction?: "down" | "up";
  className?: string;
}

export function CustomSelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  size = "md",
  rounded = "xl",
  iconVariant = "chevron",
  leftIcon,
  direction = "down",
  className = "",
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value)
    )
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      if (!prev) {
        const idx = options.findIndex((o) => o.value === value);
        setHighlightedIdx(idx >= 0 ? idx : 0);
      }
      return !prev;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        const idx = options.findIndex((o) => o.value === value);
        setHighlightedIdx(idx >= 0 ? idx : 0);
      } else {
        setHighlightedIdx((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        const idx = options.findIndex((o) => o.value === value);
        setHighlightedIdx(idx >= 0 ? idx : 0);
      } else {
        setHighlightedIdx(
          (prev) => (prev - 1 + options.length) % options.length
        );
      }
    } else if (e.key === "Enter" || e.key === " ") {
      if (open) {
        e.preventDefault();
        const opt = options[highlightedIdx];
        if (opt) {
          onChange(opt.value);
        }
        setOpen(false);
      }
    }
  };

  const sizeClasses =
    size === "sm"
      ? "py-1.5 px-3 text-xs gap-2"
      : "py-1.5 px-3.5 text-sm gap-2";

  const radiusClass = rounded === "full" ? "rounded-full" : "rounded-xl";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between border border-slate-200 bg-white font-medium text-slate-800 shadow-2xs transition hover:border-slate-300 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 ${sizeClasses} ${radiusClass}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          {(selected?.dotColor || selected?.dotClass) && (
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${selected.dotClass ?? ""}`}
              style={
                selected.dotColor
                  ? { backgroundColor: selected.dotColor }
                  : undefined
              }
              aria-hidden="true"
            />
          )}
          <span className="truncate">{selected?.label ?? "Select..."}</span>
        </span>

        {iconVariant === "chevrons" ? (
          <ChevronsUpDown
            className="h-3.5 w-3.5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
        ) : (
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        )}
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute left-0 z-50 min-w-full max-h-60 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl shadow-slate-900/12 ${
            direction === "up" ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIdx;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                    isSelected
                      ? "bg-slate-100/90 font-semibold text-slate-950"
                      : isHighlighted
                      ? "bg-slate-50 text-slate-900"
                      : "font-medium text-slate-700"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {(opt.dotColor || opt.dotClass) && (
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass ?? ""}`}
                        style={
                          opt.dotColor
                            ? { backgroundColor: opt.dotColor }
                            : undefined
                        }
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                    {opt.hint && (
                      <span className="text-[11px] font-normal text-slate-400">
                        {opt.hint}
                      </span>
                    )}
                  </span>

                  {isSelected && (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#11151C] text-white">
                      <Check
                        className="h-2.5 w-2.5 stroke-[3]"
                        aria-hidden="true"
                      />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
