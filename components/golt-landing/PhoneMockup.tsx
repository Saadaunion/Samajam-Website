import { Bell, Menu, Plus } from "lucide-react";
import { Avatar } from "./Avatar";
import { BrandMark } from "./BrandMark";

function SignalIcon() {
  return (
    <svg viewBox="0 0 18 12" className="h-[9px] w-[14px]" fill="currentColor" aria-hidden>
      <rect x="0" y="8" width="3" height="4" rx="1" />
      <rect x="4.5" y="6" width="3" height="6" rx="1" />
      <rect x="9" y="3.5" width="3" height="8.5" rx="1" />
      <rect x="13.5" y="1" width="3" height="11" rx="1" />
    </svg>
  );
}

function WifiIcon() {
  return (
    <svg viewBox="0 0 16 12" className="h-[10px] w-[14px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
      <path d="M2 4.6a8.7 8.7 0 0 1 12 0" />
      <path d="M4.4 7a5.4 5.4 0 0 1 7.2 0" />
      <path d="M7 9.5a1.4 1.4 0 0 1 2 0" />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg viewBox="0 0 25 12" className="h-[10px] w-[21px]" fill="none" aria-hidden>
      <rect x=".6" y=".6" width="21" height="10.8" rx="3" stroke="currentColor" strokeOpacity=".4" />
      <rect x="2.4" y="2.4" width="16.6" height="7.2" rx="1.6" fill="currentColor" />
      <path d="M23.2 4.2v3.6c.9-.3 1.4-.9 1.4-1.8s-.5-1.5-1.4-1.8Z" fill="currentColor" fillOpacity=".45" />
    </svg>
  );
}

function ContactlessIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" aria-hidden>
      <path d="M5.4 4.4a5.2 5.2 0 0 1 0 7.2" />
      <path d="M7.9 2.6a8 8 0 0 1 0 10.8" />
      <path d="M10.4 1.4a10.6 10.6 0 0 1 0 13.2" opacity=".45" />
    </svg>
  );
}

function MiniCard({ last }: { last: boolean }) {
  return (
    <div className="rounded-[11px] bg-white px-3 pb-2.5 pt-3 text-[#131312] shadow-[0_1px_0_rgba(0,0,0,0.04)]">
      <div className="flex items-start justify-between gap-1">
        <span className="text-[7.5px] font-semibold leading-[1.15] tracking-[-0.01em]">
          Carolina Bank
        </span>
        <span className="pt-px text-[6.5px] font-medium text-neutral-500">
          Debit
        </span>
      </div>
      <p className="mt-[18px] text-[13.5px] font-medium leading-none tracking-[-0.035em]">
        {last ? "$24,293.00" : "$10,293.00"}
      </p>
      <p className="mt-1.5 text-[6.5px] tracking-[0.04em] text-neutral-400">
        ··· 3928 08/25
      </p>
      <div className="mt-3 flex items-end justify-between">
        <span className="text-[12.5px] font-black italic leading-none tracking-[-0.05em]">
          VISA
        </span>
        <ContactlessIcon className="h-3 w-3 text-[#1d1d1b]" />
      </div>
    </div>
  );
}

/**
 * Detailed mockup of the app shown on the reference hero. Purely decorative.
 */
export function PhoneMockup() {
  return (
    <div className="relative w-[304px] sm:w-[330px]" aria-hidden>
      {/* volume + power buttons */}
      <span className="absolute -left-[4px] top-[128px] h-9 w-[3px] rounded-full bg-gradient-to-b from-[#b9b8b4] to-[#deddd9]" />
      <span className="absolute -left-[4px] top-[176px] h-14 w-[3px] rounded-full bg-gradient-to-b from-[#b9b8b4] to-[#deddd9]" />
      <span className="absolute -right-[4px] top-[158px] h-16 w-[3px] rounded-full bg-gradient-to-b from-[#b3b2ae] to-[#d8d7d3]" />

      <div className="relative rounded-[52px] border border-black/15 bg-[linear-gradient(150deg,#f4f3f1_0%,#b9b8b3_22%,#efeeeb_46%,#a9a8a3_72%,#e8e7e3_100%)] p-[3px] shadow-[0_44px_110px_-32px_rgba(20,20,18,0.45),0_18px_40px_-24px_rgba(20,20,18,0.3)]">
        <div className="rounded-[49px] bg-[#0b0b0a] p-[5px]">
          <div className="relative min-h-[628px] overflow-hidden rounded-[44px] bg-white">
            {/* dynamic island */}
            <div className="absolute left-1/2 top-[11px] z-20 flex h-[27px] w-[104px] -translate-x-1/2 items-center justify-end rounded-full bg-black pr-3">
              <span className="h-[7px] w-[7px] rounded-full bg-[#161b2b] ring-1 ring-[#242a3d]" />
            </div>

            {/* status bar */}
            <div className="flex items-center justify-between px-7 pb-0 pt-[15px] text-[#111]">
              <span className="text-[10px] font-semibold tracking-[-0.01em]">9:41</span>
              <div className="flex items-center gap-[5px]">
                <SignalIcon />
                <WifiIcon />
                <BatteryIcon />
              </div>
            </div>

            {/* app header */}
            <div className="mt-7 grid grid-cols-[1fr_auto_1fr] items-center px-5">
              <Menu className="h-[15px] w-[15px] text-neutral-700" strokeWidth={1.8} />
              <div className="flex items-center gap-1 justify-self-center">
                <BrandMark className="h-[13px] w-[13px] text-[#101010]" />
                <span className="text-[13px] font-semibold tracking-[-0.03em]">Golt</span>
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <span className="relative">
                  <Bell className="h-[14px] w-[14px] text-neutral-800" strokeWidth={1.7} />
                  <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#e2523f] ring-[1.5px] ring-white" />
                </span>
                <Avatar variant={1} className="h-[26px] w-[26px]" />
              </div>
            </div>

            {/* balance */}
            <div className="mt-6 px-5">
              <p className="text-[9.5px] font-medium tracking-[-0.01em] text-neutral-500">
                Total Balance
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <p className="text-[29px] font-[450] leading-none tracking-[-0.045em] text-[#131312]">
                  $56,498.<span className="text-[21px] text-neutral-400">50</span>
                </p>
                <span className="rounded-full bg-[#f1f1ef] px-1.5 py-[3px] text-[8.5px] font-medium text-neutral-600">
                  + 4.6%
                </span>
              </div>
            </div>

            {/* my card */}
            <div className="mx-2 mt-5 rounded-[24px] bg-[#0a0a09] px-3 pb-3.5 pt-4">
              <div className="flex items-center justify-between px-0.5">
                <span className="font-display text-[17px] leading-none text-white">
                  My Card
                </span>
                <span className="flex h-[23px] items-center gap-1 rounded-full bg-white px-2.5 text-[8.5px] font-semibold text-[#141412]">
                  <Plus className="h-[9px] w-[9px]" strokeWidth={2.4} />
                  Add Card
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <MiniCard last={false} />
                <MiniCard last />
              </div>
            </div>

            {/* people strip */}
            <div className="flex items-start justify-center pt-4">
              <div className="flex -space-x-2.5">
                <Avatar variant={5} className="h-[38px] w-[38px] ring-2 ring-white" />
                <Avatar variant={2} className="h-[38px] w-[38px] ring-2 ring-white" />
                <Avatar variant={3} className="h-[38px] w-[38px] ring-2 ring-white" />
                <Avatar variant={4} className="h-[38px] w-[38px] ring-2 ring-white" />
                <Avatar variant={6} className="h-[38px] w-[38px] ring-2 ring-white" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
