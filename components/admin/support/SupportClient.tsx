"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Copy,
  Database,
  GitBranch,
  Layers,
  ListTodo,
  Mail,
  MessageSquare,
  Play,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { useSchemaConnectionsQuery } from "@/lib/hooks/useSchemaConnections";
import { useSettingsQuery } from "@/lib/hooks/useSettings";
import {
  SUPPORT_ARTICLES,
  SUPPORT_DOC_GROUPS,
  type SupportDocArticle,
} from "@/lib/support-docs-data";

export function SupportClient() {
  const { data: schemaData, isLoading: isSchemaLoading } =
    useSchemaConnectionsQuery();
  const { data: settingsData } = useSettingsQuery();

  const [docSearch, setDocSearch] = useState("");
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    null
  );
  const [showContact, setShowContact] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("General Question");
  const [message, setMessage] = useState("");
  const [copiedDiag, setCopiedDiag] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const activeArticle: SupportDocArticle | null = useMemo(
    () => SUPPORT_ARTICLES.find((a) => a.id === selectedArticleId) ?? null,
    [selectedArticleId]
  );

  const filteredArticlesByGroup = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return SUPPORT_DOC_GROUPS.map((group) => ({
      group,
      items: SUPPORT_ARTICLES.filter(
        (a) =>
          a.group === group &&
          (!q ||
            a.title.toLowerCase().includes(q) ||
            a.subtitle.toLowerCase().includes(q) ||
            a.intro.toLowerCase().includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [docSearch]);

  const handleCopyDiagnostics = async () => {
    const bundle = [
      `Association: ${settingsData?.associationName ?? "Samajam"}`,
      `Admin Email: ${settingsData?.adminEmail ?? "admin@samajam.org"}`,
      `Academic Year: ${settingsData?.academicYear ?? "2026-2027"}`,
      `Postgres Tables: ${schemaData?.tables.length ?? "unknown"}`,
      `FK Relations: ${schemaData?.relations.length ?? "unknown"}`,
      `Realtime Tables: ${schemaData?.tables.filter((t) => t.realtimeEnabled).length ?? "unknown"
      }`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(bundle);
      setCopiedDiag(true);
      setTimeout(() => setCopiedDiag(false), 1800);
      showToast("Copied live system diagnostics");
    } catch {
      showToast("Clipboard unavailable");
    }
  };

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      showToast("Please enter a subject and message");
      return;
    }
    const adminEmail = settingsData?.adminEmail || "admin@samajam.org";
    const mailto = `mailto:${encodeURIComponent(
      adminEmail
    )}?subject=${encodeURIComponent(
      `[Samajam Support · ${category}] ${subject.trim()}`
    )}&body=${encodeURIComponent(message.trim())}`;
    window.open(mailto, "_blank", "noopener,noreferrer");
    showToast(`Opened support draft to ${adminEmail}`);
    setSubject("");
    setMessage("");
  };

  return (
    <AdminShell
      activeNavId="support"
      selectedTeamId="all"
      onSelectTeam={() => undefined}
      toastMessage={toast}
    >
      <div className="mt-5 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Mobile/Tablet Docs Quick Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5 lg:hidden">
          <button
            type="button"
            onClick={() => {
              setSelectedArticleId(null);
              setShowContact(false);
            }}
            className="text-xs font-bold   text-slate-900"
          >
            Samajam Docs
          </button>
          <select
            aria-label="Jump to documentation topic"
            value={showContact ? "__contact__" : selectedArticleId ?? ""}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "__contact__") {
                setShowContact(true);
              } else if (!val) {
                setSelectedArticleId(null);
                setShowContact(false);
              } else {
                setSelectedArticleId(val);
                setShowContact(false);
              }
            }}
            className="max-w-[210px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="">Support Home</option>
            {SUPPORT_ARTICLES.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
            <option value="__contact__">Contact Coordinator</option>
          </select>
        </div>

        {/* Two-Column DOKS-Style Support & Docs Layout with fixed responsive min-height */}
        <div className="grid min-h-[calc(100vh-180px)] grid-cols-1 lg:min-h-[780px] lg:grid-cols-[250px_minmax(0,1fr)]">
          {/* Left Docs Sidebar (Desktop) */}
          <aside className="hidden border-r border-slate-100 bg-slate-50/40 p-5 lg:block">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedArticleId(null);
                  setShowContact(false);
                }}
                className="text-left text-xs font-bold  text-slate-900 hover:text-[#234B84]"
              >
                Samajam Docs
              </button>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {isSchemaLoading ? "..." : `${schemaData?.tables.length ?? 0}t`}
              </span>
            </div>

            <div className="relative mt-3.5">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Search docs..."
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <nav className="mt-5 space-y-5" aria-label="Support documentation">
              {filteredArticlesByGroup.map(({ group, items }) => (
                <div key={group}>
                  <p className="px-2 text-[11px] font-semibold text-slate-900">
                    {group}
                  </p>
                  <ul className="mt-1.5 space-y-0.5">
                    {items.map((item) => {
                      const active =
                        selectedArticleId === item.id && !showContact;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedArticleId(item.id);
                              setShowContact(false);
                            }}
                            className={`w-full rounded-lg px-2 py-1.5 text-left text-xs transition ${active
                              ? "bg-white font-semibold text-[#234B84] shadow-2xs ring-1 ring-slate-200/80"
                              : "text-slate-500 hover:bg-white/70 hover:text-slate-900"
                              }`}
                          >
                            {item.title}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>

          {/* Right Main Content */}
          <div className="min-w-0 p-6 sm:p-10">
            {showContact ? (
              /* CONTACT & DIAGNOSTICS VIEW */
              <div className="mx-auto max-w-2xl">
                <button
                  type="button"
                  onClick={() => setShowContact(false)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to Support Home
                </button>

                <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  Contact Main Coordinator
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Send an issue report or access request directly to{" "}
                  <span className="font-medium text-slate-800">
                    {settingsData?.adminEmail ?? "admin@samajam.org"}
                  </span>
                  .
                </p>

                <form
                  onSubmit={handleSubmitTicket}
                  className="mt-6 space-y-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 p-5 sm:p-6"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        <option value="General Question">
                          General Question
                        </option>
                        <option value="Authentication & Access">
                          Authentication &amp; Access
                        </option>
                        <option value="Calendar & Programmes">
                          Calendar &amp; Programmes
                        </option>
                        <option value="Database & MCP">Database &amp; MCP</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Subject
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Brief summary of the issue"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Details
                    </label>
                    <textarea
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe what happened or what help you need..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyDiagnostics}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {copiedDiag ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      Copy Diagnostics
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Send className="h-3.5 w-3.5 text-sky-300" />
                      Send Support Email
                    </button>
                  </div>
                </form>
              </div>
            ) : activeArticle ? (
              /* SELECTED DOCUMENTATION ARTICLE VIEW */
              <div className="mx-auto max-w-2xl">
                <button
                  type="button"
                  onClick={() => setSelectedArticleId(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to Support Home
                </button>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#234B84]">
                    {activeArticle.group}
                  </span>
                  <span className="text-xs text-slate-400">
                    {activeArticle.readTime}
                  </span>
                </div>

                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                  {activeArticle.title}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {activeArticle.intro}
                </p>

                <div className="mt-8 space-y-6">
                  {activeArticle.sections.map((sec) => (
                    <section
                      key={sec.heading}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5"
                    >
                      <h2 className="text-base font-semibold text-slate-900">
                        {sec.heading}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                        {sec.body}
                      </p>
                      {sec.bullets && (
                        <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                          {sec.bullets.map((b, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {sec.code && (
                        <div className="mt-3 rounded-xl border border-slate-200/80 bg-white p-3">
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="text-[10.5px] font-semibold text-slate-400">
                              Example
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(sec.code!);
                                  showToast("Snippet copied");
                                } catch {
                                  showToast("Clipboard unavailable");
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                            >
                              <Copy className="h-3 w-3" />
                              Copy
                            </button>
                          </div>
                          <pre className="overflow-x-auto text-[11.5px] leading-relaxed text-slate-800">
                            <code>{sec.code}</code>
                          </pre>
                        </div>
                      )}
                      {sec.tip && (
                        <p className="mt-3 text-[11.5px] text-slate-500">
                          <span className="font-semibold text-slate-700">
                            Tip:
                          </span>{" "}
                          {sec.tip}
                        </p>
                      )}
                    </section>
                  ))}
                </div>

                {activeArticle.relatedHref && (
                  <div className="mt-7 flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white px-5 py-4">
                    <span className="text-xs font-medium text-slate-600">
                      Ready to configure this in your workspace?
                    </span>
                    <Link
                      href={activeArticle.relatedHref}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      {activeArticle.relatedLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              /* SUPPORT HOME (DOKS CLONE) */
              <div className="mx-auto max-w-4xl">
                {/* Hero Header with soft grid */}
                <div
                  className="rounded-[20px] px-4 py-8 sm:px-8 sm:py-10"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.12), transparent 70%), linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 1px, transparent 1px)",
                    backgroundSize: "100% 100%, 32px 32px, 32px 32px",
                  }}
                >
                  <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                    Documentation &amp; Support
                  </h1>
                  <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600">
                    Welcome to Samajam Support. Learn how teams, Tuesday
                    rotations, General todos, and live Postgres MCP tools work
                    together.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId("getting-started")}
                      className="rounded-full border border-sky-400 bg-white px-4 py-1.5 text-xs font-semibold text-[#234B84] transition hover:bg-sky-50"
                    >
                      Quickstart guide
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyDiagnostics}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      {copiedDiag ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      Copy Diagnostics
                    </button>
                  </div>
                </div>

                {/* Popular 3 Gradient Visual Cards (matches DOKS Popular row) */}
                <section className="mt-6">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Popular
                  </h2>
                  <div className="mt-3.5 grid grid-cols-1 gap-5 md:grid-cols-3">
                    {/* Card 1: Getting started */}
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId("getting-started")}
                      className="group text-left"
                    >
                      <div className="flex h-32 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#60A5FA] to-[#BAE6FD] shadow-sm transition group-hover:scale-[1.01] group-hover:shadow-md">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/25 text-white backdrop-blur-sm">
                          <Play
                            className="ml-0.5 h-6 w-6 fill-current"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm font-semibold text-slate-900 group-hover:text-[#234B84]">
                        Getting started
                      </p>
                      <p className="text-xs text-slate-500">
                        Start from the beginning
                      </p>
                    </button>

                    {/* Card 2: Key features */}
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId("general-todos")}
                      className="group text-left"
                    >
                      <div className="flex h-32 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7C3AED] via-[#A78BFA] to-[#DDD6FE] shadow-sm transition group-hover:scale-[1.01] group-hover:shadow-md">
                        <div className="flex items-center gap-1 text-white/95">
                          <Sparkles className="h-5 w-5 opacity-75" />
                          <Sparkles className="h-8 w-8" />
                          <Sparkles className="h-5 w-5 opacity-75" />
                        </div>
                      </div>
                      <p className="mt-2.5 text-sm font-semibold text-slate-900 group-hover:text-[#234B84]">
                        Key features
                      </p>
                      <p className="text-xs text-slate-500">
                        Per-team General todos &amp; live sync
                      </p>
                    </button>

                    {/* Card 3: Team Auth & Routes */}
                    <button
                      type="button"
                      onClick={() => setSelectedArticleId("team-auth")}
                      className="group text-left"
                    >
                      <div className="flex h-32 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D9488] via-[#34D399] to-[#A7F3D0] shadow-sm transition group-hover:scale-[1.01] group-hover:shadow-md">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/30">
                            <div className="h-5 w-5 rounded-full bg-white shadow-sm" />
                          </div>
                        </div>
                      </div>
                      <p className="mt-2.5 text-sm font-semibold text-slate-900 group-hover:text-[#234B84]">
                        Team access &amp; portals
                      </p>
                      <p className="text-xs text-slate-500">
                        Strict Google OAuth &amp; team boundaries
                      </p>
                    </button>
                  </div>
                </section>

                {/* Main sections Grid (matches DOKS Main sections) */}
                <section className="mt-9">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Main sections
                  </h2>
                  <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      {
                        id: "what-is-samajam",
                        title: "Getting started",
                        sub: "Improve your knowledge",
                        icon: BookOpen,
                      },
                      {
                        id: "organizing-teams",
                        title: "Organizing teams",
                        sub: "4 Houses & rotation order",
                        icon: Users,
                      },
                      {
                        id: "rotation-cycle",
                        title: "Calendar & cycle",
                        sub: "2 General → 1 Team schedule",
                        icon: CalendarDays,
                      },
                      {
                        id: "general-todos",
                        title: "Todos & checklists",
                        sub: "Per-team General tasks",
                        icon: ListTodo,
                      },
                      {
                        id: "mcp-database",
                        title: "MCP & Database",
                        sub: "Live schema & AI clients",
                        icon: Database,
                      },
                      {
                        id: "contact",
                        title: "Contact",
                        sub: "Get in touch with Main Admin",
                        icon: MessageSquare,
                      },
                    ].map((tile) => {
                      const Icon = tile.icon;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          onClick={() => {
                            if (tile.id === "contact") {
                              setShowContact(true);
                            } else {
                              setSelectedArticleId(tile.id);
                            }
                          }}
                          className="group flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-left transition hover:border-sky-300 hover:bg-sky-50/20"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-sky-50 group-hover:text-[#234B84]">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900">
                              {tile.title}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {tile.sub}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Bottom Quick Diagnostics Strip */}
                <section className="mt-9 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      System Healthy
                    </span>
                    <span>
                      {schemaData?.tables.length ?? 0} Postgres tables ·{" "}
                      {schemaData?.relations.length ?? 0} foreign keys
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href="/admin/connection"
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <GitBranch className="h-3.5 w-3.5 text-sky-600" />
                      Connections
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShowContact(true)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#12161E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Mail className="h-3.5 w-3.5 text-sky-300" />
                      Contact Support
                    </button>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
