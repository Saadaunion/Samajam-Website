import type { Metadata } from "next";
import { Suspense } from "react";
import { SamajamLoginClient } from "@/components/auth/SamajamLoginClient";

export const metadata: Metadata = {
  title: "Sign in | Kuttikal Samajam",
  description:
    "Sign in to the Kuttikal Samajam dashboard using your Samajam credentials, Google Workspace, or Student ADNO.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <SamajamLoginClient />
    </Suspense>
  );
}
