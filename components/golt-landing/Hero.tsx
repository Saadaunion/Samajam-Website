import { ArrowRight, Download, Star } from "lucide-react";
import { FloatingPanels } from "./FloatingPanels";
import { PhoneMockup } from "./PhoneMockup";

function HeroBackdrop() {
  return (
    <svg
      viewBox="0 0 1280 560"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    >
      <defs>
        <linearGradient id="hero-mound" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f4f0" stopOpacity="0.92" />
          <stop offset="1" stopColor="#f7f7f4" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id="hero-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* faint rotated card outlines */}
      <g fill="none" stroke="#f1f1ed" strokeWidth="1.1">
        <rect x="280" y="140" width="300" height="380" rx="18" transform="rotate(-24 430 330)" />
        <rect x="710" y="110" width="300" height="380" rx="18" transform="rotate(23 860 300)" />
      </g>

      {/* concentric arcs */}
      <g fill="none" stroke="#ecece8" strokeWidth="1.1">
        <circle cx="640" cy="700" r="300" />
        <circle cx="640" cy="700" r="440" />
        <circle cx="640" cy="700" r="560" strokeDasharray="1 8" strokeLinecap="round" />
        <circle cx="640" cy="700" r="700" />
      </g>

      {/* soft mound behind the phone */}
      <path
        d="M238 560c10-146 120-247 250-262l150-8c134 12 250 114 262 270Z"
        fill="url(#hero-mound)"
      />

      <ellipse cx="640" cy="430" rx="330" ry="240" fill="url(#hero-glow)" />
    </svg>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-paper">
      <div className="mx-auto max-w-[1240px] px-5 pt-7 md:pt-9">
        <div
          className="landing-rise flex items-center justify-center gap-2"
          style={{ animationDelay: "60ms" }}
        >
          <span className="text-[10px] font-semibold tracking-[-0.01em] text-[#1c1c1a]">
            4.8
          </span>
          <span className="flex items-center gap-[1px]">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className="h-[10px] w-[10px] fill-[#171716] text-[#171716]"
                strokeWidth={1}
              />
            ))}
          </span>
        </div>

        <h1
          className="landing-rise mx-auto mt-5 text-center font-display text-[clamp(2.85rem,7.6vw,5.15rem)] leading-[0.93] tracking-[-0.022em] text-ink"
          style={{ animationDelay: "130ms" }}
        >
          <span className="block">Empowering your</span>
          <span className="block">financial future</span>
        </h1>

        <p
          className="landing-rise mx-auto mt-6 max-w-[440px] text-center text-[13.5px] leading-relaxed tracking-[-0.005em] text-[#71716b]"
          style={{ animationDelay: "210ms" }}
        >
          Control every device, cut energy costs, and keep your home smart.
        </p>

        <div
          className="landing-rise mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
          style={{ animationDelay: "290ms" }}
        >
          <a
            href="#get-started"
            className="group flex h-[46px] items-center gap-2 rounded-full bg-[#1b1b19] px-6 text-[12.5px] font-medium tracking-[-0.01em] text-white transition-colors duration-300 hover:bg-black"
          >
            Get Started
            <ArrowRight className="h-[14px] w-[14px] transition-transform duration-300 group-hover:translate-x-0.5" />
          </a>
          <a
            href="#download"
            className="group flex h-[46px] items-center gap-2 rounded-full border border-[#dcdcd8] bg-white/70 px-6 text-[12.5px] font-medium tracking-[-0.01em] text-[#232320] backdrop-blur-sm transition-colors duration-300 hover:border-[#c9c9c4] hover:bg-white"
          >
            Download App
            <Download className="h-[13px] w-[13px] transition-transform duration-300 group-hover:translate-y-0.5" />
          </a>
        </div>

        <div className="relative mt-12 h-[430px] sm:h-[480px] lg:mt-14 lg:h-[520px]">
          <HeroBackdrop />
          <FloatingPanels />
          <div className="absolute left-1/2 top-3 -translate-x-1/2">
            <PhoneMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
