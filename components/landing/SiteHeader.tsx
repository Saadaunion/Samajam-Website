import { ArrowUpRight } from "lucide-react";
import { VortexMark } from "./VortexMark";

const NAV = [
  { label: "Home", href: "#top" },
  { label: "About", href: "#about" },
  { label: "Service", href: "#service" },
  { label: "How it works", href: "#work" },
  { label: "Pricing", href: "#pricing" },
  { label: "Article", href: "#article" },
];

export function SiteHeader() {
  return (
    <header className="relative z-40 flex h-[70px] items-center justify-between px-5 sm:px-8 lg:h-[76px] lg:px-11">
      <a href="#top" className="flex items-center gap-2" aria-label="Vortex home">
        <VortexMark className="h-[26px] w-[26px]" />
        <span className="text-[13px] font-semibold tracking-[-0.03em] text-[#121813]">
          Vortex
        </span>
      </a>

      <nav
        className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 lg:flex"
        aria-label="Primary"
      >
        {NAV.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="text-[11px] font-medium tracking-[-0.005em] text-[#5b6258] transition-colors duration-200 hover:text-[#111712]"
          >
            {item.label}
          </a>
        ))}
      </nav>

      <a
        href="#contact"
        className="group flex h-[38px] items-center gap-2 rounded-full bg-[#0c1411] pl-1 pr-4 transition-colors duration-300 hover:bg-[#17251c]"
      >
        <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-lime text-[#17210f] transition-transform duration-300 group-hover:rotate-45">
          <ArrowUpRight className="h-[13px] w-[13px]" strokeWidth={2} />
        </span>
        <span className="text-[11px] font-medium tracking-[-0.01em] text-white">
          Explore more
        </span>
      </a>
    </header>
  );
}
