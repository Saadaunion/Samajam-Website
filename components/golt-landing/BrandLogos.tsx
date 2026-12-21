import { ShoppingBag } from "lucide-react";

function GithubGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function GoogleMark() {
  return (
    <span className="text-[25px] font-medium tracking-[-0.055em] text-[#a3a39d]">
      Google
    </span>
  );
}

function AmazonMark() {
  return (
    <span className="relative inline-block pb-1 text-[#1f1f1c]">
      <span className="text-[24px] font-bold tracking-[-0.055em]">amazon</span>
      <svg
        viewBox="0 0 96 16"
        className="absolute -bottom-[5px] left-[3px] h-[13px] w-[88px] text-[#1f1f1c]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        aria-hidden
      >
        <path d="M3 5c19.5 11 55 11 84-1" />
        <path d="M79.5 1.6 88 3.6l-4.4 7" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

function AdobeMark() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 30 27" className="h-[22px] w-[25px]" fill="currentColor" aria-hidden>
        <path d="M11.5 0H0v27L11.5 0Z" />
        <path d="M18.5 0H30v27L18.5 0Z" />
        <path d="M15 9.4 22.6 27h-4.9l-2.2-5.7h-4.7L15 9.4Z" />
      </svg>
      <span className="text-[21px] font-semibold tracking-[-0.045em] text-[#1f1f1c]">
        Adobe
      </span>
    </span>
  );
}

function WebflowMark() {
  return (
    <span className="flex items-center gap-1.5">
      <svg viewBox="0 0 30 22" className="h-[19px] w-[26px]" fill="currentColor" aria-hidden>
        <path d="M0 1h6.4l3.1 11.4L12.9 1h5.4l3.2 11.4L24.7 1H31l-6.6 20h-5.5L15.7 10l-3.2 11H7L0 1Z" />
      </svg>
      <span className="text-[21px] font-semibold tracking-[-0.045em] text-[#1f1f1c]">
        Webflow
      </span>
    </span>
  );
}

function GithubMark() {
  return (
    <span className="flex items-center gap-1.5 text-[#1f1f1c]">
      <GithubGlyph className="h-[22px] w-[22px]" />
      <span className="text-[20px] font-semibold tracking-[-0.04em]">GitHub</span>
    </span>
  );
}

function ShopifyMark() {
  return (
    <span className="flex items-center gap-1 text-[#1f1f1c]">
      <ShoppingBag className="h-[21px] w-[21px]" strokeWidth={2.2} />
      <span className="text-[22px] font-bold italic tracking-[-0.05em]">shopify</span>
    </span>
  );
}

function BasecampMark() {
  return (
    <span className="flex items-center gap-1.5 text-[#8d8d87]">
      <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <circle cx="12" cy="12" r="9.4" />
        <path d="M6.8 13.4c1.2-3.4 2.6-3.4 4.1-.4 1.4-3 2.8-3 4.3.4" strokeLinecap="round" />
      </svg>
      <span className="text-[19px] font-semibold tracking-[-0.035em]">Basecamp</span>
    </span>
  );
}

const LOGOS = [
  GoogleMark,
  AmazonMark,
  AdobeMark,
  WebflowMark,
  GithubMark,
  ShopifyMark,
  BasecampMark,
];

function LogoRow({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div
      className="flex shrink-0 items-center gap-x-[76px] pr-[76px]"
      aria-hidden={duplicate || undefined}
    >
      {LOGOS.map((Logo, index) => (
        <div
          key={index}
          className="flex h-[34px] shrink-0 items-center opacity-90 grayscale transition-opacity duration-300 hover:opacity-100"
        >
          <Logo />
        </div>
      ))}
    </div>
  );
}

export function LogoMarquee() {
  return (
    <section className="relative bg-paper pb-16 pt-20 sm:pt-24" id="services">
      <p className="mx-auto max-w-[1240px] px-5 text-center text-[13.5px] tracking-[-0.005em] text-[#3f3f3a]">
        Loved by millions of business around the world
      </p>

      <div className="relative mt-12 overflow-hidden">
        <div className="landing-marquee flex w-max items-center">
          <LogoRow />
          <LogoRow duplicate />
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[60px] bg-gradient-to-r from-paper to-transparent sm:w-[110px]" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[60px] bg-gradient-to-l from-paper to-transparent sm:w-[110px]" />
      </div>
    </section>
  );
}
