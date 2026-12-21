"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Copy,
  Link2,
  Plug,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/admin/layout/AdminShell";
import { MCP_PROVIDERS } from "@/lib/mcp-providers-data";

const MARQUEE_ROW_ONE = [
  { name: "Antigravity", src: "/icons/google-antigravity-icon.png" },
  { name: "Cursor", src: "/icons/cursor-ai-code-icon.png" },
  { name: "Kimi", src: "/icons/kimi-ai-icon.svg" },
  { name: "ChatGPT", src: "/icons/chatgpt-icon.svg" },
  { name: "Gemini", src: "/icons/google-gemini-icon.svg" },
  { name: "Claude", src: "/icons/claude-ai-icon.svg" },
  { name: "Codex", src: "/icons/codex-icon.svg" },
];

const MARQUEE_ROW_TWO = [
  { name: "Claude", src: "/icons/claude-ai-icon.svg" },
  { name: "Gemini", src: "/icons/google-gemini-icon.svg" },
  { name: "ChatGPT", src: "/icons/chatgpt-icon.svg" },
  { name: "Kimi", src: "/icons/kimi-ai-icon.svg" },
  { name: "Cursor", src: "/icons/cursor-ai-code-icon.png" },
  { name: "Antigravity", src: "/icons/google-antigravity-icon.png" },
  { name: "Codex", src: "/icons/codex-icon.svg" },
];

const MARQUEE_HALF_ONE = [
  ...MARQUEE_ROW_ONE,
  ...MARQUEE_ROW_ONE,
  ...MARQUEE_ROW_ONE,
];

const MARQUEE_HALF_TWO = [
  ...MARQUEE_ROW_TWO,
  ...MARQUEE_ROW_TWO,
  ...MARQUEE_ROW_TWO,
];

const MCP_ENDPOINT =
  "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl";

