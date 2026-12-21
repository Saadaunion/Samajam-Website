import Image from "next/image";
import { ArrowDown, Download, Play, Star } from "lucide-react";
import { DashboardPreview } from "./DashboardPreview";

export function Hero() {
  return (
    <section className="px-1.5">
      <div className="relative h-[600px] overflow-hidden rounded-[20px] bg-[#cfe8ee] sm:h-[620px]">
        <Image
          src="/landing/vortex-hero.jpg"
          alt="Rolling green hills beneath a pale blue sky"
          fill
          priority
          sizes="(min-width: 1500px) 1470px, 100vw"
          className="object-cover object-[58%_44%]"
        />

        {/* legibility + depth washes */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(246,249,243,0.38)_0%,rgba(246,249,243,0.16)_30%,rgba(246,249,243,0)_56%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.05)_0%,rgba(255,255,255,0)_28%,rgba(20,52,20,0.16)_100%)]" />

        <div className="relative z-20 flex h-full flex-col px-6 pt-12 sm:px-10 sm:pt-14 lg:px-16 lg:pt-[76px]">
          <div className="max-w-[560px] lg:max-w-[calc(45vw-96px)]">
            <h1
              className="vortex-rise font-display text-[clamp(2.55rem,4.5vw,4.05rem)] leading-[1.01] tracking-[-0.028em] text-[#101711]"
              style={{ animationDelay: "80ms" }}
            >
              <span className="block">Stop buying traffic. start</span>
              <span className="block italic">engineering ROI.</span>
            </h1>

            <p
              className="vortex-rise mt-5 max-w-[430px] text-[12.5px] leading-[1.7] tracking-[-0.005em] text-[#2e3d2b] sm:text-[13px]"
              style={{ animationDelay: "180ms" }}
            >
              Vortex partners with boards, family offices, and enterprise leaders
              to optimize capital structures and implement effective risk
              strategies — prioritizing data-driven analysis over vanity metrics.
            </p>

            <div
              className="vortex-rise mt-6 flex flex-wrap items-center gap-2.5"
              style={{ animationDelay: "280ms" }}
            >
              <a
                href="#contact"
                className="group flex h-[46px] items-center gap-2.5 rounded-full bg-white/90 py-1.5 pl-1.5 pr-4 shadow-[0_10px_30px_-14px_rgba(20,40,20,0.5)] backdrop-blur-md transition-colors duration-300 hover:bg-white"
              >
                <span className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#101711] text-white transition-transform duration-300 group-hover:scale-105">
                  <Play className="ml-0.5 h-[11px] w-[11px] fill-white" strokeWidth={0} />
                </span>
                <span className="text-[11px] font-medium tracking-[-0.01em] text-[#1b251a]">
                  Review our financial capabilities
                </span>
              </a>

              <a
                href="#download"
                className="flex h-[42px] items-center gap-2 rounded-full border border-white/55 bg-white/30 px-4 text-[10.5px] font-medium tracking-[-0.01em] text-[#3d4b39] backdrop-blur-md transition-colors duration-300 hover:bg-white/50"
              >
                <Download className="h-[12px] w-[12px]" />
                Download the tool guide
              </a>
            </div>

            <div
              className="vortex-rise mt-5 flex items-center gap-2"
              style={{ animationDelay: "360ms" }}
            >
              <span className="flex items-center gap-[1px]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className="h-[9px] w-[9px] fill-[#a7c53d] text-[#a7c53d]"
                    strokeWidth={0}
                  />
                ))}
              </span>
              <span className="text-[9.5px] font-medium tracking-[0.01em] text-[#41503d]">
                Rated 5/5 by 120+ clients
              </span>
            </div>
          </div>

          <div className="mt-auto flex justify-center pb-5">
            <a
              href="#trusted"
              className="hidden items-center gap-2 text-[9px] font-medium uppercase tracking-[0.18em] text-white/90 transition-colors duration-300 hover:text-white md:flex"
            >
              Scroll to explore
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/50">
                <ArrowDown className="h-[10px] w-[10px]" strokeWidth={1.6} />
              </span>
            </a>
          </div>
        </div>

        {/* glass workspace panel */}
        <div className="absolute right-[-6%] top-[9%] z-10 hidden w-[60%] lg:block">
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
}
