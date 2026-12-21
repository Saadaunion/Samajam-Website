"use client";

import React, { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import { uploadStudentAvatar } from "@/lib/supabase/avatar-upload";

interface StudentAvatarPickerProps {
  name: string;
  value: string;
  onChange: (nextUrl: string) => void;
  disabled?: boolean;
}

export function StudentAvatarPicker({
  name,
  value,
  onChange,
  disabled = false,
}: StudentAvatarPickerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose a PNG, JPG, or WebP image.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const url = await uploadStudentAvatar(file);
      onChange(url);
    } catch {
      setError("Could not process image. Please try another file.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
      <div className="flex flex-wrap items-center gap-3.5">
        <Avatar
          name={name || "Student"}
          src={value || undefined}
          size="lg"
          fallbackGradient="from-sky-500 to-blue-700"
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={disabled || uploading}
              className="sr-only"
            />
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600" aria-hidden="true" />
              ) : (
                <Camera className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              )}
              {uploading
                ? "Uploading..."
                : value
                  ? "Change Photo"
                  : "Upload Photo"}
            </button>

            {value && (
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => onChange("")}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>

          <input
            type="url"
            value={value}
            disabled={disabled || uploading}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste student photo URL (optional)"
            aria-label="Student photo URL"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none disabled:opacity-50"
          />
          {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
