import Image from "next/image";
import Link from "next/link";

interface ProviderNode {
  name: string;
  src?: string;
  isSupabase?: boolean;
  arcOffsetClass: string;
}

const LEFT_ARC: ProviderNode[] = [
  {
    name: "Codex",
    src: "/icons/codex-icon.svg",
    arcOffsetClass: "translate-y-12 sm:translate-y-16",
  },
  {
    name: "Kimi",
    src: "/icons/kimi-ai-icon.svg",
    arcOffsetClass: "translate-y-7 sm:translate-y-10",
  },
  {
    name: "ChatGPT",
    src: "/icons/chatgpt-icon.svg",
    arcOffsetClass: "translate-y-3 sm:translate-y-5",
  },
  {
    name: "Gemini",
    src: "/icons/google-gemini-icon.svg",
    arcOffsetClass: "translate-y-0.5 sm:translate-y-1",
  },
];

const RIGHT_ARC: ProviderNode[] = [
  {
    name: "Claude",
    src: "/icons/claude-ai-icon.svg",
    arcOffsetClass: "translate-y-0.5 sm:translate-y-1",
  },
  {
    name: "Cursor",
    src: "/icons/cursor-ai-code-icon.png",
    arcOffsetClass: "translate-y-3 sm:translate-y-5",
  },
  {
    name: "Antigravity",
    src: "/icons/google-antigravity-icon.png",
    arcOffsetClass: "translate-y-7 sm:translate-y-10",
  },
  {
    name: "Supabase",
    isSupabase: true,
    arcOffsetClass: "translate-y-12 sm:translate-y-16",
  },
];

function SupabaseBolt({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M13.5 21.3c-.5.65-1.55.3-1.55-.52V13.5H5.8c-.85 0-1.32-.98-.78-1.64L11.6 3.7c.5-.65 1.55-.3 1.55.52v7.28h6.15c.85 0 1.32.98.78 1.64l-6.58 8.16Z"
        fill="#3ECF8E"
      />
    </svg>
  );
}

function ArcNode({ node }: { node: ProviderNode }) {
  return (
    <div className={node.arcOffsetClass}>
      <Link
        href="/admin/mcp"
        title={node.name}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/80 bg-white p-2.5 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.2)] transition-all duration-200 hover:-translate-y-1 hover:border-[#3a82c9]/50 hover:shadow-[0_14px_28px_-10px_rgba(35,75,132,0.28)] sm:h-12 sm:w-12"
      >
        {node.isSupabase ? (
          <SupabaseBolt className="h-5 w-5 sm:h-6 sm:w-6" />
        ) : (
          <Image
            src={node.src!}
            alt={node.name}
            width={26}
            height={26}
            className="h-5 w-5 object-contain sm:h-6 sm:w-6"
          />
        )}
      </Link>
    </div>
  );
}

export function ConnectionsSection() {
  return (
    <section
      aria-label="MCP Connections and Integrations"
      className="bg-white px-5 py-20 sm:px-8 sm:py-28 lg:px-12"
    >
      <div className="mx-auto max-w-[1060px]">
        {/* Top Centered Heading */}
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex items-center rounded-full bg-[#f1f2f4] px-3.5 py-1 text-[11px] font-medium tracking-[-0.01em] text-slate-600">
            Integrations
          </span>

          <h2 className="mt-4 max-w-[520px] font-sans text-[clamp(1.95rem,4vw,3rem)] font-medium leading-[1.08] tracking-[-0.035em] text-slate-900">
            Works with the tools your team already loves
          </h2>
        </div>

        {/* Clean Curved Arc + Center Image Pill (no background line, no marquee) */}
        <div className="mx-auto mt-12 flex max-w-[920px] items-center justify-center pb-14 sm:mt-14 sm:pb-16">
          <div className="flex w-full items-center justify-center gap-2.5 sm:gap-5 md:gap-7">
            {/* Left 4 Arc Providers */}
            <div className="flex items-center gap-2 sm:gap-4 md:gap-6">
              {LEFT_ARC.map((node) => (
                <ArcNode key={node.name} node={node} />
              ))}
            </div>

            {/* Center Image Pill showing landing-bg.png hills & sky */}
            <Link
              href="/admin/mcp"
              className="group relative flex h-[64px] w-[170px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/40 shadow-[0_20px_44px_-14px_rgba(30,92,179,0.45)] transition-transform duration-300 hover:scale-[1.03] sm:h-[74px] sm:w-[225px]"
            >
              <Image
                src="/landing/landing-bg.png"
                alt="Samajam MCP Hub"
                fill
                sizes="225px"
                className="object-cover object-bottom transition-transform duration-500 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[#0d2a5c]/20"
              />
              <span className="relative z-10 font-sans text-[15px] font-semibold tracking-[-0.02em] text-white drop-shadow-sm sm:text-[17px]">
                Samajam MCP
              </span>
            </Link>

            {/* Right 4 Arc Providers */}
            <div className="flex items-center gap-2 sm:gap-4 md:gap-6">
              {RIGHT_ARC.map((node) => (
                <ArcNode key={node.name} node={node} />
              ))}
            </div>
          </div>
        </div>

        {/* Centered Description */}
        <p className="mx-auto max-w-[460px] text-center text-[13.5px] leading-[1.6] text-slate-500">
          By connecting signals across your AI assistants and database,
          Samajam MCP unifies attendance, programmes, and team data into one
          intelligent layer across your entire workspace.
        </p>
      </div>
    </section>
  );
}
