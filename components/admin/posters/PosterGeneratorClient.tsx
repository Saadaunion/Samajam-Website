"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Layers,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  UploadCloud,
  Users,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { CustomDatePicker } from "@/components/admin/shared/CustomDatePicker";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { PosterCanvasPreview } from "@/components/admin/posters/PosterCanvasPreview";
import { formatTuesdayDisplay } from "@/lib/calendar-engine";
import { useProgrammesQuery } from "@/lib/hooks/useProgrammes";
import { useSettingsQuery } from "@/lib/hooks/useSettings";
import { useStudentsQuery } from "@/lib/hooks/useStudents";
import { useTeamsQuery } from "@/lib/hooks/useTeams";
import {
  exportPosterPng,
  exportPosterPrintPdf,
} from "@/lib/poster-canvas-export";
import {
  INITIAL_POSTER_TEMPLATES,
  INITIAL_PROGRAMME_DETAILS,
  POSTER_GRADIENT_PRESETS,
  buildPosterDraftFromProgramme,
  type PosterDraftData,
  type PosterTemplate,
} from "@/lib/programmes-posters-data";
import { INITIAL_SETTINGS_STATE } from "@/lib/settings-mock-data";
import { getTeamColorHex, getTeamDotClass } from "@/lib/teams-mock-data";

interface StudentOptionItem {
  id: string;
  name: string;
  className: string;
}

