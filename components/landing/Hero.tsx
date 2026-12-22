import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "./SiteHeader";

export function Hero() {
  return (
    <section className="relative flex h-full w-full flex-col overflow-hidden rounded-t-[10px]  bg-[#1e5cb3] sm:rounded-t-[20px] lg:rounded-t-[44px]">
      {/* Layer 1: Full-bleed sky & distant rolling hills */}
      <Image
        src="/landing/landing-bg.png"
        alt="Bright blue sky over distant rolling hills"
        fill
        priority
        sizes="100vw"
        className="object-cover object-bottom"
      />

      {/* Subtle top atmospheric wash for crisp white text contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-[#0b3a82]/45 via-[#1857b0]/15 to-transparent"
      />

      {/* Navigation bar inside hero */}
      <SiteHeader />

      {/* Centered Hero Copy */}
      <div className="relative z-20 mx-auto flex max-w-[780px] shrink-0 flex-col items-center px-5 pt-4 text-center sm:px-8 sm:pt-6 lg:pt-8">
        <div className="vortex-rise inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[11px] font-medium tracking-[0.02em] text-white/95 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
          <span>Tuesday Cycle · 24-Week Term Workspace</span>
        </div>

        <h1
          className="vortex-rise mt-4 font-sans text-[clamp(2.25rem,4.8vw,4rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-white drop-shadow-[0_2px_18px_rgba(11,45,105,0.28)]"
          style={{ animationDelay: "70ms" }}
        >
          <span className="block">Lead a Better</span>
          <span className="block">Samajam, Smarter.</span>
        </h1>

        <p
          className="vortex-rise mt-3.5 max-w-[500px] text-[13.5px] leading-[1.6] tracking-[-0.005em] text-white/90 sm:text-[15px]"
          style={{ animationDelay: "140ms" }}
        >
          Plan every Tuesday, track team attendance, and organize student
          programmes from one simple platform built for Kuttikal Samajam.
        </p>

        <div
          className="vortex-rise mt-6 flex flex-wrap items-center justify-center gap-3"
          style={{ animationDelay: "210ms" }}
        >
          <Link
            href="/login"
            className="group inline-flex h-[44px] items-center gap-2.5 rounded-full bg-[#0a101d] px-6 text-[13px] font-medium tracking-[-0.01em] text-white shadow-[0_16px_36px_-10px_rgba(10,16,29,0.6)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#141f35]"
          >
            <span>Explore Platform</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={2}
            />
          </Link>
        </div>
      </div>

      {/* Layer 2: Centered Dashboard Screenshot with rounded edges */}
      <div
        className="vortex-rise relative z-10 mx-auto mt-6 min-h-0 w-[92%] max-w-[1040px] flex-1 px-1 sm:mt-8"
        style={{ animationDelay: "280ms" }}
      >
        <div className="overflow-hidden rounded-[18px] border border-white/30 bg-[#142d56] p-1 shadow-[0_32px_80px_-16px_rgba(8,24,58,0.6)] backdrop-blur-sm sm:rounded-[24px] sm:p-1.5 lg:rounded-[28px]">
          <Image
            src="/landing/dashboard.png"
            alt="Kuttikal Samajam Admin Dashboard showing team attendance, weekly overview, and Tuesday cycle progress"
            width={3456}
            height={1996}
            priority
            sizes="(min-width: 1080px) 1040px, 92vw"
            className="block h-auto w-full rounded-[14px] sm:rounded-[19px] lg:rounded-[22px]"
          />
        </div>
      </div>

      {/* Layer 3: Foreground Green Grass Hill overlapping the bottom of the dashboard */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 select-none"
      >
        <Image
          src="/landing/landing-grass.png"
          alt=""
          width={2107}
          height={746}
          priority
          sizes="100vw"
          className="block h-auto max-h-[30vh] min-h-[110px] w-full object-cover object-bottom"
        />
      </div>

      {/* Smooth white bottom fade seamlessly blending hero into the white section below */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-24 bg-gradient-to-t from-white via-white/80 to-transparent sm:h-32"
      />
    </section>
  );
}
