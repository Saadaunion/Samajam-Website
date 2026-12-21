import { AboutSection } from "./AboutSection";
import { ClosingSection } from "./ClosingSection";
import { Hero } from "./Hero";
import { SiteHeader } from "./SiteHeader";
import { TrustedBy } from "./TrustedBy";

export function LandingPage() {
  return (
    <div
      id="top"
      className="min-h-screen bg-shell p-2 font-landing text-ink sm:p-3 lg:p-5"
    >
      <div className="mx-auto max-w-[1520px] overflow-hidden rounded-[20px] bg-bone shadow-[0_36px_90px_-48px_rgba(18,44,23,0.45)] ring-1 ring-black/[0.06] sm:rounded-[24px]">
        <SiteHeader />
        <main>
          <Hero />
          <TrustedBy />
          <AboutSection />
          <ClosingSection />
        </main>
      </div>
    </div>
  );
}
