const STEPS = [
  {
    step: "01",
    title: "Schedule the Tuesday Cycle",
    description:
      "Create the weekly session, assign programmes to Saada, Usba, Asas, or Almaas, and publish the agenda to every team leader.",
    badge: "Calendar & Programmes",
  },
  {
    step: "02",
    title: "Mark Live Team Attendance",
    description:
      "Record student attendance in seconds during the session. Watch term averages and cycle goal progress update automatically.",
    badge: "Attendance & Teams",
  },
  {
    step: "03",
    title: "Generate Posters & Reports",
    description:
      "Export weekly analytics, share event posters straight from Poster Studio, and keep every term milestone on track.",
    badge: "Analytics & Studio",
  },
];

export function WorkflowSection() {
  return (
    <section
      id="workflow"
      className="bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="max-w-[620px]">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#2c5fa3]">
            02 / How It Works
          </p>
          <h2 className="mt-3 font-sans text-[clamp(1.85rem,3.4vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-slate-900">
            Designed around the rhythm of{" "}
            <span className="font-display italic font-normal text-[#234b84]">
              every Tuesday.
            </span>
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="group relative flex flex-col justify-between rounded-[22px] border border-slate-200/80 bg-slate-50/60 p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3a82c9]/40 hover:bg-white hover:shadow-[0_18px_40px_-24px_rgba(35,75,132,0.25)]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[12px] font-semibold text-[#2c5fa3]">
                    STEP {item.step}
                  </span>
                  <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {item.badge}
                  </span>
                </div>
                <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.02em] text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[13.5px] leading-[1.65] text-slate-600">
                  {item.description}
                </p>
              </div>
              <div className="mt-8 h-1 w-12 rounded-full bg-[#3a82c9]/25 transition-all duration-300 group-hover:w-20 group-hover:bg-[#2c5fa3]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
