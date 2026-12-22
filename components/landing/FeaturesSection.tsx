import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Flame,
  Image as ImageIcon,
  Leaf,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";

const TEAMS = [
  { name: "Team Saada", icon: Leaf, rate: "80%", color: "text-emerald-600 bg-emerald-50 border-emerald-200/70" },
  { name: "Team Usba", icon: Flame, rate: "80%", color: "text-sky-600 bg-sky-50 border-sky-200/70" },
  { name: "Team Asas", icon: Sun, rate: "80%", color: "text-amber-600 bg-amber-50 border-amber-200/70" },
  { name: "Team Almaas", icon: Sparkles, rate: "80%", color: "text-violet-600 bg-violet-50 border-violet-200/70" },
];

const ATTENDANCE_BARS = [54, 62, 71, 66, 78, 84, 79, 92, 86, 81, 88, 83];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="bg-slate-50 px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px]">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[620px]">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#2c5fa3]">
              01 / Platform Capabilities
            </p>
            <h2 className="mt-3 font-sans text-[clamp(1.85rem,3.4vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-slate-900">
              Everything your Samajam needs,{" "}
              <span className="font-display italic font-normal text-[#234b84]">
                unified in one place.
              </span>
            </h2>
          </div>
          <p className="max-w-[400px] text-[14px] leading-[1.65] text-slate-600">
            Built specifically for weekly Tuesday sessions — from student
            rosters and attendance forecasts to programme scheduling and instant
            poster generation.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="mt-12 grid gap-5 lg:grid-cols-12">
          {/* Card 1: Weekly Attendance & Analytics (Wide) */}
          <div className="flex flex-col justify-between rounded-[22px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_36px_-20px_rgba(15,23,42,0.12)] sm:p-8 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#234b84]/10 px-3 py-1 text-[11.5px] font-medium text-[#234b84]">
                  <BarChart3 className="h-3.5 w-3.5" />
                  Weekly Attendance Overview
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  24-WEEK TERM
                </span>
              </div>
              <h3 className="mt-5 text-[20px] font-semibold tracking-[-0.02em] text-slate-900">
                Live attendance tracking &amp; term forecasts
              </h3>
              <p className="mt-2 max-w-[480px] text-[13.5px] leading-[1.65] text-slate-600">
                Monitor every Tuesday&apos;s turnout across the academic year,
                spot participation trends early, and export clean term reports
                for coordinators.
              </p>
            </div>

            {/* Mini Chart Preview */}
            <div className="mt-7 rounded-2xl border border-slate-100 bg-slate-50/80 p-5">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-[28px] font-semibold tracking-[-0.03em] text-slate-900">
                    83.3%
                  </span>
                  <span className="ml-2 text-[12px] text-slate-500">
                    average attendance this year
                  </span>
                </div>
                <span className="rounded-full bg-slate-900 px-2.5 py-1 font-mono text-[10.5px] font-medium text-white">
                  92% Peak · 129 students
                </span>
              </div>
              <div className="mt-5 flex h-24 items-end gap-2">
                {ATTENDANCE_BARS.map((height, idx) => (
                  <div
                    key={idx}
                    className={`flex-1 rounded-t-md transition-all ${
                      idx === 7
                        ? "bg-slate-900"
                        : "bg-[#3a82c9]/25 hover:bg-[#3a82c9]/50"
                    }`}
                    style={{ height: `${height}%` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 2: 4-Team House System */}
          <div className="flex flex-col justify-between rounded-[22px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_36px_-20px_rgba(15,23,42,0.12)] sm:p-8 lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-[11.5px] font-medium text-[#2c5fa3]">
                <Users className="h-3.5 w-3.5" />
                4-Team Structure
              </span>
              <h3 className="mt-5 text-[20px] font-semibold tracking-[-0.02em] text-slate-900">
                Saada, Usba, Asas &amp; Almaas
              </h3>
              <p className="mt-2 text-[13.5px] leading-[1.65] text-slate-600">
                Dedicated team dashboards with house leaders, student rosters,
                and real-time Tuesday cycle targets.
              </p>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-3">
              {TEAMS.map(({ name, icon: Icon, rate, color }) => (
                <div
                  key={name}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition-colors hover:border-slate-200 hover:bg-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold text-slate-800">
                      {name}
                    </span>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg border ${color}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-[11px] text-emerald-600">
                    {rate} target on track
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Programme Scheduling */}
          <div className="rounded-[22px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_36px_-20px_rgba(15,23,42,0.12)] sm:p-7 lg:col-span-4">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#234b84] text-white">
              <CalendarDays className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-slate-900">
              Tuesday Programme Planner
            </h3>
            <p className="mt-2 text-[13.5px] leading-[1.65] text-slate-600">
              Schedule speeches, quizzes, and cultural items for every Tuesday
              afternoon, synced directly to the Samajam calendar.
            </p>
            <ul className="mt-5 space-y-2 text-[12.5px] text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#2c5fa3]" />
                Conflict-free slot assignment
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#2c5fa3]" />
                Task &amp; todo tracker for leaders
              </li>
            </ul>
          </div>

          {/* Card 4: Poster Studio */}
          <div className="rounded-[22px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_36px_-20px_rgba(15,23,42,0.12)] sm:p-7 lg:col-span-4">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#3a82c9] text-white">
              <ImageIcon className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-slate-900">
              Poster Templates &amp; Generator
            </h3>
            <p className="mt-2 text-[13.5px] leading-[1.65] text-slate-600">
              Pick from curated Samajam poster templates, customize event
              titles and dates, and export share-ready posters in seconds.
            </p>
            <ul className="mt-5 space-y-2 text-[12.5px] text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#2c5fa3]" />
                Pre-built event &amp; winner layouts
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#2c5fa3]" />
                Instant high-res download
              </li>
            </ul>
          </div>

          {/* Card 5: Secure Multi-Role Sign-In */}
          <div className="rounded-[22px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_36px_-20px_rgba(15,23,42,0.12)] sm:p-7 lg:col-span-4">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-slate-900">
              Role-Based Access &amp; ADNO
            </h3>
            <p className="mt-2 text-[13.5px] leading-[1.65] text-slate-600">
              Seamless sign-in for admins, team leaders, and students via
              Samajam credentials, Google Workspace, or Student ADNO.
            </p>
            <ul className="mt-5 space-y-2 text-[12.5px] text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#2c5fa3]" />
                Admin &amp; leader permission controls
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#2c5fa3]" />
                Live database &amp; MCP integration
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
