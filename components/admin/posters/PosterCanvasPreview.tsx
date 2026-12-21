"use client";

import React from "react";
import { CalendarDays, MapPin, Mic } from "lucide-react";
import {
  getGradientById,
  type PosterDraftData,
  type PosterFieldKey,
  type PosterTemplate,
} from "@/lib/programmes-posters-data";

interface PosterCanvasPreviewProps {
  draft: PosterDraftData;
  template: PosterTemplate;
  compact?: boolean;
}

export function PosterCanvasPreview({
  draft,
  template,
  compact = false,
}: PosterCanvasPreviewProps) {
  const grad = getGradientById(template.gradientId);
  const hasField = (k: PosterFieldKey) => template.enabledFields.includes(k);

  const isProgrammeSheet =
    template.layoutMode === "programme-sheet" ||
    template.backgroundImageUrl === "/posters/programme.png";

  if (isProgrammeSheet) {
    const bgSrc = template.backgroundImageUrl || "/posters/programme.png";
    const orators = draft.speakers.filter((s) => s.trim().length > 0);
    const debaters = draft.debaters.filter((s) => s.trim().length > 0);
    const singers = draft.singers.filter((s) => s.trim().length > 0);

    const oratorColSize = 13;
    const oratorColumns = [
      orators.slice(0, oratorColSize),
      orators.slice(oratorColSize, oratorColSize * 2),
    ].filter((col) => col.length > 0);
    const oratorCols = oratorColumns.length;

    const debaterColSize = 5;
    const debaterColumns = [
      debaters.slice(0, debaterColSize),
      debaters.slice(debaterColSize, debaterColSize * 2),
    ].filter((col) => col.length > 0);
    const debaterCols = debaterColumns.length;

    const singerColSize = 4;
    const singerColumns = [
      singers.slice(0, singerColSize),
      singers.slice(singerColSize, singerColSize * 2),
      singers.slice(singerColSize * 2, singerColSize * 3),
    ].filter((col) => col.length > 0);

    return (
      <div
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[22px] bg-[#4C0612] text-[#FFF3E4] shadow-xl shadow-blue-950/20 select-none"
        style={{ containerType: "inline-size" }}
      >
        {/* Official Maroon Programme Template Background */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={bgSrc}
          alt="Samajam Programme Poster"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Subtle Team Pill at Top-Right */}
        {draft.teamName && (
          <div
            className="absolute right-[7.5%] top-[4.6%] rounded-full border border-[#F4D3B2]/35 bg-black/20 px-[2.4cqw] py-[0.7cqw] font-semibold tracking-wide text-[#F9DFC2] backdrop-blur-xs"
            style={{ fontSize: "2.1cqw" }}
          >
            {draft.teamName}
          </div>
        )}

        {/* Top 5 Role Rows (vertically centered to printed label baselines) */}
        {hasField("qiraath") && draft.qiraath && (
          <div
            className="absolute left-[25.6%] top-[10.95%] max-w-[64%] -translate-y-1/2 truncate font-semibold leading-none text-[#FFF6EC]"
            style={{ fontSize: "2.85cqw" }}
          >
            {draft.qiraath}
          </div>
        )}

        {hasField("welcomeSpeech") && draft.welcomeSpeech && (
          <div
            className="absolute left-[41.6%] top-[14.55%] max-w-[49%] -translate-y-1/2 truncate font-semibold leading-none text-[#FFF6EC]"
            style={{ fontSize: "2.85cqw" }}
          >
            {draft.welcomeSpeech}
          </div>
        )}

        {hasField("inaugurator") && draft.inaugurator && (
          <div
            className="absolute left-[34.2%] top-[17.65%] max-w-[56%] -translate-y-1/2 truncate font-semibold leading-none text-[#FFF6EC]"
            style={{ fontSize: "2.85cqw" }}
          >
            {draft.inaugurator}
          </div>
        )}

        {hasField("anchor") && draft.anchor && (
          <div
            className="absolute left-[24.4%] top-[21.21%] max-w-[65%] -translate-y-1/2 truncate font-semibold leading-none text-[#FFF6EC]"
            style={{ fontSize: "2.85cqw" }}
          >
            {draft.anchor}
          </div>
        )}

        {hasField("reviewer") && draft.reviewer && (
          <div
            className="absolute left-[27.4%] top-[24.47%] max-w-[62%] -translate-y-1/2 truncate font-semibold leading-none text-[#FFF6EC]"
            style={{ fontSize: "2.85cqw" }}
          >
            {draft.reviewer}
          </div>
        )}

        {/* Middle-Left: Orators :- (fills 13 in col 1, then overflows to col 2) */}
        {hasField("speakers") && oratorColumns.length > 0 && (
          <div
            className={`absolute left-[12.1%] top-[36.6%] grid w-[31.5%] gap-x-[1.6cqw] font-medium text-[#FFF6EC] ${
              oratorCols === 2 ? "grid-cols-2" : "grid-cols-1"
            }`}
            style={{ fontSize: oratorCols === 2 ? "1.75cqw" : "1.95cqw", lineHeight: 1.14 }}
          >
            {oratorColumns.map((col, colIdx) => (
              <div key={colIdx} className="min-w-0 space-y-[0.32cqw]">
                {col.map((name, rowIdx) => {
                  const num = colIdx * oratorColSize + rowIdx + 1;
                  return (
                    <div key={num} className="truncate">
                      {num}. {name}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* Middle-Right: Motivator, Q-Talk, Debaters */}
        {hasField("motivator") && draft.motivator && (
          <div
            className="absolute left-[63.9%] top-[36.40%] max-w-[28%] -translate-y-1/2 truncate font-medium leading-none text-[#FFF6EC]"
            style={{ fontSize: "2.5cqw" }}
          >
            {draft.motivator}
          </div>
        )}

        {hasField("qTalk") && draft.qTalk && (
          <div
            className="absolute left-[60.5%] top-[39.70%] max-w-[31%] -translate-y-1/2 truncate font-medium leading-none text-[#FFF6EC]"
            style={{ fontSize: "2.5cqw" }}
          >
            {draft.qTalk}
          </div>
        )}

        {hasField("debaters") && debaterColumns.length > 0 && (
          <div
            className={`absolute left-[50.6%] top-[46.2%] grid w-[40%] gap-x-[2cqw] font-medium text-[#FFF6EC] ${
              debaterCols === 2 ? "grid-cols-2" : "grid-cols-1"
            }`}
            style={{ fontSize: debaterCols === 2 ? "2.15cqw" : "2.4cqw", lineHeight: 1.25 }}
          >
            {debaterColumns.map((col, colIdx) => (
              <div key={colIdx} className="min-w-0 space-y-[1.0cqw]">
                {col.map((name, rowIdx) => {
                  const num = colIdx * debaterColSize + rowIdx + 1;
                  return (
                    <div key={num} className="truncate">
                      {num}. {name}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* Lower Section: Singers :- List with automatic column overflow (4 per column) */}
        {hasField("singers") && singerColumns.length > 0 && (
          <div
            className="absolute left-[11.9%] top-[70.4%] grid w-[77.5%] grid-cols-3 gap-x-[2.5cqw] font-medium text-[#FFF6EC]"
            style={{ fontSize: "2.4cqw", lineHeight: 1.3 }}
          >
            {singerColumns.map((col, colIdx) => (
              <div key={colIdx} className="space-y-[0.95cqw] min-w-0">
                {col.map((name, rowIdx) => {
                  const num = colIdx * singerColSize + rowIdx + 1;
                  return (
                    <div key={num} className="truncate">
                      {num}. {name}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {/* Bottom: Topic (baseline centered to "Topic :" label) */}
        {hasField("topic") && draft.topic && (
          <div
            className="absolute left-[33.4%] top-[88.55%] w-[57%] -translate-y-1/2 font-semibold leading-tight text-[#FFF6EC] line-clamp-2"
            style={{ fontSize: "2.7cqw" }}
          >
            {draft.topic}
          </div>
        )}
      </div>
    );
  }

  const roleCards = [
    ...(hasField("inaugurator")
      ? [{ label: "Inaugurator", value: draft.inaugurator || "TBA" }]
      : []),
    ...(hasField("chair")
      ? [{ label: "Chairperson", value: draft.chair || "TBA" }]
      : []),
    ...(hasField("anchor")
      ? [{ label: "Anchor", value: draft.anchor || "TBA" }]
      : []),
  ];

  const maxSpeakers = template.aspectRatio === "1:1" ? 3 : 4;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[22px] text-white shadow-xl shadow-blue-950/20 select-none ${
        template.aspectRatio === "1:1" ? "aspect-square" : "aspect-[4/5]"
      }`}
      style={{
        background: `linear-gradient(145deg, ${grad.from} 0%, ${grad.via} 52%, ${grad.to} 100%)`,
      }}
    >
      {/* Optional Uploaded Background Image */}
      {template.backgroundImageUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={template.backgroundImageUrl}
            alt="Poster template background"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-slate-950/55 via-slate-950/45 to-slate-950/75"
          />
        </>
      )}

      {/* Subtle Decorative Concentric Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full border border-white/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full border border-white/15"
      />

      {/* Inner Frame */}
      <div
        className={`relative z-10 flex h-full flex-col justify-between rounded-[18px] border border-white/25 ${
          compact ? "m-2.5 p-3" : "m-3.5 p-5"
        }`}
      >
        {/* Top Section */}
        <div className="space-y-2.5 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm ring-1 ring-white/25">
            <span>{draft.associationName}</span>
            <span className="text-white/60">·</span>
            <span>{draft.subtitleBadge}</span>
          </div>

          {hasField("programmeTitle") && (
            <h3
              className={`font-bold tracking-tight text-white leading-tight ${
                compact ? "text-sm" : "text-xl sm:text-[22px]"
              }`}
            >
              {draft.programmeTitle}
            </h3>
          )}

          {(hasField("dateTime") || hasField("venue")) && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-sky-100">
              {hasField("dateTime") && (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" aria-hidden="true" />
                  {draft.dateDisplay} · {draft.timeLabel}
                </span>
              )}
              {hasField("venue") && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {draft.venue}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Middle Content */}
        <div className="my-auto space-y-2.5 py-2">
          {hasField("topic") && draft.topic.trim() && (
            <div className="rounded-2xl border border-white/25 bg-white/15 px-3.5 py-2.5 text-center backdrop-blur-md">
              <p
                className="text-[9px] font-bold uppercase tracking-widest"
                style={{ color: grad.accent }}
              >
                Weekly Theme / Topic
              </p>
              <p
                className={`mt-1 font-semibold text-white leading-snug ${
                  compact ? "text-xs" : "text-sm"
                }`}
              >
                {draft.topic}
              </p>
            </div>
          )}

          {roleCards.length > 0 && (
            <div
              className={`grid gap-2 ${
                roleCards.length === 1
                  ? "grid-cols-1"
                  : roleCards.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
              }`}
            >
              {roleCards.map((rc) => (
                <div
                  key={rc.label}
                  className="rounded-xl border border-white/20 bg-slate-950/30 px-2 py-2 text-center backdrop-blur-sm"
                >
                  <p
                    className="text-[9px] font-bold uppercase tracking-wider"
                    style={{ color: grad.accent }}
                  >
                    {rc.label}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-white">
                    {rc.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {hasField("speakers") && draft.speakers.length > 0 && (
            <div className="rounded-2xl bg-white/95 p-3 text-slate-900 shadow-sm">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <Mic className="h-3 w-3 text-[#234B84]" aria-hidden="true" />
                <span>Featured Speakers</span>
              </div>
              <ul className="space-y-1.5">
                {draft.speakers.slice(0, maxSpeakers).map((sp, idx) => (
                  <li
                    key={idx}
                    className="flex items-center gap-2 text-[11px] font-semibold text-slate-800"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#12161E] text-[9px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="truncate">{sp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        {hasField("footerNote") && (
          <p className="text-center text-[10px] font-medium text-white/85">
            {draft.footerNote}
          </p>
        )}
      </div>
    </div>
  );
}
