import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: "Kuttikal Samajam — Lead a Better Samajam",
  description:
    "Plan every Tuesday, track team attendance, organize student programmes, and generate event posters from one unified platform built for Kuttikal Samajam.",
};

export default function HomePage() {
  return <LandingPage />;
}