function StudentRoleCombobox({
  value,
  placeholder,
  ariaLabel,
  students,
  onCommit,
}: {
  value: string;
  placeholder: string;
  ariaLabel: string;
  students: StudentOptionItem[];
  onCommit: (nextVal: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [localText, setLocalText] = useState(value);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalText(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, [open]);

  const filteredStudents = useMemo(() => {
    const q = localText.trim().toLowerCase();
    if (!q || q === value.trim().toLowerCase()) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
    );
  }, [students, localText, value]);

  const commitText = () => {
    const trimmed = localText.trim();
    if (trimmed !== value.trim()) {
      onCommit(trimmed);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-slate-900">
        <input
          type="text"
          value={localText}
          aria-label={ariaLabel}
          placeholder={placeholder}
          onChange={(e) => setLocalText(e.target.value)}
          onBlur={() => {
            commitText();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitText();
              setOpen(false);
            }
          }}
          className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {students.length > 0 && (
          <button
            type="button"
            aria-label={`Select student for ${ariaLabel}`}
            aria-expanded={open}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpen((o) => !o)}
            className="flex h-full items-center justify-center border-l border-slate-200/80 px-2.5 py-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {open && students.length > 0 && (
        <div className="absolute right-0 left-0 z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl shadow-slate-900/10">
          {filteredStudents.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-400">
              No matching students
            </p>
          ) : (
            filteredStudents.map((st) => {
              const selected = st.name === value;
              return (
                <button
                  key={st.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setLocalText(st.name);
                    setOpen(false);
                    if (st.name !== value) {
                      onCommit(st.name);
                    }
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    selected
                      ? "bg-sky-50 font-semibold text-[#234B84]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="truncate">{st.name}</span>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {st.className}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

interface PendingRoleOverride {
  fieldKey: string;
  roleLabel: string;
  originalValue: string;
  nextValue: string;
  apply: () => void;
}

export function PosterGeneratorClient() {
  const { data: programmesData = [], isLoading: isProgrammesLoading } =
    useProgrammesQuery();
  const { data: teamsData } = useTeamsQuery();
  const { data: studentsData = [] } = useStudentsQuery();
  const { data: settingsData } = useSettingsQuery();

  const programmes = useMemo(
    () =>
      programmesData.length > 0 ? programmesData : INITIAL_PROGRAMME_DETAILS,
    [programmesData]
  );
  const teams = useMemo(() => teamsData?.teams ?? [], [teamsData?.teams]);
  const activeStudents = useMemo(
    () => studentsData.filter((s) => s.active),
    [studentsData]
  );

  const [selectedProgrammeId, setSelectedProgrammeId] = useState<string>(
    INITIAL_PROGRAMME_DETAILS[0].id
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string>("all");
  const [templates, setTemplates] = useState<PosterTemplate[]>(
    INITIAL_POSTER_TEMPLATES
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    INITIAL_POSTER_TEMPLATES[0].id
  );
  const [draft, setDraft] = useState<PosterDraftData>(() =>
    buildPosterDraftFromProgramme(INITIAL_PROGRAMME_DETAILS[0])
  );
  const [baselineDraft, setBaselineDraft] = useState<PosterDraftData>(() =>
    buildPosterDraftFromProgramme(INITIAL_PROGRAMME_DETAILS[0])
  );
  const [confirmedOverrides, setConfirmedOverrides] = useState<Set<string>>(
    () => new Set()
  );
  const [pendingOverride, setPendingOverride] =
    useState<PendingRoleOverride | null>(null);
  const [newSpeakerText, setNewSpeakerText] = useState("");
  const [newDebaterText, setNewDebaterText] = useState("");
  const [newSingerText, setNewSingerText] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportingAllTeams, setExportingAllTeams] = useState(false);
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const hasSyncedLiveRef = useRef(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const applyDraftFromProgramme = (
    prog: (typeof programmes)[number],
    teamId: string
  ) => {
    const built = buildPosterDraftFromProgramme(prog, {
      teams,
      filterTeamId: teamId,
      associationName: settingsData?.associationName,
    });
    setDraft(built);
    setBaselineDraft(built);
    setConfirmedOverrides(new Set());
  };

  const requestRoleChange = (
    fieldKey: string,
    roleLabel: string,
    originalValue: string,
    nextValue: string,
    apply: () => void
  ) => {
    if (
      originalValue.trim().length > 0 &&
      nextValue.trim() !== originalValue.trim() &&
      !confirmedOverrides.has(fieldKey)
    ) {
      setPendingOverride({
        fieldKey,
        roleLabel,
        originalValue,
        nextValue: nextValue.trim() || "(Cleared)",
        apply,
      });
      return;
    }
    apply();
  };

  // Sync first live programme once loaded from Supabase
  useEffect(() => {
    if (programmesData.length > 0 && !hasSyncedLiveRef.current) {
      hasSyncedLiveRef.current = true;
      const first = programmesData[0];
      setSelectedProgrammeId(first.id);
      const initialTeam = first.teamId ?? "all";
      setSelectedTeamId(initialTeam);
      const built = buildPosterDraftFromProgramme(first, {
        teams,
        filterTeamId: initialTeam,
        associationName: settingsData?.associationName,
      });
      setDraft(built);
      setBaselineDraft(built);
      setConfirmedOverrides(new Set());
    }
  }, [programmesData, teams, settingsData?.associationName]);

  const currentProgramme = useMemo(
    () =>
      programmes.find((p) => p.id === selectedProgrammeId) ?? programmes[0],
    [programmes, selectedProgrammeId]
  );

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId),
    [teams, selectedTeamId]
  );

  const teamScopedStudents = useMemo(() => {
    if (selectedTeamId === "all") return activeStudents;
    const filtered = activeStudents.filter((s) => s.teamId === selectedTeamId);
    return filtered.length > 0 ? filtered : activeStudents;
  }, [activeStudents, selectedTeamId]);

  const activeTemplate = useMemo(
    () =>
      templates.find((t) => t.id === selectedTemplateId) ?? templates[0],
    [templates, selectedTemplateId]
  );

  const isProgrammeSheet =
    activeTemplate.layoutMode === "programme-sheet" ||
    activeTemplate.backgroundImageUrl === "/posters/programme.png";

  const updateActiveTemplate = (patch: Partial<PosterTemplate>) => {
    setTemplates((prev) =>
      prev.map((t) => (t.id === activeTemplate.id ? { ...t, ...patch } : t))
    );
  };

  const handleLoadProgramme = (progId: string) => {
    setSelectedProgrammeId(progId);
    const prog =
      programmes.find((p) => p.id === progId) ?? programmes[0];
    const nextTeamId = prog.teamId ?? selectedTeamId;
    setSelectedTeamId(nextTeamId);
    applyDraftFromProgramme(prog, nextTeamId);

    showToast(`Pre-filled poster from "${prog.title}"`);
  };

  const handleSelectTeam = (nextTeamId: string) => {
    setSelectedTeamId(nextTeamId);
    const prog = currentProgramme;
    if (!prog) return;
    applyDraftFromProgramme(prog, nextTeamId);
    const teamLabel =
      nextTeamId === "all"
        ? "All Teams"
        : teams.find((t) => t.id === nextTeamId)?.name ?? "Selected Team";
    showToast(`Updated roles & students for ${teamLabel}`);
  };

  const handleSelectDate = (iso: string) => {
    if (!iso) return;
    const matched =
      (selectedTeamId !== "all"
        ? programmes.find(
            (p) => p.date === iso && p.teamId === selectedTeamId
          )
        : undefined) ?? programmes.find((p) => p.date === iso);

    if (matched) {
      setSelectedProgrammeId(matched.id);
      const nextTeamId =
        selectedTeamId !== "all" ? selectedTeamId : (matched.teamId ?? "all");
      setSelectedTeamId(nextTeamId);
      applyDraftFromProgramme(matched, nextTeamId);
      showToast(`Loaded "${matched.title}" (${matched.dateDisplay})`);
    } else {
      setDraft((prev) => ({
        ...prev,
        dateIso: iso,
        dateDisplay: formatTuesdayDisplay(iso),
      }));
      showToast(
        `No programme scheduled on ${formatTuesdayDisplay(iso)} — date updated`
      );
    }
  };

  const handleResetFromProgramme = () => {
    const prog = currentProgramme;
    if (!prog) return;
    applyDraftFromProgramme(prog, selectedTeamId);
    showToast("Reset poster fields from programme roles");
  };

  const handleBgUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("Please choose an image file (PNG, JPG, WebP)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateActiveTemplate({ backgroundImageUrl: reader.result });
        showToast("Applied custom background image");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddSpeaker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpeakerText.trim()) return;
    setDraft((prev) => ({
      ...prev,
      speakers: [...prev.speakers, newSpeakerText.trim()],
    }));
    setNewSpeakerText("");
  };

  const handleUpdateSpeaker = (idx: number, val: string) => {
    setDraft((prev) => ({
      ...prev,
      speakers: prev.speakers.map((s, i) => (i === idx ? val : s)),
    }));
  };

  const handleRemoveSpeaker = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      speakers: prev.speakers.filter((_, i) => i !== idx),
    }));
  };

  const handleDownloadPng = async () => {
    setExporting(true);
    try {
      const prefix = selectedTeam
        ? `samajam-poster-${selectedTeam.shortName}`
        : undefined;
      await exportPosterPng(draft, activeTemplate, prefix);
      showToast(
        selectedTeam
          ? `Downloaded PNG poster for ${selectedTeam.name}`
          : "Downloaded high-resolution PNG poster"
      );
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadAllTeamPosters = async () => {
    if (!currentProgramme || teams.length === 0) return;
    setExportingAllTeams(true);
    try {
      for (const team of teams) {
        const teamDraft = buildPosterDraftFromProgramme(currentProgramme, {
          teams,
          filterTeamId: team.id,
          associationName: settingsData?.associationName,
        });
        await exportPosterPng(
          teamDraft,
          activeTemplate,
          `samajam-poster-${team.shortName}`
        );
        await new Promise((r) => setTimeout(r, 180));
      }
      showToast(`Downloaded ${teams.length} team posters`);
    } finally {
      setExportingAllTeams(false);
    }
  };

  const handlePrintPdf = async () => {
    setExporting(true);
    try {
      const ok = await exportPosterPrintPdf(draft, activeTemplate);
      if (!ok) {
        showToast("Please allow popups to print or save as PDF");
      } else {
        showToast("Opened print preview for PDF export");
      }
    } finally {
      setExporting(false);
    }
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/admin/posters");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
      showToast("Copied /admin/posters");
    } catch {
      showToast("Route: /admin/posters");
    }
  };

  const hasField = (
    key: PosterTemplate["enabledFields"][number]
  ): boolean => activeTemplate.enabledFields.includes(key);

  return (
    <AdminShell
      activeNavId="posters"
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Compact Studio Hero Header */}
      <section className="mt-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-md ring-1 ring-white/20">
            <span
              className="h-2 w-2 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            POSTER GENERATOR · HTML5 CANVAS PNG &amp; PDF
          </div>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Weekly Poster Generator
          </h1>
          <p className="mt-2 max-w-xl text-sm text-sky-100/90">
            Pre-fills bilingual Malayalam &amp; English fields directly from any
            scheduled Tuesday programme with live inline editing and instant PNG
            or PDF export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={exporting}
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50 disabled:opacity-60"
          >
            <Printer className="h-4 w-4 text-[#234B84]" aria-hidden="true" />
            Print / Save PDF
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800 disabled:opacity-60"
          >
            <Download className="h-4 w-4 text-sky-300" aria-hidden="true" />
            Download PNG
          </button>
        </div>
      </section>

      {/* Main Floating White Split Poster Studio */}
      <section className="mt-6 min-h-[calc(100dvh-8.5rem)] overflow-visible rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Breadcrumb & Pre-Fill Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 sm:px-7">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Admin</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>Posters</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span className="font-mono font-medium text-slate-800">
              /poster-generator
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              aria-label="Copy poster generator route path"
              title="Copy route"
              className="ml-1 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              {copiedPath ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <CustomSelect
              ariaLabel="Load programme data into poster"
              size="sm"
              rounded="full"
              value={selectedProgrammeId}
              onChange={handleLoadProgramme}
              className="w-68"
              options={programmes.map((p) => ({
                value: p.id,
                label: `${p.dateDisplay} · ${p.title}`,
              }))}
            />

            <div className="w-44">
              <CustomDatePicker
                ariaLabel="Filter or load programme by Tuesday date"
                value={draft.dateIso}
                onChange={handleSelectDate}
                highlightTuesdays
              />
            </div>

            <CustomSelect
              ariaLabel="Filter roles by team"
              size="sm"
              rounded="full"
              value={selectedTeamId}
              onChange={handleSelectTeam}
              className="w-44"
              options={[
                { value: "all", label: "All Teams" },
                ...teams.map((t) => ({
                  value: t.id,
                  label: t.name,
                  dotClass: getTeamDotClass(t.color),
                  dotColor: getTeamColorHex(t.color),
                })),
              ]}
            />

            <CustomSelect
              ariaLabel="Select poster template"
              size="sm"
              rounded="full"
              value={selectedTemplateId}
              onChange={setSelectedTemplateId}
              className="w-56"
              options={templates.map((t) => ({
                value: t.id,
                label: t.name,
              }))}
            />

            <Link
              href="/admin/poster-templates"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Layers className="h-3.5 w-3.5 text-[#234B84]" aria-hidden="true" />
              Manage Templates
            </Link>
          </div>
        </div>

        {/* Split Editor + Live Preview Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_430px]">
          {/* Left Form Editor */}
          <div className="min-w-0 space-y-5 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                    Edit Poster Content
                  </h2>
                  <BadgeCheck
                    className="h-5 w-5 fill-[#2563EB] text-white"
                    aria-label="Auto-filled"
                  />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  All changes reflect instantaneously on the live poster preview.
                </p>
              </div>

              <button
                type="button"
                onClick={handleResetFromProgramme}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset from Programme
              </button>
            </div>

            {/* Team Scope & Per-Team Download Bar */}
            {teams.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/55 px-4 py-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#234B84]">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    Team Roles:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectTeam("all")}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      selectedTeamId === "all"
                        ? "bg-slate-900 text-white"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    All Teams
                  </button>
                  {teams.map((t) => {
                    const active = selectedTeamId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTeam(t.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? "bg-slate-900 text-white"
                            : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${getTeamDotClass(t.color)}`}
                          style={{ backgroundColor: getTeamColorHex(t.color) }}
                          aria-hidden="true"
                        />
                        {t.shortName}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={exportingAllTeams || isProgrammesLoading}
                  onClick={handleDownloadAllTeamPosters}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#234B84] px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition hover:bg-[#1b3a68] disabled:opacity-60"
                >
                  <Download className="h-3 w-3" aria-hidden="true" />
                  {exportingAllTeams
                    ? "Downloading..."
                    : `Download All ${teams.length} Teams`}
                </button>
              </div>
            )}

            {/* Quick Style & Aspect Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-semibold text-slate-600">
                  Theme:
                </span>
                {POSTER_GRADIENT_PRESETS.map((g) => {
                  const active = activeTemplate.gradientId === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      title={g.name}
                      aria-label={`Use ${g.name} theme`}
                      aria-pressed={active}
                      onClick={() => updateActiveTemplate({ gradientId: g.id })}
                      className={`h-7 w-7 rounded-full transition ${
                        active
                          ? "ring-2 ring-slate-900 ring-offset-2"
                          : "ring-1 ring-slate-200 hover:scale-105"
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                      }}
                    />
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-xl bg-white p-0.5 ring-1 ring-slate-200/90">
                  {(["4:5", "1:1"] as const).map((r) => {
                    const active = activeTemplate.aspectRatio === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() =>
                          updateActiveTemplate({ aspectRatio: r })
                        }
                        className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                          active
                            ? "bg-[#12161E] text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>

                <input
                  ref={bgFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleBgUpload(f);
                  }}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => bgFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <UploadCloud className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  BG Image
                </button>
                {activeTemplate.backgroundImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveTemplate({ backgroundImageUrl: undefined })
                    }
                    aria-label="Clear custom background image"
                    className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Title & Subtitle Badge */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Programme Title
                </label>
                <input
                  type="text"
                  value={draft.programmeTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      programmeTitle: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Header Tagline Badge
                </label>
                <input
                  type="text"
                  value={draft.subtitleBadge}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      subtitleBadge: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Date, Time & Venue */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tuesday Date
                </label>
                <CustomDatePicker
                  ariaLabel="Poster Tuesday date"
                  value={draft.dateIso}
                  onChange={handleSelectDate}
                  highlightTuesdays
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Session Time
                </label>
                <input
                  type="text"
                  value={draft.timeLabel}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, timeLabel: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Venue / Hall
                </label>
                <input
                  type="text"
                  value={draft.venue}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, venue: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Topic & Quick Malayalam/English Chips */}
            {hasField("topic") && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Theme / Speech Topic (Malayalam &amp; English Unicode)
                </label>
                <input
                  type="text"
                  value={draft.topic}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, topic: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(
                    settingsData?.topicPresets ??
                    INITIAL_SETTINGS_STATE.topicPresets
                  ).map((presetTopic) => (
                    <button
                      key={presetTopic}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, topic: presetTopic }))
                      }
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-sky-50 hover:text-[#234B84]"
                    >
                      {presetTopic}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Assigned Roles & Students (Single-Slot Roles) */}
            {(hasField("qiraath") ||
              hasField("welcomeSpeech") ||
              hasField("inaugurator") ||
              hasField("anchor") ||
              hasField("reviewer") ||
              hasField("chair") ||
              hasField("motivator") ||
              hasField("qTalk")) && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-800">
                    Assigned Stage Roles &amp; Students
                  </p>
                  <span className="text-[11px] text-slate-500">
                    {selectedTeam
                      ? `Scoped to ${selectedTeam.name}`
                      : "All teams"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      { key: "qiraath", label: "Qira'ath" },
                      { key: "welcomeSpeech", label: "Welcome Speech" },
                      { key: "inaugurator", label: "Inauguration" },
                      { key: "anchor", label: "Anchor" },
                      { key: "reviewer", label: "Reviewer" },
                      { key: "motivator", label: "Motivator" },
                      { key: "qTalk", label: "Q-Talk" },
                      { key: "chair", label: "Chairperson" },
                    ] as const
                  )
                    .filter((item) => hasField(item.key))
                    .map((item) => {
                      const isPrefilled =
                        baselineDraft[item.key].trim().length > 0 &&
                        draft[item.key].trim() === baselineDraft[item.key].trim();
                      return (
                        <div key={item.key} className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-slate-700">
                              {item.label}
                            </label>
                            {isPrefilled && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                Team Assigned
                              </span>
                            )}
                          </div>
                          <StudentRoleCombobox
                            value={draft[item.key]}
                            ariaLabel={item.label}
                            placeholder={`Select or type ${item.label} student...`}
                            students={teamScopedStudents}
                            onCommit={(nextVal) =>
                              requestRoleChange(
                                item.key,
                                item.label,
                                baselineDraft[item.key],
                                nextVal,
                                () =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    [item.key]: nextVal,
                                  }))
                              )
                            }
                          />
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Orators / Speakers List */}
            {hasField("speakers") && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-800">
                    Orators / Featured Speakers ({draft.speakers.length})
                  </p>
                  {baselineDraft.speakers.length > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      Pre-filled from Team Admin
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  {draft.speakers.map((sp, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#12161E] text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <StudentRoleCombobox
                          value={sp}
                          ariaLabel={`Speaker ${idx + 1}`}
                          placeholder="Select or type orator..."
                          students={teamScopedStudents}
                          onCommit={(nextVal) =>
                            requestRoleChange(
                              `speaker-edit-${idx}`,
                              `Orator #${idx + 1}`,
                              baselineDraft.speakers[idx] ?? "",
                              nextVal,
                              () => handleUpdateSpeaker(idx, nextVal)
                            )
                          }
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          requestRoleChange(
                            `speaker-remove-${idx}`,
                            `Orator #${idx + 1}`,
                            baselineDraft.speakers.includes(sp) ? sp : "",
                            "(Removed)",
                            () => handleRemoveSpeaker(idx)
                          )
                        }
                        aria-label={`Remove speaker ${idx + 1}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddSpeaker}
                  className="mt-2.5 flex items-center gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <StudentRoleCombobox
                      value={newSpeakerText}
                      ariaLabel="New orator entry"
                      placeholder="Select or type orator name..."
                      students={teamScopedStudents}
                      onCommit={(val) => {
                        if (!val.trim()) return;
                        setDraft((prev) => ({
                          ...prev,
                          speakers: [...prev.speakers, val.trim()],
                        }));
                        setNewSpeakerText("");
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl bg-[#12161E] px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                </form>
              </div>
            )}

            {/* Debaters & Singers Lists */}
            {(hasField("debaters") || hasField("singers")) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {hasField("debaters") && (
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">
                        Debaters ({draft.debaters.length})
                      </p>
                      {baselineDraft.debaters.length > 0 && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Assigned
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {draft.debaters.map((d, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <div className="min-w-0 flex-1">
                            <StudentRoleCombobox
                              value={d}
                              ariaLabel={`Debater ${idx + 1}`}
                              placeholder="Select or type debater..."
                              students={teamScopedStudents}
                              onCommit={(nextVal) =>
                                requestRoleChange(
                                  `debater-edit-${idx}`,
                                  `Debater #${idx + 1}`,
                                  baselineDraft.debaters[idx] ?? "",
                                  nextVal,
                                  () =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      debaters: prev.debaters.map((item, i) =>
                                        i === idx ? nextVal : item
                                      ),
                                    }))
                                )
                              }
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              requestRoleChange(
                                `debater-remove-${idx}`,
                                `Debater #${idx + 1}`,
                                baselineDraft.debaters.includes(d) ? d : "",
                                "(Removed)",
                                () =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    debaters: prev.debaters.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }))
                              )
                            }
                            aria-label={`Remove debater ${idx + 1}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <div className="min-w-0 flex-1">
                        <StudentRoleCombobox
                          value={newDebaterText}
                          ariaLabel="Add debater"
                          placeholder="Select or type debater..."
                          students={teamScopedStudents}
                          onCommit={(val) => {
                            if (!val.trim()) return;
                            setDraft((prev) => ({
                              ...prev,
                              debaters: [...prev.debaters, val.trim()],
                            }));
                            setNewDebaterText("");
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {hasField("singers") && (
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-800">
                        Singers ({draft.singers.length})
                      </p>
                      {baselineDraft.singers.length > 0 && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Assigned
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {draft.singers.map((s, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <div className="min-w-0 flex-1">
                            <StudentRoleCombobox
                              value={s}
                              ariaLabel={`Singer ${idx + 1}`}
                              placeholder="Select or type singer..."
                              students={teamScopedStudents}
                              onCommit={(nextVal) =>
                                requestRoleChange(
                                  `singer-edit-${idx}`,
                                  `Singer #${idx + 1}`,
                                  baselineDraft.singers[idx] ?? "",
                                  nextVal,
                                  () =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      singers: prev.singers.map((item, i) =>
                                        i === idx ? nextVal : item
                                      ),
                                    }))
                                )
                              }
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              requestRoleChange(
                                `singer-remove-${idx}`,
                                `Singer #${idx + 1}`,
                                baselineDraft.singers.includes(s) ? s : "",
                                "(Removed)",
                                () =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    singers: prev.singers.filter(
                                      (_, i) => i !== idx
                                    ),
                                  }))
                              )
                            }
                            aria-label={`Remove singer ${idx + 1}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <div className="min-w-0 flex-1">
                        <StudentRoleCombobox
                          value={newSingerText}
                          ariaLabel="Add singer"
                          placeholder="Select or type singer..."
                          students={teamScopedStudents}
                          onCommit={(val) => {
                            if (!val.trim()) return;
                            setDraft((prev) => ({
                              ...prev,
                              singers: [...prev.singers, val.trim()],
                            }));
                            setNewSingerText("");
                          }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Footer Note */}
            {hasField("footerNote") && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Footer Notice Text
                </label>
                <input
                  type="text"
                  value={draft.footerNote}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      footerNote: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Right Live Poster Preview Stage */}
          <aside
            aria-label="Live poster preview"
            className="flex flex-col items-center justify-between border-t border-slate-200/80 bg-slate-50/55 p-6 xl:border-t-0 xl:border-l xl:border-slate-200/80"
          >
            <div className="w-full max-w-[360px]">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  Live Canvas Preview
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-500 ring-1 ring-slate-200/80">
                  {isProgrammeSheet
                    ? "2048 × 2560 px"
                    : `1080 × ${activeTemplate.aspectRatio === "1:1" ? "1080" : "1350"} px`}
                </span>
              </div>

              <PosterCanvasPreview draft={draft} template={activeTemplate} />
            </div>

            <div className="mt-6 w-full max-w-[360px] space-y-2.5 border-t border-slate-200/80 pt-4">
              <button
                type="button"
                disabled={exporting}
                onClick={handleDownloadPng}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#12161E] py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                {exporting
                  ? "Rendering Poster..."
                  : selectedTeam
                    ? `Download ${selectedTeam.shortName} PNG`
                    : "Download High-Res PNG"}
              </button>

              {teams.length > 0 && (
                <button
                  type="button"
                  disabled={exportingAllTeams || isProgrammesLoading}
                  onClick={handleDownloadAllTeamPosters}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-sky-200 bg-sky-50/70 py-2.5 text-xs font-semibold text-[#234B84] transition hover:bg-sky-100 disabled:opacity-60"
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {exportingAllTeams
                    ? "Downloading Team Posters..."
                    : `Download All ${teams.length} Team Posters`}
                </button>
              )}

              <button
                type="button"
                disabled={exporting}
                onClick={handlePrintPdf}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white py-2.5 text-xs font-semibold text-[#234B84] transition hover:bg-sky-50 disabled:opacity-60"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print / Save as PDF
              </button>
            </div>
          </aside>
        </div>
      </section>

      {/* Confirmation Dialog when editing a Team Admin pre-filled role */}
      <AdminModal
        open={Boolean(pendingOverride)}
        onClose={() => setPendingOverride(null)}
        title="Confirm Pre-Filled Role Edit"
        subtitle="This role was already assigned by the Team Admin for this Tuesday programme."
        size="md"
      >
        {pendingOverride && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <div className="text-xs text-amber-900">
                <p className="font-semibold">
                  Role: {pendingOverride.roleLabel}
                </p>
                <p className="mt-1">
                  Assigned by Team Admin:{" "}
                  <span className="font-semibold">
                    {pendingOverride.originalValue}
                  </span>
                </p>
                <p className="mt-0.5">
                  New poster value:{" "}
                  <span className="font-semibold">
                    {pendingOverride.nextValue}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingOverride(null)}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Assigned
              </button>
              <button
                type="button"
                onClick={() => {
                  const { fieldKey, apply } = pendingOverride;
                  setConfirmedOverrides((prev) => {
                    const next = new Set(prev);
                    next.add(fieldKey);
                    return next;
                  });
                  apply();
                  setPendingOverride(null);
                  showToast("Updated poster role override");
                }}
                className="rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Confirm Change
              </button>
            </div>
          </div>
        )}
      </AdminModal>
    </AdminShell>
  );
}
