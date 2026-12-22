function CrossedCircleIllustration() {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      className="h-[88px] w-[88px] text-slate-700 transition-colors duration-300 group-hover:text-[#234b84]"
      aria-hidden="true"
    >
      <circle
        cx="48"
        cy="48"
        r="28"
        stroke="currentColor"
        strokeWidth="1.25"
        className="origin-center transition-transform duration-500 ease-out group-hover:scale-[1.06] motion-reduce:transition-none"
      />
      <g className="origin-center transition-transform duration-500 ease-out group-hover:rotate-90 motion-reduce:transition-none">
        <line
          x1="16"
          y1="16"
          x2="80"
          y2="80"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        <line
          x1="80"
          y1="16"
          x2="16"
          y2="80"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function StackedPlanesIllustration() {
  const layers = [
    { dy: 0, hoverClass: "group-hover:-translate-y-[6px]" },
    { dy: 11, hoverClass: "group-hover:-translate-y-[2px]" },
    { dy: 22, hoverClass: "group-hover:translate-y-[2px]" },
    { dy: 33, hoverClass: "group-hover:translate-y-[6px]" },
  ];

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      className="h-[88px] w-[88px] text-slate-700 transition-colors duration-300 group-hover:text-[#234b84]"
      aria-hidden="true"
    >
      {layers.map(({ dy, hoverClass }, idx) => (
        <path
          key={dy}
          d={`M 48 ${16 + dy} L 78 ${30 + dy} L 48 ${44 + dy} L 18 ${30 + dy} Z`}
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
          fill="#f4f4f5"
          fillOpacity="0.65"
          className={`transition-transform duration-500 ease-out motion-reduce:transition-none ${hoverClass}`}
          style={{ transitionDelay: `${idx * 35}ms` }}
        />
      ))}
    </svg>
  );
}

function RadialBurstIllustration() {
  const rays = Array.from({ length: 16 });
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      className="h-[88px] w-[88px] text-slate-700 transition-colors duration-300 group-hover:text-[#234b84]"
      aria-hidden="true"
    >
      {/* Outer rays rotate clockwise */}
      <g className="origin-center transition-transform duration-700 ease-out group-hover:rotate-[22.5deg] group-hover:scale-[1.05] motion-reduce:transition-none">
        {rays.map((_, i) => {
          const angle = (i * 360) / rays.length;
          return (
            <line
              key={`outer-${i}`}
              x1="48"
              y1="12"
              x2="48"
              y2="35"
              transform={`rotate(${angle} 48 48)`}
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
          );
        })}
      </g>

      {/* Inner rays counter-rotate */}
      <g className="origin-center transition-transform duration-700 ease-out group-hover:-rotate-[22.5deg] motion-reduce:transition-none">
        {rays.map((_, i) => {
          const angle = (i * 360) / rays.length;
          return (
            <line
              key={`inner-${i}`}
              x1="48"
              y1="38"
              x2="48"
              y2="43"
              transform={`rotate(${angle} 48 48)`}
              stroke="currentColor"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </svg>
  );
}

const CARDS = [
  {
    index: "001",
    title: "Scattered Attendance",
    description:
      "Saada, Usba, Asas, and Almaas track members in separate lists—leaving coordinators with no clear view of weekly turnout.",
    Illustration: CrossedCircleIllustration,
  },
  {
    index: "002",
    title: "No Cycle Measurement",
    description:
      "Every Tuesday has speeches, quizzes, and stage items, but without live analytics you can't measure 24-week term participation.",
    Illustration: StackedPlanesIllustration,
  },
  {
    index: "003",
    title: "Manual Coordination",
    description:
      "Some team leaders stay ahead while others fall behind. Without shared schedules and poster templates, every week starts from scratch.",
    Illustration: RadialBurstIllustration,
  },
];

export function WhySamajamSection() {
  return (
    <section
      aria-label="Why Kuttikal Samajam"
      className="bg-white px-5 py-20 sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto max-w-[1060px]">
        {/* Top split header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#f1f2f4] px-3.5 py-1 text-[11px] font-medium tracking-[-0.01em] text-slate-600">
              Why Samajam
            </span>
            <h2 className="mt-4 font-sans text-[clamp(2rem,4vw,3.1rem)] font-medium leading-[1.08] tracking-[-0.035em] text-slate-900">
              <span className="block">Samajam is active,</span>
              <span className="block">but scattered.</span>
            </h2>
          </div>

          <p className="max-w-[380px] text-[13.5px] leading-[1.6] text-slate-500">
            Your teams meet every Tuesday, but without a unified system you
            still can&apos;t see attendance trends, programme readiness, or
            house progress in a measurable way.
          </p>
        </div>

        {/* 3-Column Geometric Cards */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {CARDS.map(({ index, title, description, Illustration }) => (
            <div
              key={index}
              className="group flex flex-col justify-between rounded-[18px] bg-[#f4f4f5] p-7 transition-colors duration-300 hover:bg-[#efeff2] sm:p-8"
            >
              <div>
                <span className="font-mono text-[11px] font-medium tracking-[0.04em] text-slate-400 transition-colors duration-300 group-hover:text-[#234b84]/70">
                  {index}
                </span>

                <div className="my-8 flex items-center justify-start">
                  <Illustration />
                </div>
              </div>

              <div>
                <h3 className="font-sans text-[18px] font-semibold tracking-[-0.02em] text-slate-900">
                  {title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.6] text-slate-500">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
