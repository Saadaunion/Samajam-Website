import Link from "next/link";
import { Star } from "lucide-react";
import { SamajamMark } from "./SamajamMark";

const ROLES = [
  {
    title: "Team leaders",
    description:
      "You need to organize Tuesday programmes and mark attendance fast. We handle rosters and schedules while you focus on leading your house.",
  },
  {
    title: "Programme coordinators",
    description:
      "Your team is busy preparing speeches, quizzes, and stage events. We streamline cycle calendars and poster templates to free up your time.",
  },
  {
    title: "Admins & mentors",
    description:
      "You want clear term-wide visibility without chasing spreadsheets. Get a unified dashboard that tracks every student and delivers insights daily.",
  },
];

export function WhoWeServeSection() {
  return (
    <section
      aria-label="Who we serve"
      className="bg-white px-5 py-20 sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto flex max-w-[1060px] flex-col justify-between gap-12 lg:flex-row lg:items-center lg:gap-14">
        {/* Left Editorial Column */}
        <div className="flex-1">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-slate-500">
            Built for every role
          </p>

          <h2 className="mt-3 max-w-[540px] font-display text-[clamp(2.25rem,4.2vw,3.35rem)] leading-[1.03] tracking-[-0.02em] text-slate-900">
            We step in where weekly coordination slows teams down
          </h2>

          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {ROLES.map((role) => (
              <div key={role.title}>
                <h3 className="font-sans text-[14.5px] font-semibold tracking-[-0.01em] text-slate-900">
                  {role.title}
                </h3>
                <p className="mt-2.5 text-[12.5px] leading-[1.65] text-slate-500">
                  {role.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Samajam Highlight Card */}
        <div className="mx-auto w-full max-w-[260px] shrink-0 lg:mx-0">
          <div className="flex flex-col items-center rounded-[26px] border border-slate-200/70 bg-[linear-gradient(180deg,#ffffff_0%,#edf6ff_52%,#7dc9f8_100%)] px-7 py-8 text-center shadow-[0_22px_50px_-24px_rgba(35,75,132,0.35)]">
            <p className="font-sans text-[21px] font-semibold tracking-[-0.025em] text-slate-900">
              Samajam
            </p>

            <div
              className="mt-2 flex items-center gap-1"
              aria-label="5 out of 5 rating"
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className="h-3.5 w-3.5 fill-[#2c5fa3] text-[#2c5fa3]"
                  strokeWidth={0}
                />
              ))}
            </div>

            <Link
              href="/login"
              className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-[#0a101d] px-6 text-[12.5px] font-medium tracking-[-0.01em] text-white shadow-[0_10px_24px_-10px_rgba(10,16,29,0.55)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#141f35]"
            >
              Open Portal
            </Link>

            <div className="mt-6 flex items-center gap-2 text-slate-900">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white">
                <SamajamMark className="h-3 w-3" />
              </span>
              <span className="text-[11.5px] font-medium tracking-[-0.01em]">
                4 Houses · 24 Weeks
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