export function McpHubClient() {
  const [search, setSearch] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const filteredProviders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return MCP_PROVIDERS;
    return MCP_PROVIDERS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.developer.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [search]);

  const handleCopyEndpoint = async () => {
    try {
      await navigator.clipboard.writeText(MCP_ENDPOINT);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
      showToast("Copied Samajam MCP server URL");
    } catch {
      showToast("Clipboard unavailable");
    }
  };

  return (
    <AdminShell
      activeNavId="mcp"
      selectedTeamId="all"
      onSelectTeam={() => undefined}
      toastMessage={toast}
    >
      <style jsx global>{`
        @keyframes mcpMarqueeLeft {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        @keyframes mcpMarqueeRight {
          0% {
            transform: translateX(-50%);
          }
          100% {
            transform: translateX(0%);
          }
        }
        .mcp-marquee-left {
          animation: mcpMarqueeLeft 26s linear infinite;
        }
        .mcp-marquee-right {
          animation: mcpMarqueeRight 28s linear infinite;
        }
      `}</style>

      <div className="mt-5 overflow-hidden rounded-[24px] border border-white/80 bg-white p-5 shadow-xl shadow-blue-950/10 sm:p-7">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Plug className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-medium text-slate-500">Developer</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-900">
              MCP Integrations
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyEndpoint}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copiedUrl ? (
              <Check
                className="h-3.5 w-3.5 text-emerald-600"
                aria-hidden="true"
              />
            ) : (
              <Copy className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
            )}
            Copy MCP URL
          </button>
        </div>

        {/* Hero Box with Seamless Infinity Marquee (no background grid) */}
        <div className="mcp-marquee-wrap relative mt-5 overflow-hidden rounded-[20px] border border-sky-200/80 bg-gradient-to-br from-[#DBEAFE] via-[#E0F2FE] to-[#BAE6FD]/80 py-6">
          {/* Left & Right Soft Edge Masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#DBEAFE] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#BAE6FD]/90 to-transparent" />

          {/* Marquee Row 1 */}
          <div className="flex w-max mcp-marquee-left">
            {[...MARQUEE_HALF_ONE, ...MARQUEE_HALF_ONE].map((item, idx) => (
              <div
                key={`r1-${item.name}-${idx}`}
                title={item.name}
                className="mx-2 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/90 bg-white/95 p-2.5 shadow-sm transition hover:scale-105"
              >
                <img
                  src={item.src}
                  alt={item.name}
                  className="h-8 w-8 object-contain"
                />
              </div>
            ))}
          </div>

          {/* Marquee Row 2 */}
          <div className="mt-3.5 flex w-max mcp-marquee-right">
            {[...MARQUEE_HALF_TWO, ...MARQUEE_HALF_TWO].map((item, idx) => (
              <div
                key={`r2-${item.name}-${idx}`}
                title={item.name}
                className="mx-2 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/90 bg-white/95 p-2.5 shadow-sm transition hover:scale-105"
              >
                <img
                  src={item.src}
                  alt={item.name}
                  className="h-8 w-8 object-contain"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Heading & Search Row */}
        <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                Browse MCP integrations
              </h1>
              <BadgeCheck
                className="h-5 w-5 fill-[#2563EB] text-white"
                aria-label="Verified MCP Clients"
              />
            </div>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 sm:text-sm">
              Connect AI clients to streamline your work across Samajam
              students, teams, Tuesday programmes, and coordinator todos.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search providers..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* 2-Column Provider Cards Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredProviders.map((provider) => (
            <Link
              key={provider.id}
              href={`/admin/mcp/${provider.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:border-sky-300 hover:bg-sky-50/20 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white p-2 shadow-2xs">
                    <img
                      src={provider.iconSrc}
                      alt={provider.name}
                      className="h-7 w-7 object-contain"
                    />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-600 group-hover:bg-sky-50 group-hover:text-[#234B84]">
                    <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                    {provider.transport}
                  </span>
                </div>

                <h2 className="mt-4 text-sm font-semibold text-slate-900 group-hover:text-[#234B84]">
                  {provider.name}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {provider.shortDescription}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-400">
                <span>
                  By {provider.developer} · {provider.category}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#234B84] opacity-80 transition group-hover:translate-x-0.5 group-hover:opacity-100">
                  Configure
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* How Samajam MCP Helps Section (matches reference 2-card showcase) */}
        <section className="mt-10 border-t border-slate-100 pt-9">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
            <Sparkles className="h-3 w-3 text-[#234B84]" aria-hidden="true" />
            How Samajam MCP Helps
          </span>

          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="max-w-lg text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[28px]">
              Work flows better when everything stays connected.
            </h2>
            <p className="max-w-sm text-xs leading-relaxed text-slate-500">
              Samajam MCP removes friction from everyday coordination with
              simple, live tools your AI clients can adapt to any workflow.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Left Card: Organized Workspaces */}
            <div>
              <div className="flex h-[270px] items-center justify-center rounded-[20px] bg-gradient-to-br from-[#D7DDD3] via-[#C6CEC1] to-[#B1BAA9] p-6 sm:p-8">
                <div className="w-full max-w-[330px] rounded-2xl border border-white/80 bg-white p-4 shadow-md">
                  <div className="flex items-center justify-between pb-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <span>To-do</span>
                      <span className="h-3 w-3 rounded-full border border-dashed border-slate-400" />
                      <span className="text-[11px] text-slate-400">3</span>
                    </div>
                    <div className="flex -space-x-1.5">
                      {[
                        { label: "H", cls: "bg-emerald-500" },
                        { label: "N", cls: "bg-sky-500" },
                        { label: "S", cls: "bg-amber-500" },
                        { label: "A", cls: "bg-rose-500" },
                      ].map((b) => (
                        <span
                          key={b.label}
                          className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white ring-2 ring-white ${b.cls}`}
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 border-t border-slate-100 text-[11.5px]">
                    <div className="flex items-center justify-between py-2.5">
                      <span className="font-medium text-slate-800">
                        Finalize Poster Pack
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Completed
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <span className="font-medium text-slate-800">
                        Science Quiz Buzzer Check
                      </span>
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                        Ongoing
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2.5">
                      <span className="font-medium text-slate-800">
                        Eco Exhibition Prep
                      </span>
                      <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-[#234B84]">
                        To-do
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <Link
                href="/admin/mcp/guides/organized-workspaces"
                className="group mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-[#234B84]"
              >
                Organized Workspaces
                <ArrowRight
                  className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#234B84]"
                  aria-hidden="true"
                />
              </Link>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Bring all your team tasks, rosters, and programme details
                together. Keep everything structured, searchable, and synced.
              </p>
            </div>

            {/* Right Card: Shared Views & Collaboration */}
            <div>
              <div className="flex h-[270px] items-center justify-center rounded-[20px] bg-gradient-to-br from-[#EEF0F3] via-[#E3E6EB] to-[#D4D9E1] p-6 sm:p-8">
                <div className="relative flex w-full max-w-[300px] flex-col items-center">
                  <div
                    aria-hidden="true"
                    className="absolute top-5 bottom-8 w-px border-l border-dashed border-slate-400/70"
                  />

                  {[
                    {
                      id: "antigravity",
                      name: "Antigravity MCP",
                      icon: "/icons/google-antigravity-icon.png",
                      badge: "IDE",
                    },
                    {
                      id: "cursor",
                      name: "Cursor MCP",
                      icon: "/icons/cursor-ai-code-icon.png",
                      badge: "Editor",
                    },
                    {
                      id: "claude",
                      name: "Claude MCP",
                      icon: "/icons/claude-ai-icon.svg",
                      badge: "CLI",
                    },
                  ].map((item, idx) => (
                    <Link
                      key={item.id}
                      href={`/admin/mcp/${item.id}`}
                      className={`relative z-10 flex w-full items-center justify-between rounded-xl border border-white/90 bg-white px-3.5 py-2.5 shadow-sm transition hover:border-sky-300 ${
                        idx > 0 ? "mt-3" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 text-xs font-medium text-slate-800">
                        <img
                          src={item.icon}
                          alt={item.name}
                          className="h-4 w-4 object-contain"
                        />
                        <span>{item.name}</span>
                      </div>
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        {item.badge}
                      </span>
                    </Link>
                  ))}

                  <Link
                    href="/admin/mcp/chatgpt"
                    aria-label="Explore all MCP providers"
                    className="relative z-10 mt-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#1D6FA5] text-white shadow-sm transition hover:bg-[#165A87]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <Link
                href="/admin/mcp/guides/connected-providers"
                className="group mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-[#234B84]"
              >
                Connected AI Providers
                <ArrowRight
                  className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#234B84]"
                  aria-hidden="true"
                />
              </Link>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Connect Antigravity, Cursor, Kimi, ChatGPT, Gemini, and Claude
                to Samajam MCP with one shared schema and permission layer.
              </p>
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
