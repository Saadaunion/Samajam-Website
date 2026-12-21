"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronRight,
  Copy,
  Database,
  ExternalLink,
  ListTodo,
  MoreHorizontal,
  Plus,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import type { McpProviderRecord } from "@/lib/mcp-providers-data";

export function McpProviderDetailClient({
  provider,
}: {
  provider: McpProviderRecord;
}) {
  const [connected, setConnected] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);
  const [copiedPromptIdx, setCopiedPromptIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(provider.configSnippet);
      setCopiedConfig(true);
      setTimeout(() => setCopiedConfig(false), 1800);
      showToast(`Copied ${provider.name} MCP config`);
    } catch {
      showToast("Clipboard unavailable");
    }
  };

  const handleCopyPrompt = async (prompt: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPromptIdx(idx);
      setTimeout(() => setCopiedPromptIdx(null), 1600);
      showToast("Prompt copied to clipboard");
    } catch {
      showToast("Clipboard unavailable");
    }
  };

  const handleToggleConnect = () => {
    const next = !connected;
    setConnected(next);
    if (next) {
      handleCopyConfig();
      showToast(`${provider.name} MCP marked connected · config copied`);
    } else {
      showToast(`${provider.name} MCP disconnected`);
    }
  };

  return (
    <AdminShell
      activeNavId="mcp"
      selectedTeamId="all"
      onSelectTeam={() => undefined}
      toastMessage={toast}
    >
      <div className="mt-5 overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-xl shadow-blue-950/10">
        {/* Top Breadcrumb Bar (matches Images 1 & 2) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link
              href="/admin/mcp"
              className="inline-flex items-center gap-1 font-medium text-slate-500 transition hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              MCP Integrations
            </Link>
            <ChevronRight
              className="h-3.5 w-3.5 text-slate-300"
              aria-hidden="true"
            />
            <span className="font-semibold text-slate-900">
              {provider.name}
            </span>
          </div>

          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
            v{provider.version}
          </span>
        </div>

        {/* Centered Detail Container */}
        <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
          {/* Provider Header */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-slate-200/90 bg-white p-3 shadow-sm">
                <img
                  src={provider.iconSrc}
                  alt={provider.name}
                  className="h-10 w-10 object-contain"
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                    {provider.name}
                  </h1>
                  <BadgeCheck
                    className="h-5 w-5 fill-[#2563EB] text-white"
                    aria-label="Verified MCP Integration"
                  />
                </div>
                <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                  By {provider.developer} · {provider.tagline}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyConfig}
                aria-label="Copy configuration"
                title="Copy MCP config"
                className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleToggleConnect}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-sm transition ${
                  connected
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-[#12161E] text-white hover:bg-slate-800"
                }`}
              >
                {connected ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Connected
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Connect
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Prompt Showcase Banner (matches Image 2) */}
          <div
            className={`mt-7 rounded-[20px] bg-gradient-to-br ${provider.accentGradient} p-5 shadow-md sm:p-7`}
          >
            <div className="space-y-3">
              {provider.prompts.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCopyPrompt(prompt, idx)}
                  className="group flex w-full items-start justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/35 px-4 py-3 text-left text-xs leading-relaxed text-white/95 backdrop-blur-md transition hover:bg-slate-950/50 sm:text-[13px]"
                >
                  <div className="flex items-start gap-2.5">
                    <img
                      src={provider.iconSrc}
                      alt=""
                      className="mt-0.5 h-4 w-4 shrink-0 rounded-sm bg-white/90 p-0.5 object-contain"
                    />
                    <span>{prompt}</span>
                  </div>
                  <span className="mt-0.5 shrink-0 rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/80 opacity-0 transition group-hover:opacity-100">
                    {copiedPromptIdx === idx ? "Copied" : "Copy"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Overview Description & Bullets (matches Image 1) */}
          <div className="mt-7 space-y-3 text-sm leading-relaxed text-slate-600">
            {provider.fullDescription.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            <ul className="space-y-1.5 pt-1 text-xs text-slate-600 sm:text-[13px]">
              {provider.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Setup Config Snippet */}
          <div className="mt-7 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Terminal className="h-3.5 w-3.5 text-[#234B84]" />
                <span>Configuration ({provider.configPath})</span>
              </div>
              <button
                type="button"
                onClick={handleCopyConfig}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
              >
                {copiedConfig ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3 text-slate-500" />
                )}
                {copiedConfig ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-3.5 font-mono text-[11.5px] leading-relaxed text-slate-800">
              <code>{provider.configSnippet}</code>
            </pre>
          </div>

          {/* Skills / Tools List (matches Image 2) */}
          <div className="mt-8">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">Skills</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
                {provider.tools.length}
              </span>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {provider.tools.map((tool) => (
                <div
                  key={tool.id}
                  className="flex items-start justify-between gap-4 py-3.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#234B84] ring-1 ring-sky-200/70">
                      {tool.id === "students" ? (
                        <Users className="h-4 w-4" />
                      ) : tool.id === "todos" ? (
                        <ListTodo className="h-4 w-4" />
                      ) : tool.id === "schema" ? (
                        <Database className="h-4 w-4" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-slate-900 sm:text-sm">
                        {tool.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {tool.description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10.5px] font-medium uppercase text-slate-600">
                    {tool.kind}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Information Table (matches Image 1) */}
          <div className="mt-8">
            <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
              Information
            </h2>

            <dl className="mt-3 space-y-3 text-xs sm:text-[13px]">
              <div className="grid grid-cols-3 gap-4">
                <dt className="text-slate-400">Developer</dt>
                <dd className="col-span-2 font-medium text-slate-900">
                  {provider.developer}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <dt className="text-slate-400">Category</dt>
                <dd className="col-span-2 font-medium text-slate-900">
                  {provider.category}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <dt className="text-slate-400">Transport</dt>
                <dd className="col-span-2 font-medium text-slate-900">
                  {provider.transport}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <dt className="text-slate-400">Config Path</dt>
                <dd className="col-span-2 font-mono text-xs text-slate-700">
                  {provider.configPath}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <dt className="text-slate-400">Version</dt>
                <dd className="col-span-2 font-mono text-slate-700">
                  {provider.version}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <dt className="text-slate-400">Website</dt>
                <dd className="col-span-2">
                  <a
                    href={provider.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#234B84] hover:underline"
                  >
                    {provider.websiteUrl.replace("https://", "")}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          {/* Security & Data Notice */}
          <div className="mt-8 flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 text-[11.5px] leading-relaxed text-slate-500">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <p>
              When connected to {provider.name}, requests are authenticated
              against your Supabase project (`toldjajioamkbtjtsunl`) and adhere
              to Row-Level Security policies. You can inspect live tables and
              foreign-key links in{" "}
              <Link
                href="/admin/connection"
                className="font-semibold text-[#234B84] hover:underline"
              >
                Developer → Connection
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
