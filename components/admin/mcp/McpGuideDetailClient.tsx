"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Play,
  Sparkles,
  Terminal,
} from "lucide-react";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import type { McpGuidePost } from "@/lib/mcp-guides-data";
import { MCP_PROVIDERS } from "@/lib/mcp-providers-data";

type DemoTaskStatus = "To-do" | "Ongoing" | "Completed";

const INITIAL_DEMO_TASKS: {
  id: string;
  title: string;
  team: string;
  dot: string;
  status: DemoTaskStatus;
}[] = [
  {
    id: "d1",
    title: "Finalize Poster Pack",
    team: "Haritha",
    dot: "bg-emerald-500",
    status: "Completed",
  },
  {
    id: "d2",
    title: "Science Quiz Buzzer Check",
    team: "Neela",
    dot: "bg-sky-500",
    status: "Ongoing",
  },
  {
    id: "d3",
    title: "Eco Exhibition Prep",
    team: "Surya",
    dot: "bg-amber-500",
    status: "To-do",
  },
];

const DEMO_QUERY_OUTPUTS: Record<
  string,
  { tool: string; summary: string; rows: string[] }
> = {
  antigravity: {
    tool: "samajam.schema.connections()",
    summary: "12 public tables · 13 foreign keys · 100% RLS enabled",
    rows: [
      "teams (4 rows) → students (13 rows)",
      "programmes (6 rows) → programme_roles (12 rows)",
      "admin_todos (8 rows) → admin_todo_subtasks (16 rows)",
    ],
  },
  cursor: {
    tool: "samajam.programmes.upcoming()",
    summary: "Next planned Tuesday slot #24 · Team Surya Cultural Stage",
    rows: [
      "Date: 2026-12-22 · Tuesday · 4:00 PM",
      "Venue: Main Samajam Hall · Poster: Ready",
      "Assigned Roles: 4 stage speakers confirmed",
    ],
  },
  kimi: {
    tool: "samajam.attendance.summary()",
    summary: "Term 2 average attendance: 89% across 4 houses",
    rows: [
      "Team Haritha: 92% · Target 85%",
      "Team Neela: 88% · Target 85%",
      "Team Surya: 87% · Target 85%",
    ],
  },
  chatgpt: {
    tool: "samajam.todos.general_status()",
    summary: "General category task fanned out to 4 independent team copies",
    rows: [
      "Team Haritha: 2/2 subtasks completed",
      "Team Neela: 1/2 subtasks in progress",
      "Team Surya & Aruna: Pending review",
    ],
  },
  gemini: {
    tool: "samajam.calendar.rotation()",
    summary: "Active Cycle: 2 General Samajam → 1 Team Rotation",
    rows: [
      "Slot #21: General Samajam (Done)",
      "Slot #22: Team Haritha Eco Forum (Done)",
      "Slot #23: Team Neela Science Quiz (Planned)",
    ],
  },
  claude: {
    tool: "samajam.students.watchlist()",
    summary: "Checked active roster · 2 students flagged below 75%",
    rows: [
      "Follow-up reminder queued for Team Aruna",
      "Parent notification template ready",
      "Zero duplicate admission numbers detected",
    ],
  },
};

