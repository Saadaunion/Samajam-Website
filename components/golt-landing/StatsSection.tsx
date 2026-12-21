import { Avatar } from "./Avatar";

export function StatsSection() {
  return (
    <section className="bg-paper" id="about">
      <div className="mx-auto max-w-[1240px] px-5 pb-24 pt-20 sm:px-6 lg:pb-32 lg:pt-28">
        <div className="grid items-center gap-14 lg:grid-cols-[1.12fr_1fr] lg:gap-10">
          <h2 className="max-w-[470px] font-display text-[clamp(2.15rem,4vw,3.45rem)] leading-[1.06] tracking-[-0.022em] text-[#171716]">
            Every feature supports
            <br />
            your financial growth
            <br />
            and goals.
          </h2>

          <div className="flex items-start justify-start gap-6 sm:gap-8 lg:justify-end">
            <p className="font-display text-[clamp(4.6rem,8.4vw,7.6rem)] leading-[0.76] tracking-[-0.04em] text-[#171716]">
              92%
            </p>
            <div className="max-w-[158px] pt-1">
              <div className="flex -space-x-2">
                <Avatar variant={3} className="h-[33px] w-[33px] ring-2 ring-paper" />
                <Avatar variant={5} className="h-[33px] w-[33px] ring-2 ring-paper" />
                <Avatar variant={2} className="h-[33px] w-[33px] ring-2 ring-paper" />
                <Avatar variant={4} className="h-[33px] w-[33px] ring-2 ring-paper" />
              </div>
              <p className="mt-3 text-[11px] leading-[1.55] tracking-[-0.005em] text-[#45453f]">
                of our users report higher returns within their first 6 months.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
