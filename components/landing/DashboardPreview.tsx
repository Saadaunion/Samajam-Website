import {
  Calendar,
  Clock,
  FileText,
  Folder,
  HelpCircle,
  Home,
  Percent,
  PieChart,
  Settings,
} from "lucide-react";
import { VortexMark } from "./VortexMark";

const MAIN_NAV = [
  { icon: Home, label: "Overview", active: true },
  { icon: Calendar, label: "Calendar" },
  { icon: FileText, label: "Estimates" },
  { icon: Folder, label: "Documents" },
  { icon: PieChart, label: "Dashboard" },
  { icon: Percent, label: "Deductions" },
];

const OTHER_NAV = [
  { icon: Settings, label: "Preferences" },
  { icon: HelpCircle, label: "Help" },
];

type Tone = "progress" | "done" | "idle";

const ROWS: Array<{
  initials: string;
  gradient: string;
  name: string;
  status: string;
  tone: Tone;
  submitted: string;
  deadline: string;
}> = [
  {
    initials: "M2",
    gradient: "from-[#dfe7cf] to-[#aebd90]",
    name: "M-2 Studio",
    status: "In Progress",
    tone: "progress",
    submitted: "Now",
    deadline: "Oct 10",
  },
  {
    initials: "MV",
    gradient: "from-[#e8e2d5] to-[#c2b394]",
    name: "MV-03",
    status: "Not Started",
    tone: "idle",
    submitted: "Yesterday",
    deadline: "June 15",
  },
  {
    initials: "SK",
    gradient: "from-[#dce7d5] to-[#9db88d]",
    name: "Sakura-2",
    status: "Complete",
    tone: "done",
    submitted: "4 days",
    deadline: "Oct 18",
  },
  {
    initials: "KN",
    gradient: "from-[#e3e6db] to-[#a9b59b]",
    name: "Konnect",
    status: "In Progress",
    tone: "progress",
    submitted: "2 days",
    deadline: "Jan 22",
  },
  {
    initials: "T4",
    gradient: "from-[#ece5d6] to-[#c7b795]",
    name: "Team #482",
    status: "Complete",
    tone: "done",
    submitted: "Now",
    deadline: "Dec 20",
  },
  {
    initials: "BN",
    gradient: "from-[#e5e8dc] to-[#b5c0a4]",
    name: "BNP",
    status: "On hold",
    tone: "idle",
    submitted: "Now",
    deadline: "Apr 8",
  },
  {
    initials: "VA",
    gradient: "from-[#e9e3d8] to-[#c9bca2]",
    name: "VAC",
    status: "Complete",
    tone: "done",
    submitted: "6 days",
    deadline: "Oct 11",
  },
  {
    initials: "SM",
    gradient: "from-[#dee7d6] to-[#a8bb92]",
    name: "Sanoma",
    status: "In Progress",
    tone: "progress",
    submitted: "3 days",
    deadline: "Apr 8",
  },
];

function toneDot(tone: Tone) {
  if (tone === "done") return "bg-[#6d9e58]";
  if (tone === "progress") return "bg-[#c6d94b]";
  return "bg-[#c4c9bf]";
}

function toneText(tone: Tone) {
  if (tone === "done") return "text-[#588447]";
  if (tone === "progress") return "text-[#6c7d3f]";
  return "text-[#92978c]";
}

/**
 * The glass "Tax Filing" workspace floating over the hero landscape.
 */
