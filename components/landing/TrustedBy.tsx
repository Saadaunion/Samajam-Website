function MeridianMark() {
  return (
    <span className="flex items-center gap-1.5">
      <svg viewBox="0 0 20 20" className="h-[17px] w-[17px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M3 17V5l7 8 7-8v12" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[15px] font-medium tracking-[-0.03em]">Meridian</span>
    </span>
  );
}

function LumpMark() {
  return (
    <span className="text-[20px] font-bold tracking-[-0.06em]">lump</span>
  );
}

function LinklyMark() {
  return (
    <span className="flex items-center gap-1.5">
      <svg viewBox="0 0 22 22" className="h-[16px] w-[16px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M9 13 13 9" strokeLinecap="round" />
        <path d="M7 15.5 5.6 17a3.6 3.6 0 0 1-5-5L4 8.6a3.6 3.6 0 0 1 5 0" strokeLinecap="round" transform="translate(3 0)" />
        <path d="M15 6.5 16.4 5a3.6 3.6 0 0 1 5 5L18 13.4a3.6 3.6 0 0 1-5 0" strokeLinecap="round" transform="translate(-3 0)" />
      </svg>
      <span className="text-[16px] font-semibold tracking-[-0.04em]">Linkly</span>
    </span>
  );
}

function SolsticeMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      {Array.from({ length: 16 }).map((_, i) => (
        <line
          key={i}
          x1="12"
          y1="3"
          x2="12"
          y2="6.4"
          transform={`rotate(${i * 22.5} 12 12)`}
          strokeLinecap="round"
        />
      ))}
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ZephyrMark() {
  return (
    <span className="font-display text-[24px] italic leading-none tracking-[-0.03em]">
      Zephyr
    </span>
  );
}

function OrbitMark() {
  return (
    <span className="flex items-center">
      <span className="h-[17px] w-[17px] rounded-full bg-current opacity-50" />
      <span className="-ml-2 h-[17px] w-[17px] rounded-full bg-current opacity-80" />
    </span>
  );
}

function LumenMark() {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-[17px] w-[17px] items-center justify-center rounded-full border border-current">
        <span className="h-[5px] w-[5px] rounded-full bg-current" />
      </span>
      <span className="leading-none">
        <span className="block text-[10.5px] font-semibold tracking-[-0.02em]">
          Lumen
        </span>
        <span className="mt-0.5 block text-[7px] tracking-[0.08em] opacity-80">
          PARTNERS
        </span>
      </span>
    </span>
  );
}

function LauerMark() {
  return (
    <span className="text-[13px] font-semibold uppercase tracking-[0.16em]">
      Lauer
    </span>
  );
}

function ProviderMark() {
  return (
    <span className="font-display text-[16px] tracking-[-0.02em]">
      Provider
    </span>
  );
}

function BaselineMark() {
  return (
    <span className="flex flex-col gap-[3px]">
      <span className="h-[2px] w-[26px] rounded-full bg-current" />
      <span className="h-[2px] w-[26px] rounded-full bg-current" />
    </span>
  );
}

const LOGOS = [
  MeridianMark,
  LumpMark,
  LinklyMark,
  SolsticeMark,
  ZephyrMark,
  OrbitMark,
  LumenMark,
  LauerMark,
  ProviderMark,
  BaselineMark,
];

export function TrustedBy() {
  return (
    <section
      id="trusted"
      className="px-6 pb-14 pt-[72px] sm:px-10 lg:px-16 lg:pt-[84px]"
    >
      <div className="mx-auto max-w-[1290px]">
        <span id="service" className="block h-0" aria-hidden />
        <div className="flex items-center justify-between text-[8.5px] font-medium uppercase tracking-[0.16em] text-[#8a9184]">
          <span>01 / Trusted by industry leaders</span>
          <span>2025 – 2026</span>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:mt-16 lg:grid-cols-5 lg:gap-y-16">
          {LOGOS.map((Logo, index) => (
            <div
              key={index}
              className="flex h-[34px] items-center justify-center text-[#6c7468] opacity-65 grayscale transition-all duration-300 hover:opacity-100"
            >
              <Logo />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
