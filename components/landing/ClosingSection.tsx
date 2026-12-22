import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SamajamMark } from "./SamajamMark";

const FOOTER_LINKS = [
  { label: "Home", href: "#top" },
  { label: "Platform", href: "#features" },
  { label: "Teams", href: "#teams" },
  { label: "Workflow", href: "#workflow" },
  { label: "Sign In", href: "/login" },
];

export function ClosingSection() {
  return (
    <section className="relative overflow-hidden bg-[linear-gradient(155deg,#0d1f3a_0%,#1d4278_55%,#2c5fa3_100%)] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-160px] h-[380px] w-[760px] -translate-x-1/2 rounded-full bg-[#5db5ea]/20 blur-[110px]"
      />

      <div className="relative mx-auto max-w-[1200px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <div className="flex flex-col items-center text-center">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-sky-200/75">
            03 / Ready for Tuesday
          </p>

          <h2 className="mt-5 max-w-[720px] font-sans text-[clamp(2.1rem,4.5vw,3.6rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-white">
            Ready to lead a{" "}
            <span className="font-display italic font-normal text-sky-200">
              better Samajam?
            </span>
          </h2>

          <p className="mt-5 max-w-[460px] text-[14px] leading-[1.65] text-sky-100/80">
            Sign in with your Samajam credentials, Google Workspace, or Student
            ADNO to manage teams, attendance, and Tuesday programmes.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="group inline-flex h-[46px] items-center gap-2.5 rounded-full bg-white px-6 text-[13px] font-semibold tracking-[-0.01em] text-[#142d56] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-sky-50"
            >
              <span>Open Samajam Dashboard</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={2}
              />
            </Link>
          </div>
        </div>

        <footer className="mt-16 flex flex-col items-center justify-between gap-6 border-t border-white/15 pt-8 sm:flex-row">
          <Link
            href="#top"
            className="flex items-center gap-2.5 text-white"
            aria-label="Kuttikal Samajam home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
              <SamajamMark className="h-4 w-4 text-white" />
            </span>
            <span className="text-[13px] font-semibold tracking-[-0.02em]">
              Kuttikal Samajam
            </span>
          </Link>

          <nav
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
            aria-label="Footer"
          >
            {FOOTER_LINKS.map((item) =>
              item.href.startsWith("/") ? (
                <Link
                  key={item.label}
                  href={item.href}
                  className="text-[12px] font-medium text-sky-100/70 transition-colors hover:text-white"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  className="text-[12px] font-medium text-sky-100/70 transition-colors hover:text-white"
                >
                  {item.label}
                </a>
              ),
            )}
          </nav>

          <p className="text-[11.5px] text-sky-100/50">
            © 2026 Kuttikal Samajam. All rights reserved.
          </p>
        </footer>
      </div>
    </section>
  );
}
