import { Avatar } from "./Avatar";

function PointerCursor({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      stroke="#ffffff"
      strokeWidth="1.1"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4.8 2.4 20.2 11.6l-7.5 1.15-3.4 6.9Z" />
    </svg>
  );
}

const BARS = [
  { day: "SUN", height: 15, active: false },
  { day: "MON", height: 25, active: true },
  { day: "TUE", height: 19, active: false },
  { day: "WED", height: 28, active: true },
  { day: "THU", height: 17, active: true },
  { day: "FRI", height: 24, active: false },
  { day: "SAT", height: 20, active: true },
];

export function UptimeCard() {
  return (
    <div className="w-[286px] rounded-[3px] bg-[#fbfbf9]/95 p-5 shadow-[0_24px_60px_-36px_rgba(20,20,18,0.22)] backdrop-blur-sm">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[26px] leading-none tracking-[-0.055em] text-[#171716]">
          99<span className="text-[#ccccc6]">.99%</span>
        </p>
        <p className="pb-0.5 text-[10.5px] font-medium tracking-[-0.01em] text-[#5f5f5a]">
          Platform Uptime
        </p>
      </div>

      <div className="mt-5 flex items-end justify-between gap-1 px-1">
        {BARS.map((bar) => (
          <div key={bar.day} className="flex flex-col items-center">
            <span
              className={`h-[8px] w-[8px] rounded-full ${
                bar.active ? "bg-[#c3b1fd]" : "bg-[#efeeea]"
              }`}
            />
            <span className="mt-[3px] h-[3px] w-[3px] rounded-full bg-[#f6f5f2]" />
            <span
              className={`w-[12px] rounded-full ${
                bar.active
                  ? "bg-gradient-to-b from-[#c8b8ff] to-[#b7a4fb]"
                  : "bg-[#f0efeb]"
              }`}
              style={{ height: bar.height }}
            />
            <span className="mt-2.5 text-[6.5px] font-medium tracking-[0.09em] text-[#83837c]">
              {bar.day}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const TRANSACTIONS = [
  {
    name: "Shaun B.",
    date: "8 Aug 2026",
    amount: "+$3500",
    kind: "incoming",
    avatar: 1,
    positive: true,
  },
  {
    name: "Flowbase",
    date: "1 Aug 2026",
    amount: "-$39",
    kind: "subscription",
    avatar: 2,
    positive: false,
  },
];

export function ThisMonthCard() {
  return (
    <div className="w-[276px] rounded-[3px] bg-[#f4f1ef] p-5">
      <p className="text-[11.5px] font-medium tracking-[-0.01em] text-[#262624]">
        This month
      </p>

      <div className="mt-4 space-y-3">
        {TRANSACTIONS.map((tx) => (
          <div key={tx.name} className="flex items-center gap-2.5">
            <Avatar variant={tx.avatar} className="h-[27px] w-[27px]" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] font-medium tracking-[-0.01em] text-[#2a2a27]">
                {tx.name}
              </p>
              <p className="mt-0.5 text-[8.5px] text-[#b1a2f4]">{tx.date}</p>
            </div>
            <div className="text-right">
              <p
                className={`text-[10px] font-medium leading-none ${
                  tx.positive ? "text-[#2f9e63]" : "text-[#282825]"
                }`}
              >
                {tx.amount}
              </p>
              <p className="mt-1 text-[8.5px] text-[#63635c]">{tx.kind}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AllocationTag({
  tone,
  cursorSide,
}: {
  tone: "blue" | "yellow";
  cursorSide: "left" | "right";
}) {
  const blue = tone === "blue";

  return (
    <div className="relative">
      <PointerCursor
        className={`absolute h-[22px] w-[22px] ${
          blue ? "text-[#3d8bfd]" : "text-[#f0e84c]"
        } ${
          cursorSide === "left"
            ? "-left-6 -top-3.5"
            : "left-[54px] -top-3.5"
        }`}
      />
      <span
        className={`block px-3 py-[7px] text-[10.5px] leading-none tracking-[-0.01em] ${
          blue ? "bg-[#2f80ed] text-white" : "bg-[#f3ee5a] text-[#1c1c1a]"
        }`}
      >
        Smart Asset Allocation
      </span>
    </div>
  );
}

/**
 * The floating glass panels and annotation tags that surround the phone.
 */
export function FloatingPanels() {
  return (
    <div aria-hidden>
      <div
        className="landing-float absolute left-[9%] top-[52px] z-20 hidden lg:block"
        style={{ animationDelay: "-1.4s" }}
      >
        <AllocationTag tone="blue" cursorSide="right" />
      </div>

      <div
        className="landing-float-slow absolute left-[1%] top-[156px] z-20 hidden lg:block"
        style={{ animationDelay: "-3.2s" }}
      >
        <UptimeCard />
      </div>

      <div
        className="landing-float absolute right-[1%] top-[104px] z-20 hidden lg:block"
        style={{ animationDelay: "-2.4s" }}
      >
        <ThisMonthCard />
      </div>

      <div
        className="landing-float-slow absolute right-[10.5%] top-[302px] z-20 hidden lg:block"
        style={{ animationDelay: "-5s" }}
      >
        <AllocationTag tone="yellow" cursorSide="left" />
      </div>
    </div>
  );
}
