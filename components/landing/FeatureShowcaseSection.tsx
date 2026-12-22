import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Check,
  ChevronRight,
  Image as ImageIcon,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

const CHECK_BULLETS_1 = [
  "Centralize all 129+ student rosters",
  "Track ADNO & house assignments",
  "Monitor per-team attendance rates",
];

const CHECK_BULLETS_2 = [
  "Mark weekly attendance in seconds",
  "Spot participation drops early",
  "Forecast 24-week term goals",
];

const CHECK_BULLETS_3 = [
  "Schedule speeches, quizzes & stage items",
  "Generate event posters from templates",
  "Track leader todos & cycle progress",
];

const CHART_BARS = [
  { label: "Wk 1", height: 48, active: false },
  { label: "Wk 2", height: 64, active: false },
  { label: "Wk 3", height: 38, active: false },
  { label: "Wk 4", height: 74, active: true },
  { label: "Wk 5", height: 58, active: false },
  { label: "Wk 6", height: 42, active: false },
  { label: "Wk 7", height: 66, active: false },
];

function FeatureBullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-6 space-y-2.5">
      {items.map((item) => (
        <li
          key={item}
          className="flex items-center gap-2.5 text-[13px] font-medium text-slate-700"
        >
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2563eb]/10 text-[#2563eb]">
            <Check className="h-3 w-3" strokeWidth={2.5} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function FeatureShowcaseSection() {
  return (
    <section
      aria-label="Samajam core features"
      className="bg-[#f8f9fb] px-5 py-20 sm:px-8 sm:py-24 lg:px-12"
    >
      <div className="mx-auto max-w-[1060px] space-y-6">
        {/* Card 1: Smart Student & House Management */}
        <div className="grid items-center gap-6 rounded-[28px] border border-slate-200/80 bg-white p-3 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.12)] sm:p-4 lg:grid-cols-12">
          <div className="p-5 sm:p-8 lg:col-span-5">
            <h2 className="font-sans text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] text-slate-900 sm:text-[28px]">
              Smart Student &amp; House Management
            </h2>
            <p className="mt-3 text-[13.5px] leading-[1.6] text-slate-500">
              Keep every student organized across Saada, Usba, Asas, and Almaas
              with ADNO profiles, attendance history, and instant house
              filtering in one place.
            </p>
            <FeatureBullets items={CHECK_BULLETS_1} />
            <Link
              href="/admin/students"
              className="mt-7 inline-flex h-10 items-center justify-center rounded-full bg-[linear-gradient(180deg,#4f8df9_0%,#2563eb_100%)] px-6 text-[12.5px] font-medium text-white shadow-[0_10px_24px_-8px_rgba(37,99,235,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105"
            >
              Explore Students
            </Link>
          </div>

          <div className="overflow-hidden rounded-[22px] bg-[#f4f5f7] p-5 sm:p-7 lg:col-span-7">
            {/* Top 3 Mini KPI Cards */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Users className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span className="truncate">Total Students</span>
                </div>
                <p className="mt-2 font-sans text-[18px] font-semibold tracking-tight text-slate-900 sm:text-[21px]">
                  129{" "}
                  <span className="text-[10.5px] font-medium text-emerald-600">
                    +8%
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <BarChart3 className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span className="truncate">Avg Rate</span>
                </div>
                <p className="mt-2 font-sans text-[18px] font-semibold tracking-tight text-slate-900 sm:text-[21px]">
                  83.3%{" "}
                  <span className="text-[10.5px] font-medium text-emerald-600">
                    +4%
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span className="truncate">Houses</span>
                </div>
                <p className="mt-2 font-sans text-[18px] font-semibold tracking-tight text-slate-900 sm:text-[21px]">
                  4{" "}
                  <span className="text-[10.5px] font-medium text-emerald-600">
                    Active
                  </span>
                </p>
              </div>
            </div>

            {/* Roster List Card */}
            <div className="relative mt-3.5 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="flex items-center gap-2 text-[12px] font-semibold text-slate-800">
                  <Users className="h-3.5 w-3.5 text-[#2563eb]" />
                  House Roster
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  TERM 2
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-[12px] font-semibold text-emerald-700">
                      S
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-slate-900">
                          Team Saada
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                          On Track
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        32 students · ADNO verified
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-semibold text-slate-900">
                      84.2%
                    </p>
                    <p className="text-[10px] text-slate-400">Tue Wk 4</p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-[12px] font-semibold text-sky-700">
                      U
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-slate-900">
                          Team Usba
                        </span>
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700">
                          Active
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        34 students · ADNO verified
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-semibold text-slate-900">
                      82.6%
                    </p>
                    <p className="text-[10px] text-slate-400">Tue Wk 4</p>
                  </div>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8 rounded-b-2xl bg-gradient-to-t from-white to-transparent"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Tuesday Cycle & Attendance (Reversed on Desktop) */}
        <div className="grid items-center gap-6 rounded-[28px] border border-slate-200/80 bg-white p-3 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.12)] sm:p-4 lg:grid-cols-12">
          <div className="order-2 overflow-hidden rounded-[22px] bg-[#f4f5f7] p-5 sm:p-7 lg:order-1 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-900">
                  <BarChart3 className="h-4 w-4 text-[#2563eb]" />
                  Attendance Overview
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  <CalendarDays className="h-3 w-3" />
                  July 2026
                </span>
              </div>

              {/* Filter Tabs */}
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {["All Teams", "Saada", "Usba", "Asas", "Almaas"].map(
                  (tab, idx) => (
                    <span
                      key={tab}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                        idx === 0
                          ? "bg-[#2563eb]/10 text-[#2563eb]"
                          : "text-slate-500"
                      }`}
                    >
                      {tab}
                    </span>
                  ),
                )}
              </div>

              {/* Bar Chart with Floating Tooltip */}
              <div className="relative mt-6 flex h-36 items-end gap-2.5 border-b border-slate-100 pb-2 sm:gap-3.5">
                {CHART_BARS.map((bar) => (
                  <div
                    key={bar.label}
                    className="relative flex h-full flex-1 flex-col items-center justify-end"
                  >
                    {bar.active && (
                      <div className="absolute -top-3 left-6 z-10 whitespace-nowrap rounded-xl bg-slate-950 px-3 py-2 text-left text-white shadow-xl">
                        <p className="font-mono text-[9px] text-sky-300">
                          Tue, Jul Wk 4
                        </p>
                        <p className="text-[14px] font-semibold leading-tight">
                          92% Present
                        </p>
                        <p className="text-[9.5px] text-slate-400">
                          129 students
                        </p>
                      </div>
                    )}
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        bar.active
                          ? "bg-[linear-gradient(180deg,#3b82f6_0%,#93c5fd_100%)]"
                          : "bg-slate-200/75"
                      }`}
                      style={{ height: `${bar.height}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between px-1 font-mono text-[9.5px] text-slate-400">
                {CHART_BARS.map((b) => (
                  <span key={b.label}>{b.label}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="order-1 p-5 sm:p-8 lg:order-2 lg:col-span-5">
            <h2 className="font-sans text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] text-slate-900 sm:text-[28px]">
              Tuesday Cycle &amp; Attendance
            </h2>
            <p className="mt-3 text-[13.5px] leading-[1.6] text-slate-500">
              Get a clear view of every Tuesday session, mark student presence
              in seconds, and know exactly where your 24-week term goals stand.
            </p>
            <FeatureBullets items={CHECK_BULLETS_2} />
            <Link
              href="/admin/attendance"
              className="mt-7 inline-flex h-10 items-center justify-center rounded-full bg-[linear-gradient(180deg,#4f8df9_0%,#2563eb_100%)] px-6 text-[12.5px] font-medium text-white shadow-[0_10px_24px_-8px_rgba(37,99,235,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105"
            >
              View Attendance
            </Link>
          </div>
        </div>

        {/* Card 3: Programme & Poster Studio */}
        <div className="grid items-center gap-6 rounded-[28px] border border-slate-200/80 bg-white p-3 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.12)] sm:p-4 lg:grid-cols-12">
          <div className="p-5 sm:p-8 lg:col-span-5">
            <h2 className="font-sans text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] text-slate-900 sm:text-[28px]">
              Programme &amp; Poster Studio
            </h2>
            <p className="mt-3 text-[13.5px] leading-[1.6] text-slate-500">
              Turn your Tuesday schedule into share-ready event posters and
              actionable leader tasks—helping every house prepare on time.
            </p>
            <FeatureBullets items={CHECK_BULLETS_3} />
            <Link
              href="/admin/posters"
              className="mt-7 inline-flex h-10 items-center justify-center rounded-full bg-[linear-gradient(180deg,#4f8df9_0%,#2563eb_100%)] px-6 text-[12.5px] font-medium text-white shadow-[0_10px_24px_-8px_rgba(37,99,235,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105"
            >
              Open Poster Studio
            </Link>
          </div>

          <div className="overflow-hidden rounded-[22px] bg-[#f4f5f7] p-5 sm:p-7 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-900">
                  <Sparkles className="h-4 w-4 text-[#2563eb]" />
                  Samajam Studio
                </span>
                <span className="rounded-full bg-[#2563eb]/10 px-2.5 py-0.5 text-[10.5px] font-medium text-[#2563eb]">
                  Syncing
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[11.5px] text-slate-500">
                  <span>Preparing Tuesday Cycle #14...</span>
                  <span className="font-mono font-medium text-slate-700">
                    92%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[92%] rounded-full bg-[#2563eb]" />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                  <CalendarDays className="h-4 w-4 shrink-0 text-[#2563eb]" />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-slate-900">
                      12 items
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      scheduled
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                  <ImageIcon className="h-4 w-4 shrink-0 text-violet-600" />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-slate-900">
                      4 posters
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      generated
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                  <TrendingUp className="h-4 w-4 shrink-0 text-emerald-600" />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-slate-900">
                      85% goal
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      on track
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-5 text-[11.5px] font-semibold text-slate-800">
                Actions ready for Tuesday
              </p>

              <div className="mt-2.5 space-y-2">
                <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <AlertTriangle className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-[12px] font-semibold text-amber-700">
                        Poster approval pending
                      </p>
                      <p className="text-[10.5px] text-slate-400">
                        General Samajam · Tue Jul Wk 4
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-300" />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                      <TrendingUp className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-[12px] font-semibold text-emerald-700">
                        Participation up 14%
                      </p>
                      <p className="text-[10.5px] text-slate-400">
                        All 4 houses · Term target 85%
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-300" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
