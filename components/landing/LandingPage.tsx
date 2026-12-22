import { BadgesSection } from "./BadgesSection";
import { CapabilitiesCards } from "./CapabilitiesCards";
import { ConnectionsSection } from "./ConnectionsSection";
import { EcosystemStrip } from "./EcosystemStrip";
import { FeatureShowcaseSection } from "./FeatureShowcaseSection";
import { Hero } from "./Hero";
import { PerformanceSection } from "./PerformanceSection";
import { WhoWeServeSection } from "./WhoWeServeSection";
import { WhySamajamSection } from "./WhySamajamSection";

export function LandingPage() {
  return (
    <div
      id="top"
      className="min-h-screen w-full bg-white font-sans text-slate-900 antialiased"
    >
      <main>
        <div className="h-[100dvh] w-full px-3 pt-3 ">
          <Hero />
        </div>
        <EcosystemStrip />
        <WhySamajamSection />
        <ConnectionsSection />
        <PerformanceSection />
        <FeatureShowcaseSection />
        {/* <WhoWeServeSection /> */}
        {/* <BadgesSection /> */}
        {/* <CapabilitiesCards /> */}
      </main>
    </div>
  );
}