export function McpGuideDetailClient({ post }: { post: McpGuidePost }) {
  const [demoTasks, setDemoTasks] = useState(INITIAL_DEMO_TASKS);
  const [selectedProviderId, setSelectedProviderId] = useState("antigravity");
  const [demoRanCount, setDemoRanCount] = useState(1);
  const [copiedStep, setCopiedStep] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const handleCopyStepCode = async (stepNumber: number, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedStep(stepNumber);
      setTimeout(() => setCopiedStep(null), 1800);
      showToast(`Copied Step ${stepNumber} snippet`);
    } catch {
      showToast("Clipboard unavailable");
    }
  };

  const cycleStatus = (id: string) => {
    const order: DemoTaskStatus[] = ["To-do", "Ongoing", "Completed"];
    setDemoTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = order[(order.indexOf(t.status) + 1) % order.length];
        return { ...t, status: next };
      })
    );
  };

  const activeProvider =
    MCP_PROVIDERS.find((p) => p.id === selectedProviderId) ?? MCP_PROVIDERS[0];
  const activeDemoOutput =
    DEMO_QUERY_OUTPUTS[selectedProviderId] ?? DEMO_QUERY_OUTPUTS.antigravity;

  return (
    <AdminShell
      activeNavId="mcp"
      selectedTeamId="all"
      onSelectTeam={() => undefined}
      toastMessage={toast}
    >
      <article className="mt-5 overflow-hidden rounded-[24px] border border-white/80 bg-white px-5 py-8 shadow-xl shadow-blue-950/10 sm:px-10 sm:py-12">
        <div className="mx-auto max-w-2xl">
          {/* Top < Go Back Pill */}
          <Link
            href="/admin/mcp"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Go Back
          </Link>

          {/* Editorial Title */}
          <h1 className="mt-6 text-2xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            {post.title}
          </h1>

          {/* Read Time & Author */}
          <div className="mt-4 space-y-2">
            <p className="text-xs text-slate-400">
              {post.readTime} · {post.publishedAt}
            </p>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#12161E] text-[10px] font-bold text-white">
                S
              </span>
              <span className="text-xs font-medium text-slate-700">
                {post.author}
              </span>
            </div>
          </div>

          {/* Hero Visual + Interactive Live Demo */}
          <div
            className={`mt-7 rounded-[20px] bg-gradient-to-br ${post.heroGradient} p-5 sm:p-8`}
          >
            {post.slug === "organized-workspaces" ? (
              <div className="mx-auto max-w-md rounded-2xl border border-white/80 bg-white p-4 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Interactive Workspace Demo
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Click any status pill to cycle progress
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                    {demoTasks.filter((t) => t.status === "Completed").length}/
                    {demoTasks.length} Done
                  </span>
                </div>

                <div className="divide-y divide-slate-100 pt-1 text-xs">
                  {demoTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${task.dot}`}
                        />
                        <span className="truncate font-medium text-slate-800">
                          {task.title}
                        </span>
                        <span className="text-[10.5px] text-slate-400">
                          · {task.team}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => cycleStatus(task.id)}
                        className={`shrink-0 rounded-md px-2.5 py-1 text-[10.5px] font-semibold transition ${
                          task.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : task.status === "Ongoing"
                              ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                              : "bg-sky-50 text-[#234B84] hover:bg-sky-100"
                        }`}
                      >
                        {task.status}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-lg rounded-2xl border border-white/80 bg-white p-4 shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {MCP_PROVIDERS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedProviderId(p.id)}
                        title={p.name}
                        className={`flex h-8 w-8 items-center justify-center rounded-xl border p-1.5 transition ${
                          selectedProviderId === p.id
                            ? "border-sky-400 bg-sky-50 ring-2 ring-sky-200"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <img
                          src={p.iconSrc}
                          alt={p.name}
                          className="h-4 w-4 object-contain"
                        />
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDemoRanCount((c) => c + 1)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#12161E] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Play className="h-3 w-3 text-sky-300" aria-hidden="true" />
                    Run Demo
                  </button>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-800">
                      {activeProvider.name} → {activeDemoOutput.tool}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      Run #{demoRanCount}
                    </span>
                  </div>
                  <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11.5px] font-medium text-slate-700">
                    {activeDemoOutput.summary}
                  </p>
                  <ul className="space-y-1 pl-1 text-[11px] text-slate-500">
                    {activeDemoOutput.rows.map((r, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <Check className="h-3 w-3 text-sky-600" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Lead Paragraph */}
          <p className="mt-8 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            {post.lead}
          </p>

          {/* Metrics Strip */}
          <div className="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-center">
            {post.highlights.map((h) => (
              <div key={h.label}>
                <p className="text-lg font-semibold text-slate-900 sm:text-xl">
                  {h.value}
                </p>
                <p className="text-[11px] text-slate-500">{h.label}</p>
              </div>
            ))}
          </div>

          {/* Detailed Article Sections */}
          <div className="mt-8 space-y-8">
            {post.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                  {sec.heading}
                </h2>
                <div className="mt-2.5 space-y-3 text-sm leading-relaxed text-slate-600">
                  {sec.paragraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
                {sec.callout && (
                  <blockquote className="mt-4 rounded-2xl border border-sky-200/80 bg-sky-50/60 px-4 py-3 text-xs font-medium text-[#234B84]">
                    {sec.callout}
                  </blockquote>
                )}
              </section>
            ))}
          </div>

          {/* Step-by-Step Setup Guide */}
          <section className="mt-10 border-t border-slate-100 pt-8">
            <div className="flex items-center gap-2">
              <Terminal
                className="h-4 w-4 text-[#234B84]"
                aria-hidden="true"
              />
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
                Step-by-step setup guide
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Follow these steps to configure and verify this workflow in your
              Samajam workspace.
            </p>

            <div className="mt-5 space-y-4">
              {post.setupSteps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#12161E] text-xs font-semibold text-white">
                      {step.stepNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {step.description}
                      </p>

                      {step.code && (
                        <div className="mt-3 rounded-xl border border-slate-200/80 bg-white p-3">
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="text-[10.5px] font-semibold text-slate-400">
                              Snippet
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyStepCode(step.stepNumber, step.code!)
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                            >
                              {copiedStep === step.stepNumber ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              {copiedStep === step.stepNumber
                                ? "Copied"
                                : "Copy"}
                            </button>
                          </div>
                          <pre className="overflow-x-auto text-[11.5px] leading-relaxed text-slate-800">
                            <code>{step.code}</code>
                          </pre>
                        </div>
                      )}

                      {step.tip && (
                        <p className="mt-2.5 text-[11.5px] text-slate-500">
                          <span className="font-semibold text-slate-700">
                            Tip:
                          </span>{" "}
                          {step.tip}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Footer Navigation */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
            <Link
              href="/admin/mcp"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All MCP Integrations
            </Link>
            <Link
              href="/admin/connection"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#12161E] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              Inspect Schema Connections
            </Link>
          </div>
        </div>
      </article>
    </AdminShell>
  );
}
