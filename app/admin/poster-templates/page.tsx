import type { Metadata } from "next";
import { PosterTemplatesClient } from "@/components/admin/posters/PosterTemplatesClient";

export const metadata: Metadata = {
  title: "Poster Templates | Kuttikal Samajam",
  description:
    "Configure default weekly poster input fields, gradient themes, aspect ratios, and custom background artwork per programme type.",
};

export default function AdminPosterTemplatesPage() {
  return <PosterTemplatesClient />;
}
