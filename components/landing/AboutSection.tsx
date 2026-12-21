import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export function AboutSection() {
  return (
    <section id="about" className="pt-6">
      <span id="work" className="block h-0" aria-hidden />
      <div className="mx-auto max-w-[1290px] px-6 sm:px-10 lg:px-16">
        <div className="grid gap-9 lg:grid-cols-[1.55fr_1.1fr_0.35fr] lg:gap-8">
          <p className="text-[8.5px] font-medium uppercase tracking-[0.16em] text-[#8a9184]">
            02 / About us
          </p>

          <div className="max-w-[480px]">
            <h2 className="font-display text-[clamp(1.9rem,2.8vw,2.55rem)] leading-[1.08] tracking-[-0.025em] text-[#131b12]">
              We treat marketing budgets as
              <span className="block italic">direct capital investments.</span>
            </h2>
            <p className="mt-5 max-w-[370px] text-[11.5px] leading-[1.7] tracking-[-0.005em] text-[#6e7569]">
              Most digital marketing agencies isolate vanity metrics like clicks,
              likes, and impressions to hide underperforming campaigns. At Vortex,
              we tie every dollar to pipeline, revenue, and long-term enterprise
              value.
            </p>
          </div>

          <div className="flex items-start justify-start lg:justify-end lg:pt-12">
            <a
              href="#service"
              className="group flex h-[38px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#0c1411] pl-1 pr-4 transition-colors duration-300 hover:bg-[#18261c]"
            >
              <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-lime text-[#19240f] transition-transform duration-300 group-hover:rotate-45">
                <ArrowUpRight className="h-[13px] w-[13px]" strokeWidth={2} />
              </span>
              <span className="text-[10.5px] font-medium tracking-[-0.01em] text-white">
                Learn more about us
              </span>
            </a>
          </div>
        </div>

        <div id="pricing" className="mt-24 flex flex-wrap items-end justify-between gap-8 pb-12">
          <p className="font-display text-[clamp(2.5rem,4.2vw,3.6rem)] leading-none tracking-[-0.03em] text-[#141c12]">
            $420M+
          </p>
          <div className="flex max-w-[300px] items-center gap-3">
            <span className="h-px w-10 bg-[#cdd3c6]" />
            <p className="text-[9.5px] leading-[1.6] tracking-[-0.005em] text-[#838b7d]">
              Capital influenced across 40+ markets since 2019 — measured in
              outcomes, not impressions.
            </p>
          </div>
        </div>
      </div>

      {/* landscape band leading into the closing panel */}
      <div className="relative h-[280px] overflow-hidden sm:h-[340px]">
        <Image
          src="/landing/vortex-hills.jpg"
          alt="Panoramic green hills with tall grass in the foreground"
          fill
          sizes="(min-width: 1500px) 1470px, 100vw"
          className="object-cover object-[center_38%]"
        />
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#fbfcf9] via-[#fbfcf9]/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#122c17]/70 to-transparent" />
      </div>
    </section>
  );
}
