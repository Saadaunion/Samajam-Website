import type { Metadata } from "next";
import { PosterGeneratorClient } from "@/components/admin/posters/PosterGeneratorClient";

export const metadata: Metadata = {
  title: "Weekly Poster Generator | Kuttikal Samajam",
  description:
    "Auto-fill Tuesday Samajam programme posters in Malayalam and English, edit inline with live preview, and export high-res PNG or PDF.",
};

export default function AdminPostersPage() {
  return <PosterGeneratorClient />;
}
