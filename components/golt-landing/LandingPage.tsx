import { FeatureGrid } from "./FeatureGrid";
import { Hero } from "./Hero";
import { LogoMarquee } from "./BrandLogos";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { StatsSection } from "./StatsSection";

export function LandingPage() {
  return (
    <div
      id="top"
      className="min-h-screen bg-paper font-landing text-ink selection:bg-[#c4b3ff]/50"
    >
      <SiteHeader />
      <main>
        <Hero />
        <LogoMarquee />
        <StatsSection />
        <FeatureGrid />
      </main>
      <SiteFooter />
    </div>
  );
}
