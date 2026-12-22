import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SamajamMark } from "./SamajamMark";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Dashboard", href: "/admin" },
  { label: "Sign In", href: "/login" },
];

export function SiteHeader() {
  return (
    <header className="relative z-30 flex h-[72px] shrink-0 items-center justify-between px-5 sm:px-8 lg:px-12">
      <Link
        href="/"
        className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
        aria-label="Kuttikal Samajam home"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
          <SamajamMark className="h-5 w-5 text-white" />
        </span>
        <span className="text-[14px] font-semibold tracking-[-0.02em] text-white">
          Kuttikal Samajam
        </span>
      </Link>

      <nav
        className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex"
        aria-label="Primary"
      >
        {NAV_LINKS.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="text-[13px] font-medium tracking-[-0.01em] text-white/85 transition-colors duration-200 hover:text-white"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <Link
        href="/login"
        className="group inline-flex h-[38px] items-center gap-2 rounded-full border border-white/45 bg-white/10 px-4 text-[12.5px] font-medium tracking-[-0.01em] text-white backdrop-blur-md transition-all duration-200 hover:border-white/75 hover:bg-white/20"
      >
        <span>Get Started</span>
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
          strokeWidth={2}
        />
      </Link>
    </header>
  );
}
