"use client";

import React from "react";
import { Check } from "lucide-react";

interface RoundCheckboxProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}

export function RoundCheckbox({
  checked,
  onChange,
  ariaLabel,
}: RoundCheckboxProps) {
  return (
    <label className="relative inline-flex cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={ariaLabel}
        className="peer sr-only"
      />
      <span
        className={`flex h-[18px] w-[18px] items-center justify-center rounded-full border transition peer-focus-visible:ring-2 peer-focus-visible:ring-slate-900/25 peer-focus-visible:ring-offset-1 ${checked
          ? "border-[#11151C] bg-[#11151C] text-white shadow-2xs"
          : "border-slate-300 bg-white text-transparent hover:border-slate-500"
          }`}
      >
        <Check className="h-3 w-3 stroke-[2.75]" aria-hidden="true" />
      </span>
    </label>
  );
}
