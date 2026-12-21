import { ArrowRight } from "lucide-react";
import { BrandMark } from "./BrandMark";

const NAV = [
  { label: "Feature", href: "#features" },
  { label: "Services", href: "#services" },
  { label: "About Us", href: "#about" },
  { label: "Blog", href: "#blog" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-black/[0.035] bg-paper/85 backdrop-blur-md">
      <div className="mx-auto grid h-[76px] max-w-[1240px] grid-cols-2 items-center px-5 md:grid-cols-3 md:px-6">
        <a
          href="#top"
          className="flex w-fit items-center gap-2 text-ink"
          aria-label="Golt home"
        >
          <BrandMark className="h-[34px] w-[34px]" />
        </a>

        <nav className="hidden items-center justify-center gap-9 md:flex" aria-label="Primary">
          {NAV.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="relative text-[12.5px] font-medium tracking-[-0.005em] text-[#6c6c66] transition-colors duration-200 hover:text-[#171716]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center justify-end">
          <a
            href="#get-started"
            className="group flex h-[40px] items-center gap-1.5 rounded-full bg-[#1b1b19] px-4 text-[11.5px] font-medium tracking-[-0.01em] text-white transition-colors duration-300 hover:bg-black sm:h-[43px] sm:px-5 sm:text-[12px]"
          >
            Get Started
            <ArrowRight className="h-[13px] w-[13px] transition-transform duration-300 group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>
    </header>
  );
}
