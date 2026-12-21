import { ArrowUpRight } from "lucide-react";

const FEATURES = [
  {
    number: "01",
    title: "Smart allocation",
    copy: "Portfolios rebalance themselves around your goals, automatically and quietly.",
  },
  {
    number: "02",
    title: "Real-time insight",
    copy: "Every account, every movement, one clear picture you can act on today.",
  },
  {
    number: "03",
    title: "Built for growth",
    copy: "Compounding made visible with plans that adapt as your life does.",
    accent: true,
  },
];

function GrowthPanel() {
  return (
    <div className="relative mt-8 overflow-hidden rounded-[2px] bg-[#c4b3ff] p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[9px] font-medium tracking-[0.08em] text-[#4b3c85]/70">
            MONTHLY GROWTH
          </p>
          <p className="mt-1 text-[25px] leading-none tracking-[-0.045em] text-[#241a49]">
            +18.2%
          </p>
        </div>
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/70 text-[#241a49]">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>
      <svg viewBox="0 0 200 54" className="mt-4 h-[54px] w-full" fill="none" aria-hidden>
        <path
          d="M2 45c16 0 18-9 33-9s17 6 32 6 18-17 33-17 17 8 31 8 19-16 34-16 18 5 31 5"
          stroke="#ffffff"
          strokeOpacity=".85"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="196" cy="22" r="3" fill="#fff" />
      </svg>
      <div className="absolute inset-x-4 bottom-0 h-8 bg-gradient-to-t from-[#c4b3ff] to-transparent" />
    </div>
  );
}

export function FeatureGrid() {
  return (
    <section id="features" className="bg-paper">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6">
        <div className="border-t border-[#ecece8]">
          <div className="grid lg:grid-cols-[0.95fr_repeat(3,1fr)]">
            <div className="hidden flex-col justify-between py-9 pr-10 lg:flex">
              <span className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#93938c]">
                Why Golt
              </span>
              <div className="pb-2">
                <p className="max-w-[190px] font-display text-[26px] leading-[1.08] tracking-[-0.02em] text-[#242421]">
                  Designed for the way modern money moves.
                </p>
                <div className="mt-5 flex items-center gap-2">
                  <span className="h-px w-8 bg-[#c9c9c3]" />
                  <span className="text-[9px] font-medium tracking-[0.14em] text-[#93938c]">
                    01 — 03
                  </span>
                </div>
              </div>
            </div>

            {FEATURES.map((feature) => (
              <article
                key={feature.number}
                className="flex min-h-[420px] flex-col border-t border-[#ecece8] px-5 pb-8 pt-9 first:border-t-0 sm:px-7 lg:border-l lg:border-t-0"
              >
                <p className="text-center text-[12px] font-medium tracking-[-0.01em] text-[#3a3a36]">
                  {feature.number}
                </p>

                <div className="mt-auto pt-24">
                  <h3 className="font-display text-[31px] leading-none tracking-[-0.02em] text-[#181816]">
                    {feature.title}
                  </h3>
                  <p className="mt-3.5 max-w-[250px] text-[11.5px] leading-[1.6] tracking-[-0.005em] text-[#6d6d66]">
                    {feature.copy}
                  </p>
                  {feature.accent ? <GrowthPanel /> : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