export function DashboardPreview() {
  return (
    <div className="relative w-full">
      <div className="vortex-panel rotate-[-2deg] overflow-hidden rounded-[18px] border border-white/70 bg-white/45 shadow-[0_50px_110px_-38px_rgba(22,50,25,0.6)] backdrop-blur-2xl">
        <div className="flex min-h-[560px]">
          {/* sidebar */}
          <aside className="hidden w-[172px] shrink-0 border-r border-white/55 bg-white/25 px-4 py-5 sm:block">
            <div className="flex items-center gap-1.5">
              <VortexMark className="h-[20px] w-[20px]" />
              <div className="leading-tight">
                <p className="text-[8.5px] font-semibold tracking-[-0.02em] text-[#1a241a]">
                  Vortex
                </p>
                <p className="text-[6px] uppercase tracking-[0.12em] text-[#6e7a67]">
                  Workspace
                </p>
              </div>
            </div>

            <p className="mt-7 text-[6.5px] font-semibold uppercase tracking-[0.16em] text-[#8b9484]">
              Main
            </p>
            <nav className="mt-2 space-y-[3px]">
              {MAIN_NAV.map(({ icon: Icon, label, active }) => (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-[6px] px-2 py-[5px] ${
                    active ? "bg-white/70 shadow-[0_1px_2px_rgba(20,40,20,0.05)]" : ""
                  }`}
                >
                  <Icon
                    className={`h-[9px] w-[9px] ${
                      active ? "text-[#2f3d2d]" : "text-[#8a9482]"
                    }`}
                    strokeWidth={1.6}
                  />
                  <span
                    className={`text-[8px] tracking-[-0.01em] ${
                      active ? "font-medium text-[#253023]" : "text-[#6f7969]"
                    }`}
                  >
                    {label}
                  </span>
                  {active ? (
                    <span className="ml-auto h-[3px] w-[3px] rounded-full bg-[#b9d13e]" />
                  ) : null}
                </div>
              ))}
            </nav>

            <p className="mt-6 text-[6.5px] font-semibold uppercase tracking-[0.16em] text-[#8b9484]">
              Other
            </p>
            <nav className="mt-2 space-y-[3px]">
              {OTHER_NAV.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2 px-2 py-[5px]">
                  <Icon className="h-[9px] w-[9px] text-[#8a9482]" strokeWidth={1.6} />
                  <span className="text-[8px] tracking-[-0.01em] text-[#6f7969]">
                    {label}
                  </span>
                </div>
              ))}
            </nav>
          </aside>

          {/* main panel */}
          <div className="min-w-0 flex-1 bg-white/75 px-4 py-4 sm:px-5 sm:py-5">
            <div className="flex items-start gap-2.5">
              <span className="mt-px flex h-6 w-6 items-center justify-center rounded-full border border-[#dfe4d8] bg-white/80">
                <Clock className="h-[10px] w-[10px] text-[#59664f]" strokeWidth={1.7} />
              </span>
              <div>
                <h3 className="text-[10px] font-semibold leading-none tracking-[-0.015em] text-[#1b241a]">
                  Tax Filing
                </h3>
                <p className="mt-1 text-[7.5px] tracking-[-0.005em] text-[#8a9383]">
                  Manage your tax filings and submission statuses.
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex h-[29px] items-center rounded-[5px] bg-[#e9f97c] px-2.5 text-[7.5px] font-semibold tracking-[-0.005em] text-[#3b4a26]">
                <span className="flex flex-1 items-center gap-2">
                  <span className="flex h-[9px] w-[9px] items-center justify-center rounded-full border border-[#93a24c]/60 bg-white/40">
                    <span className="h-[3px] w-[3px] rounded-full bg-[#71852e]" />
                  </span>
                  Taxpayer&apos;s name
                </span>
                <span className="w-[86px] shrink-0">Status</span>
                <span className="w-[74px] shrink-0">Submission</span>
                <span className="w-[70px] shrink-0">Deadline</span>
              </div>

              <div>
                {ROWS.map((row) => (
                  <div
                    key={row.name}
                    className="flex h-[47px] items-center border-b border-[#eef1e9] px-2.5 text-[8.5px] transition-colors duration-200 hover:bg-[#f7f9f2]"
                  >
                    <span className="flex flex-1 items-center gap-2">
                      <span
                        className={`flex h-[22px] w-[22px] items-center justify-center rounded-full bg-gradient-to-br ${row.gradient} text-[6.5px] font-semibold text-[#36402f] ring-1 ring-white/70`}
                      >
                        {row.initials}
                      </span>
                      <span className="font-medium tracking-[-0.01em] text-[#30392d]">
                        {row.name}
                      </span>
                    </span>
                    <span className="flex w-[86px] shrink-0 items-center gap-1.5">
                      <span className={`h-[4px] w-[4px] rounded-full ${toneDot(row.tone)}`} />
                      <span className={`text-[7.5px] ${toneText(row.tone)}`}>
                        {row.status}
                      </span>
                    </span>
                    <span className="w-[74px] shrink-0 text-[7.5px] text-[#737d6d]">
                      {row.submitted}
                    </span>
                    <span className="w-[70px] shrink-0 text-[7.5px] text-[#737d6d]">
                      {row.deadline}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-center">
                <span className="h-[3px] w-16 rounded-full bg-[#dfe4d8]" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        className="vortex-float absolute -left-7 top-[45%] z-20 flex items-center gap-1.5 rounded-full bg-[#e9f97c] px-3 py-1.5 shadow-[0_8px_24px_-8px_rgba(50,70,20,0.5)]"
        style={{ animationDelay: "-2s" }}
      >
        <span className="h-[5px] w-[5px] rounded-full bg-[#2a3318]" />
        <span className="text-[8px] font-medium tracking-[-0.01em] text-[#2a3318]">
          Tax filing
        </span>
      </div>
    </div>
  );
}
