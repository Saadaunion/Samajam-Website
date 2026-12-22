import {
  BarChart3,
  CalendarCheck2,
  Flame,
  Leaf,
  Palette,
  Sparkles,
  Sun,
} from "lucide-react";

const TEAMS_AND_MODULES = [
  { name: "Team Saada", icon: Leaf },
  { name: "Team Usba", icon: Flame },
  { name: "Team Asas", icon: Sun },
  { name: "Team Almaas", icon: Sparkles },
  { name: "Tuesday Cycle", icon: CalendarCheck2 },
  { name: "Poster Studio", icon: Palette },
  { name: "Live Analytics", icon: BarChart3 },
];

export function TrustedBy() {
  return (
    <section
      id="teams"
      className="border-b border-slate-100 bg-white px-5 py-9 sm:px-8 lg:px-12 lg:py-11"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5 sm:gap-x-10 lg:justify-between">
          {TEAMS_AND_MODULES.map(({ name, icon: Icon }) => (
            <div
              key={name}
              className="flex items-center gap-2 text-slate-700/80 transition-colors duration-200 hover:text-[#234b84]"
            >
              <Icon className="h-[18px] w-[18px] shrink-0 text-slate-800" strokeWidth={2} />
              <span className="text-[14px] font-semibold tracking-[-0.02em]">
                {name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
