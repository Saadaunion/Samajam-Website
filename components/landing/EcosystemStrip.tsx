import Image from "next/image";
import Link from "next/link";
import { SamajamMark } from "./SamajamMark";

interface EcosystemItem {
  name: string;
  href: string;
  iconSrc?: string;
  customIcon?: "supabase" | "nextjs" | "samajam";
  subLabel?: string;
}

const ECOSYSTEM_ITEMS: EcosystemItem[] = [
  {
    name: "supabase",
    href: "/admin/database",
    customIcon: "supabase",
  },
  {
    name: "Next.js",
    href: "/admin",
    customIcon: "nextjs",
  },
  {
    name: "Antigravity",
    href: "/admin/mcp",
    iconSrc: "/icons/google-antigravity-icon.png",
  },
  {
    name: "Claude",
    href: "/admin/mcp",
    iconSrc: "/icons/claude-ai-icon.svg",
  },
  {
    name: "Cursor",
    href: "/admin/mcp",
    iconSrc: "/icons/cursor-ai-code-icon.png",
  },
  {
    name: "Samajam MCP",
    href: "/admin/mcp",
    customIcon: "samajam",
    subLabel: "LIVE SERVER",
  },
  {
    name: "Gemini",
    href: "/admin/mcp",
    iconSrc: "/icons/google-gemini-icon.svg",
  },
  {
    name: "ChatGPT",
    href: "/admin/mcp",
    iconSrc: "/icons/chatgpt-icon.svg",
  },
  {
    name: "Kimi",
    href: "/admin/mcp",
    iconSrc: "/icons/kimi-ai-icon.svg",
  },
  {
    name: "Codex",
    href: "/admin/mcp",
    iconSrc: "/icons/codex-icon.svg",
  },
];

function ItemIcon({ item }: { item: EcosystemItem }) {
  if (item.iconSrc) {
    return (
      <Image
        src={item.iconSrc}
        alt=""
        width={22}
        height={22}
        className="h-[20px] w-[20px] shrink-0 object-contain"
      />
    );
  }

  if (item.customIcon === "supabase") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-[20px] w-[20px] shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M13.5 21.3c-.5.65-1.55.3-1.55-.52V13.5H5.8c-.85 0-1.32-.98-.78-1.64L11.6 3.7c.5-.65 1.55-.3 1.55.52v7.28h6.15c.85 0 1.32.98.78 1.64l-6.58 8.16Z"
          fill="#3ECF8E"
        />
      </svg>
    );
  }

  if (item.customIcon === "nextjs") {
    return (
      <span className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
        N
      </span>
    );
  }

  return (
    <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md bg-[#234b84] text-white">
      <SamajamMark className="h-3.5 w-3.5" />
    </span>
  );
}

export function EcosystemStrip() {
  return (
    <section
      aria-label="Powered by and MCP ecosystem"
      className="bg-white px-4 py-12 sm:px-8 sm:py-14 lg:px-12"
    >
      <div className="mx-auto max-w-[1060px] border-y border-slate-100 py-10 sm:border-x sm:px-10">
        <div className="grid grid-cols-2 items-center justify-items-center gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {ECOSYSTEM_ITEMS.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="group flex flex-col items-center justify-center transition-opacity duration-200 hover:opacity-75"
            >
              <span className="flex items-center gap-2">
                <ItemIcon item={item} />
                <span className="font-sans text-[15px] font-semibold tracking-[-0.02em] text-slate-900">
                  {item.name}
                </span>
              </span>
              {item.subLabel ? (
                <span className="mt-1 font-mono text-[8.5px] font-medium uppercase tracking-[0.14em] text-slate-400">
                  {item.subLabel}
                </span>
              ) : null}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
