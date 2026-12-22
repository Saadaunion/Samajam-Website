import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  Code2,
  Database,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";

const CATEGORY_PILLS = [
  { label: "Tuesday Cycle", count: "24", active: true },
  { label: "Team Saada", count: "32", active: false },
  { label: "Team Usba", count: "34", active: false },
  { label: "Team Asas", count: "31", active: false },
  { label: "Team Almaas", count: "32", active: false },
];

const MCP_PROVIDER_ICONS = [
  { name: "Antigravity", src: "/icons/google-antigravity-icon.png" },
  { name: "Claude", src: "/icons/claude-ai-icon.svg" },
  { name: "Cursor", src: "/icons/cursor-ai-code-icon.png" },
  { name: "Gemini", src: "/icons/google-gemini-icon.svg" },
  { name: "ChatGPT", src: "/icons/chatgpt-icon.svg" },
  { name: "Kimi", src: "/icons/kimi-ai-icon.svg" },
  { name: "Codex", src: "/icons/codex-icon.svg" },
];

const MCP_CAPABILITY_ICONS = [
  { label: "Database", icon: Database },
  { label: "Students", icon: Users },
  { label: "Programmes", icon: CalendarDays },
  { label: "MCP API", icon: Code2 },
  { label: "AI Tools", icon: Sparkles },
];

export function CapabilitiesCards() {
  return (
    <section
      aria-label="Samajam spaces and Pro MCP providers"
      className="bg-white px-5 pb-20 pt-4 sm:px-8 sm:pb-24 lg:px-12"
    >
      <div className="mx-auto grid max-w-[980px] gap-6 md:grid-cols-2">
        {/* Left Card: Custom Categories / Samajam Spaces */}
        <div className="flex flex-col items-center rounded-[28px] bg-[#f5f5f7] px-7 py-9 text-center sm:px-10 sm:py-11">
          <h2 className="font-sans text-[22px] font-semibold tracking-[-0.025em] text-slate-900 sm:text-[24px]">
            Samajam Workspaces
          </h2>
          <p className="mt-3 max-w-[360px] text-[13.5px] leading-[1.6] text-slate-500">
            Organize your Tuesday cycles, student rosters, programmes, and
            poster templates into dedicated spaces for fast coordination across
            every house.
          </p>

          <div className="mt-8 flex max-w-[320px] flex-wrap items-center justify-center gap-2.5">
            {CATEGORY_PILLS.map((pill) => (
              <Link
                key={pill.label}
                href="/admin"
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium tracking-[-0.01em] transition-transform duration-200 hover:-translate-y-0.5 ${
                  pill.active
                    ? "bg-[#0071e3] text-white shadow-[0_8px_20px_-6px_rgba(0,113,227,0.55)]"
                    : "bg-[#e5e5ea] text-slate-800 hover:bg-[#dcdce2]"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={
                    pill.active ? "text-white/75" : "text-slate-500"
                  }
                >
                  {pill.count}
                </span>
              </Link>
            ))}

            <Link
              href="/admin"
              aria-label="Open Samajam workspace"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#e5e5ea] text-slate-600 transition-colors hover:bg-[#dcdce2] hover:text-slate-900"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        </div>

        {/* Right Card: Pro MCP Providers */}
        <div className="flex flex-col items-center rounded-[28px] bg-[#f5f5f7] px-7 py-9 text-center sm:px-10 sm:py-11">
          <h2 className="font-sans text-[22px] font-semibold tracking-[-0.025em] text-slate-900 sm:text-[24px]">
            Pro MCP Providers
          </h2>
          <p className="mt-3 max-w-[370px] text-[13.5px] leading-[1.6] text-slate-500">
            Connect Kuttikal Samajam directly to Antigravity, Claude, Cursor,
            Gemini, ChatGPT, Kimi, or Codex via MCP to query attendance,
            programmes, and student data.
          </p>

          {/* Row 1: App / AI Provider Icons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            {MCP_PROVIDER_ICONS.map((provider) => (
              <Link
                key={provider.name}
                href="/admin/mcp"
                title={provider.name}
                className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-white p-2 shadow-[0_6px_16px_-6px_rgba(15,23,42,0.16)] ring-1 ring-black/[0.04] transition-transform duration-200 hover:-translate-y-0.5 sm:h-12 sm:w-12"
              >
                <Image
                  src={provider.src}
                  alt={provider.name}
                  width={28}
                  height={28}
                  className="h-6 w-6 object-contain sm:h-7 sm:w-7"
                />
              </Link>
            ))}
          </div>

          {/* Row 2: Monochrome Capability Tiles */}
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5">
            {MCP_CAPABILITY_ICONS.map(({ label, icon: Icon }) => (
              <Link
                key={label}
                href="/admin/mcp"
                title={label}
                aria-label={label}
                className="flex h-11 w-11 items-center justify-center rounded-[13px] bg-[#e5e5ea] text-slate-600 transition-colors duration-200 hover:bg-[#dcdce2] hover:text-slate-900"
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
