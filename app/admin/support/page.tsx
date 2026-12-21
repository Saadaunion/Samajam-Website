import type { Metadata } from "next";
import { SupportClient } from "@/components/admin/support/SupportClient";

export const metadata: Metadata = {
  title: "Support & Documentation | Samajam Admin",
  description:
    "DOKS-style Samajam documentation hub, setup guides, live diagnostics, and coordinator support.",
};

export default function AdminSupportPage() {
  return <SupportClient />;
}
