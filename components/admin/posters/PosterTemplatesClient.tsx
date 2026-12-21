"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { AdminModal } from "@/components/admin/shared/AdminModal";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { CustomSelect } from "@/components/admin/shared/CustomSelect";
import { PosterCanvasPreview } from "@/components/admin/posters/PosterCanvasPreview";
import { RoundCheckbox } from "@/components/admin/shared/RoundCheckbox";
import {
  INITIAL_POSTER_TEMPLATES,
  INITIAL_PROGRAMME_DETAILS,
  POSTER_FIELD_META,
  POSTER_GRADIENT_PRESETS,
  buildPosterDraftFromProgramme,
  type PosterFieldKey,
  type PosterLayoutMode,
  type PosterTemplate,
  type PosterTemplateType,
} from "@/lib/programmes-posters-data";
import { useProgrammesQuery } from "@/lib/hooks/useProgrammes";
import { useSettingsQuery } from "@/lib/hooks/useSettings";
import { useTeamsQuery } from "@/lib/hooks/useTeams";

const TEMPLATE_TYPE_LABELS: Record<PosterTemplateType, string> = {
  team: "Team",
  general: "General",
  speech: "Speech",
  anchoring: "Anchoring",
  special: "Special",
};

export function PosterTemplatesClient() {
  const [templates, setTemplates] = useState<PosterTemplate[]>(
    INITIAL_POSTER_TEMPLATES
  );
  const [selectedId, setSelectedId] = useState<string>(
    INITIAL_POSTER_TEMPLATES[0].id
  );
  const [typeFilter, setTypeFilter] = useState<"all" | PosterTemplateType>(
    "all"
  );
  const [copiedPath, setCopiedPath] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  // New template modal
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<PosterTemplateType>("team");
  const [newGradientId, setNewGradientId] = useState("ocean");
  const [newRatio, setNewRatio] = useState<"4:5" | "1:1">("4:5");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const { data: programmesData = [] } = useProgrammesQuery();
  const { data: teamsData } = useTeamsQuery();
  const { data: settingsData } = useSettingsQuery();

  const sampleDraft = useMemo(() => {
    const liveProg = programmesData[0] ?? INITIAL_PROGRAMME_DETAILS[0];
    return buildPosterDraftFromProgramme(liveProg, {
      teams: teamsData?.teams,
      associationName: settingsData?.associationName,
    });
  }, [programmesData, teamsData?.teams, settingsData?.associationName]);

  const filteredTemplates = useMemo(() => {
    if (typeFilter === "all") return templates;
    return templates.filter((t) => t.type === typeFilter);
  }, [templates, typeFilter]);

  const activeTemplate = useMemo(() => {
    return (
      templates.find((t) => t.id === selectedId) ??
      filteredTemplates[0] ??
      templates[0]
    );
  }, [templates, filteredTemplates, selectedId]);

  const updateActiveTemplate = (patch: Partial<PosterTemplate>) => {
    if (!activeTemplate) return;
    setTemplates((prev) =>
      prev.map((t) => (t.id === activeTemplate.id ? { ...t, ...patch } : t))
    );
  };

  const handleToggleField = (fieldKey: PosterFieldKey) => {
    if (!activeTemplate) return;
    const exists = activeTemplate.enabledFields.includes(fieldKey);
    const nextFields = exists
      ? activeTemplate.enabledFields.filter((f) => f !== fieldKey)
      : [...activeTemplate.enabledFields, fieldKey];
    updateActiveTemplate({ enabledFields: nextFields });
  };

  const handleSetDefault = (tpl: PosterTemplate) => {
    setTemplates((prev) =>
      prev.map((t) => {
        if (t.type !== tpl.type) return t;
        return { ...t, isDefault: t.id === tpl.id };
      })
    );
    showToast(`Set "${tpl.name}" as default for ${TEMPLATE_TYPE_LABELS[tpl.type]}`);
  };

  const handleDuplicate = (tpl: PosterTemplate) => {
    const clone: PosterTemplate = {
      ...tpl,
      id: `tpl-${Date.now()}`,
      name: `${tpl.name} (Copy)`,
      isDefault: false,
      usageCount: 0,
    };
    setTemplates((prev) => [...prev, clone]);
    setSelectedId(clone.id);
    showToast(`Duplicated "${tpl.name}"`);
  };

  const handleBgUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("Please select a PNG, JPG, or WebP background image");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateActiveTemplate({ backgroundImageUrl: reader.result });
        showToast("Applied custom background image to template");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: PosterTemplate = {
      id: `tpl-${Date.now()}`,
      name: newName.trim(),
      type: newType,
      description: "Custom Samajam poster layout template.",
      aspectRatio: newRatio,
      gradientId: newGradientId,
      isDefault: false,
      usageCount: 0,
      enabledFields: [
        "programmeTitle",
        "dateTime",
        "venue",
        "topic",
        "inaugurator",
        "chair",
        "anchor",
        "speakers",
        "footerNote",
      ],
    };
    setTemplates((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewOpen(false);
    setNewName("");
    showToast(`Created template "${created.name}"`);
  };

  const handleCopyPath = async () => {
    try {
      await navigator.clipboard.writeText("/admin/poster-templates");
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 1800);
      showToast("Copied /admin/poster-templates");
    } catch {
      showToast("Route: /admin/poster-templates");
    }
  };

  return (
    <AdminShell
      activeNavId="templates"
      toastMessage={toast}
      onShowToast={showToast}
    >
      {/* Hero Strip */}
      <section className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-md ring-1 ring-white/20">
            <span
              className="h-2 w-2 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            POSTER TEMPLATES · WEEKLY CONFIGURATIONS
          </div>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Poster Templates
          </h1>
          <p className="mt-2 max-w-xl text-sm text-sky-100/90">
            Configure default pre-filled fields per programme type (Team,
            General, Speech, Anchoring, Special) and upload custom backgrounds.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#12161E] px-5 py-2 text-sm font-medium text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4 text-sky-300" aria-hidden="true" />
              New Template
            </button>

            <Link
              href="/admin/posters"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-slate-900 shadow-lg shadow-blue-950/10 transition hover:bg-sky-50"
            >
              <Sparkles className="h-4 w-4 text-sky-600" aria-hidden="true" />
              Open Poster Generator
            </Link>
          </div>
        </div>

        {/* Right Stacked 3-Layer Frosted Card */}
        <div className="flex lg:col-span-5 lg:justify-end">
          <div className="relative w-full max-w-[500px] pt-4 lg:ml-auto">
            <div
              aria-hidden="true"
              className="absolute inset-x-7 top-0 h-10 rounded-[22px] border border-white/15 bg-white/10"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-3.5 top-2 h-10 rounded-[23px] border border-white/20 bg-white/15"
            />

            <div className="relative rounded-[24px] border border-white/30 bg-gradient-to-br from-sky-300/35 via-sky-400/25 to-blue-600/30 p-6 text-white shadow-xl shadow-blue-950/15 backdrop-blur-xl">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-white/95">
                  TEMPLATE LIBRARY
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white ring-1 ring-white/20">
                  Unicode Malayalam &amp; English
                </span>
              </div>

              <div className="my-4 text-center">
                <p className="font-sans text-[34px] font-semibold tracking-tight tabular-nums text-white sm:text-[38px]">
                  {templates.length} {templates.length === 1 ? "Template" : "Templates"}
                </p>
                <p className="mt-0.5 text-xs font-medium text-white/85">
                  Official Samajam 4:5 programme poster layout
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs font-medium text-white/90">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Auto-prefills from Team Admin role assignments</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Floating White Studio Card */}
      <section className="mt-7 min-h-[calc(100dvh-8.5rem)] overflow-visible rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Breadcrumb & Category Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Admin</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span>Posters</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
            <span className="font-mono font-medium text-slate-800">
              /poster-templates
            </span>
            <button
              type="button"
              onClick={handleCopyPath}
              aria-label="Copy poster templates route"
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

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Official 4:5 Layout
          </span>
        </div>

        {/* Split Gallery + Configurator */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_370px]">
          {/* Left Template Gallery */}
          <div className="min-w-0 p-5 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                    Programme Poster Templates
                  </h2>
                  <BadgeCheck
                    className="h-5 w-5 fill-[#2563EB] text-white"
                    aria-label="Template Presets"
                  />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select a template to customize its palette, background artwork,
                  or pre-filled fields on the right.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 tabular-nums">
                <Layers className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                {filteredTemplates.length} shown
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredTemplates.map((tpl) => {
                const isSelected = activeTemplate?.id === tpl.id;
                return (
                  <article
                    key={tpl.id}
                    className={`flex flex-col justify-between rounded-[22px] border p-4 transition ${
                      isSelected
                        ? "border-slate-900 bg-slate-50/70 ring-2 ring-slate-900/10"
                        : "border-slate-200/80 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedId(tpl.id)}
                        className="block w-full text-left focus:outline-none"
                      >
                        <div className="mx-auto max-w-[240px]">
                          <PosterCanvasPreview
                            draft={sampleDraft}
                            template={tpl}
                            compact
                          />
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900">
                            {tpl.name}
                          </h3>
                          {tpl.isDefault && (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {tpl.description}
                        </p>
                      </button>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-semibold text-[#234B84]">
                          {TEMPLATE_TYPE_LABELS[tpl.type]}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono font-medium text-slate-600">
                          {tpl.aspectRatio}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600 tabular-nums">
                          {tpl.enabledFields.length} fields
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <div className="flex items-center gap-2">
                        {!tpl.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(tpl)}
                            className="font-semibold text-slate-600 hover:text-slate-950"
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDuplicate(tpl)}
                          className="font-medium text-slate-500 hover:text-slate-900"
                        >
                          Duplicate
                        </button>
                      </div>

                      <Link
                        href="/admin/posters"
                        className="inline-flex items-center gap-1 font-semibold text-[#234B84] hover:underline"
                      >
                        Use in Generator
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Right Border-Divided Template Configurator */}
          {activeTemplate && (
            <aside
              aria-label="Template configurator"
              className="flex flex-col justify-between border-t border-slate-200/80 bg-slate-50/45 p-5 xl:border-t-0 xl:border-l xl:border-slate-200/80"
            >
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Editing Template
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                    {activeTemplate.name}
                  </h3>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Template Name
                  </label>
                  <input
                    type="text"
                    value={activeTemplate.name}
                    onChange={(e) =>
                      updateActiveTemplate({ name: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Programme Type
                    </label>
                    <CustomSelect
                      ariaLabel="Template type"
                      size="sm"
                      value={activeTemplate.type}
                      onChange={(val) =>
                        updateActiveTemplate({
                          type: val as PosterTemplateType,
                        })
                      }
                      options={[
                        { value: "team", label: "Team" },
                        { value: "general", label: "General" },
                        { value: "speech", label: "Speech" },
                        { value: "anchoring", label: "Anchoring" },
                        { value: "special", label: "Special" },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Aspect Ratio
                    </label>
                    <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-0.5">
                      {(["4:5", "1:1"] as const).map((ratio) => {
                        const active = activeTemplate.aspectRatio === ratio;
                        return (
                          <button
                            key={ratio}
                            type="button"
                            onClick={() =>
                              updateActiveTemplate({ aspectRatio: ratio })
                            }
                            className={`rounded-lg py-1 font-mono text-xs font-semibold transition ${
                              active
                                ? "bg-white text-slate-950 shadow-2xs"
                                : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            {ratio}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Color Palette Swatches */}
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Theme Gradient
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {POSTER_GRADIENT_PRESETS.map((g) => {
                      const active = activeTemplate.gradientId === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          title={g.name}
                          aria-label={`Select ${g.name} gradient`}
                          aria-pressed={active}
                          onClick={() =>
                            updateActiveTemplate({ gradientId: g.id })
                          }
                          className={`h-8 w-8 rounded-full transition ${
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
                </div>

                {/* Layout Mode & Official Programme Sheet */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Layout Mode
                  </label>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-0.5">
                    {(
                      [
                        { id: "programme-sheet", label: "Programme Sheet" },
                        { id: "card", label: "Modern Card" },
                      ] as { id: PosterLayoutMode; label: string }[]
                    ).map((mode) => {
                      const active =
                        (activeTemplate.layoutMode ?? "card") === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            updateActiveTemplate({
                              layoutMode: mode.id,
                              aspectRatio:
                                mode.id === "programme-sheet"
                                  ? "4:5"
                                  : activeTemplate.aspectRatio,
                              backgroundImageUrl:
                                mode.id === "programme-sheet" &&
                                !activeTemplate.backgroundImageUrl
                                  ? "/posters/programme.png"
                                  : activeTemplate.backgroundImageUrl,
                            })
                          }
                          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                            active
                              ? "bg-white text-slate-950 shadow-2xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Background Image Upload */}
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-700">
                    Background Artwork (Optional)
                  </p>
                  <div className="flex items-center gap-2">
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
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-sky-400 hover:bg-sky-50/40"
                    >
                      <UploadCloud className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                      {activeTemplate.backgroundImageUrl
                        ? "Replace Image"
                        : "Upload Background"}
                    </button>
                    {activeTemplate.backgroundImageUrl !==
                      "/posters/programme.png" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateActiveTemplate({
                            layoutMode: "programme-sheet",
                            aspectRatio: "4:5",
                            backgroundImageUrl: "/posters/programme.png",
                          });
                          showToast("Applied /posters/programme.png");
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-[#234B84] hover:bg-sky-50"
                      >
                        Use Official
                      </button>
                    )}
                    {activeTemplate.backgroundImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveTemplate({
                            backgroundImageUrl: undefined,
                            layoutMode: "card",
                          })
                        }
                        aria-label="Remove background image"
                        className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Pre-filled Field Toggles */}
                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Pre-Filled Fields ({activeTemplate.enabledFields.length}/
                    {POSTER_FIELD_META.length})
                  </p>
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
                    {POSTER_FIELD_META.map((field) => {
                      const enabled = activeTemplate.enabledFields.includes(
                        field.key
                      );
                      return (
                        <div
                          key={field.key}
                          className="flex items-center justify-between gap-2 px-3.5 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-800">
                              {field.label}
                            </p>
                            <p className="truncate text-[10px] text-slate-400">
                              {field.description}
                            </p>
                          </div>
                          <RoundCheckbox
                            checked={enabled}
                            onChange={() => handleToggleField(field.key)}
                            ariaLabel={`Toggle ${field.label}`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2 border-t border-slate-200/80 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    showToast(`Saved template "${activeTemplate.name}"`)
                  }
                  className="w-full rounded-full bg-[#12161E] py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  Save Template
                </button>
                <Link
                  href="/admin/posters"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white py-2 text-xs font-semibold text-[#234B84] transition hover:bg-sky-50"
                >
                  Open in Poster Generator
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </aside>
          )}
        </div>
      </section>

      {/* New Template Modal */}
      <AdminModal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Create Poster Template"
        subtitle="Define a reusable layout preset with Samajam theme colors."
      >
        <form onSubmit={handleCreateTemplate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Template Name
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Ramzan Special Evening Poster"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Programme Type
              </label>
              <CustomSelect
                ariaLabel="New template type"
                value={newType}
                onChange={(v) => setNewType(v as PosterTemplateType)}
                options={[
                  { value: "team", label: "Team" },
                  { value: "general", label: "General" },
                  { value: "speech", label: "Speech" },
                  { value: "anchoring", label: "Anchoring" },
                  { value: "special", label: "Special" },
                ]}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Aspect Ratio
              </label>
              <CustomSelect
                ariaLabel="New template ratio"
                value={newRatio}
                onChange={(v) => setNewRatio(v as "4:5" | "1:1")}
                options={[
                  { value: "4:5", label: "4:5 Portrait (1080×1350)" },
                  { value: "1:1", label: "1:1 Square (1080×1080)" },
                ]}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Gradient Theme
            </label>
            <CustomSelect
              ariaLabel="Gradient preset"
              value={newGradientId}
              onChange={setNewGradientId}
              options={POSTER_GRADIENT_PRESETS.map((g) => ({
                value: g.id,
                label: g.name,
              }))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewOpen(false)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Create Template
            </button>
          </div>
        </form>
      </AdminModal>
    </AdminShell>
  );
}
