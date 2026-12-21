import { ArrowUpRight } from "lucide-react";
import { VortexMark } from "./VortexMark";

const FOOTER_LINKS = ["About", "Service", "Work", "Pricing", "Article"];

export function ClosingSection() {
  return (
    <section id="contact" className="relative overflow-hidden bg-[#122c17]">
      <div className="pointer-events-none absolute left-1/2 top-[-180px] h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-[#2b5528]/35 blur-[110px]" />
      <div className="pointer-events-none absolute bottom-[-120px] right-[-80px] h-[320px] w-[420px] rounded-full bg-[#5c7d2c]/20 blur-[100px]" />

      <div className="relative mx-auto max-w-[1290px] px-6 py-20 sm:px-10 lg:px-16 lg:py-24">
        <span id="article" className="block h-0" aria-hidden />
        <div className="flex flex-col items-center text-center">
          <p className="text-[8.5px] font-medium uppercase tracking-[0.18em] text-white/45">
            03 / Start a project
          </p>

          <h2 className="mt-6 max-w-[760px] font-display text-[clamp(2.5rem,5.2vw,4.6rem)] leading-[1.01] tracking-[-0.03em] text-[#f4f8ee]">
            Let&apos;s engineer growth{" "}
            <span className="italic text-lime">worth compounding.</span>
          </h2>

          <p className="mt-6 max-w-[420px] text-[11px] leading-[1.7] tracking-[-0.005em] text-white/55">
            Bring us the ambition. We will bring the capital strategy, the
            measurement layer, and the team that treats every dollar like an
            investment.
          </p>

          <a
            href="mailto:hello@vortex.studio"
            className="group mt-8 flex h-[44px] items-center gap-2 rounded-full bg-lime px-5 text-[10.5px] font-medium tracking-[-0.01em] text-[#18250f] transition-transform duration-300 hover:-translate-y-0.5"
          >
            Book a strategy call
            <ArrowUpRight className="h-[13px] w-[13px] transition-transform duration-300 group-hover:rotate-45" />
          </a>
        </div>

        <footer className="mt-16 flex flex-col items-center justify-between gap-6 border-t border-white/10 pt-7 sm:flex-row">
          <a href="#top" className="flex items-center gap-2" aria-label="Vortex home">
            <VortexMark className="h-[22px] w-[22px]" />
            <span className="text-[12px] font-semibold tracking-[-0.03em] text-white">
              Vortex
            </span>
          </a>

          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2" aria-label="Footer">
            {FOOTER_LINKS.map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                className="text-[9.5px] font-medium tracking-[-0.005em] text-white/50 transition-colors duration-200 hover:text-white"
              >
                {label}
              </a>
            ))}
          </nav>

          <p className="text-[9px] tracking-[-0.005em] text-white/35">
            © 2026 Vortex Studio. All rights reserved.
          </p>
        </footer>
      </div>
    </section>
  );
}
