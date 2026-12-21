"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { getTeamColorHex, isHexColor } from "@/lib/teams-mock-data";

const PRESET_COLORS = [
  { key: "emerald", label: "Emerald", hex: "#10B981" },
  { key: "sky", label: "Ocean Sky", hex: "#0EA5E9" },
  { key: "amber", label: "Amber", hex: "#F59E0B" },
  { key: "rose", label: "Rose", hex: "#F43F5E" },
] as const;

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
  const sNorm = Math.max(0, Math.min(100, s)) / 100;
  const vNorm = Math.max(0, Math.min(100, v)) / 100;
  const c = vNorm * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vNorm - c;

  let r = 0;
  let g = 0;
  let b = 0;
  if (h >= 0 && h < 60) {
    r = c;
    g = x;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
  } else if (h >= 120 && h < 180) {
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function TeamColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextColor: string) => void;
}) {
  const resolvedHex = getTeamColorHex(value);
  const [hsv, setHsv] = useState(() => hexToHsv(resolvedHex));
  const [hexDraft, setHexDraft] = useState(resolvedHex);
  const areaRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    const nextHex = getTeamColorHex(value);
    setHexDraft(nextHex);
    setHsv(hexToHsv(nextHex));
  }, [value]);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const rect = areaRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const nextS = x * 100;
      const nextV = (1 - y) * 100;
      setHsv((prev) => {
        const nextHex = hsvToHex(prev.h, nextS, nextV);
        setHexDraft(nextHex);
        onChange(nextHex);
        return { ...prev, s: nextS, v: nextV };
      });
    },
    [onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const handleHueChange = (nextHue: number) => {
    setHsv((prev) => {
      const nextHex = hsvToHex(nextHue, prev.s, prev.v);
      setHexDraft(nextHex);
      onChange(nextHex);
      return { ...prev, h: nextHue };
    });
  };

  const handleHexInputChange = (raw: string) => {
    const cleaned = raw.startsWith("#") ? raw : `#${raw}`;
    setHexDraft(cleaned.toUpperCase());
    if (isHexColor(cleaned)) {
      const upper = cleaned.toUpperCase();
      setHsv(hexToHsv(upper));
      onChange(upper);
    }
  };

  const currentPreviewHex = hsvToHex(hsv.h, hsv.s, hsv.v);

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3">
      {/* 2D Saturation / Brightness Picker */}
      <div
        ref={areaRef}
        role="slider"
        tabIndex={0}
        aria-label="Team color saturation and brightness"
        aria-valuetext={currentPreviewHex}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-36 w-full cursor-crosshair touch-none overflow-hidden rounded-xl border border-slate-200/80 shadow-inner select-none"
        style={{
          backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
          backgroundImage:
            "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-md ring-1 ring-black/20"
          style={{
            left: `${hsv.s}%`,
            top: `${100 - hsv.v}%`,
            backgroundColor: currentPreviewHex,
          }}
        />
      </div>

      {/* Hue Rainbow Slider */}
      <div className="flex items-center gap-2.5">
        <span
          className="h-6 w-6 shrink-0 rounded-full border border-slate-200 shadow-xs"
          style={{ backgroundColor: currentPreviewHex }}
          aria-hidden="true"
        />
        <input
          type="range"
          min={0}
          max={359}
          value={Math.round(hsv.h)}
          onChange={(e) => handleHueChange(Number(e.target.value))}
          aria-label="Color hue"
          className="h-3 w-full cursor-pointer appearance-none rounded-full outline-none"
          style={{
            background:
              "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
          }}
        />
      </div>

      {/* Quick Presets + Custom Hex Input */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5">
          {PRESET_COLORS.map((preset) => {
            const isSelected =
              value === preset.key ||
              resolvedHex.toUpperCase() === preset.hex.toUpperCase();
            return (
              <button
                key={preset.key}
                type="button"
                title={preset.label}
                aria-label={`Select ${preset.label}`}
                onClick={() => onChange(preset.key)}
                className={`h-6 w-6 rounded-full border transition ${
                  isSelected
                    ? "scale-110 border-slate-900 ring-2 ring-slate-900/20"
                    : "border-white shadow-xs hover:scale-105"
                }`}
                style={{ backgroundColor: preset.hex }}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1">
          <span className="text-[11px] font-medium text-slate-400">HEX</span>
          <input
            type="text"
            maxLength={7}
            value={hexDraft}
            onChange={(e) => handleHexInputChange(e.target.value)}
            aria-label="Custom hex color"
            className="w-[70px] font-mono text-xs font-semibold text-slate-800 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
