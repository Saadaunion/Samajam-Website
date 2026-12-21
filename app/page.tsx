import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: "Vortex — Stop buying traffic. Start engineering ROI.",
  description:
    "Vortex treats marketing budgets as direct capital investments — tying every dollar to pipeline, revenue, and long-term enterprise value.",
};

export default function HomePage() {
  return <LandingPage />;
}
