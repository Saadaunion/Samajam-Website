import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { McpProviderDetailClient } from "@/components/admin/mcp/McpProviderDetailClient";
import { getMcpProviderById, MCP_PROVIDERS } from "@/lib/mcp-providers-data";

export function generateStaticParams() {
  return MCP_PROVIDERS.map((p) => ({ providerId: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ providerId: string }>;
}): Promise<Metadata> {
  const { providerId } = await params;
  const provider = getMcpProviderById(providerId);
  return {
    title: `${provider?.name ?? "MCP Provider"} | Samajam Admin`,
    description:
      provider?.shortDescription ??
      "Configure Samajam MCP integration for your AI client.",
  };
}

async function McpProviderDetailContent({
  params,
}: {
  params: Promise<{ providerId: string }>;
}) {
  const { providerId } = await params;
  const provider = getMcpProviderById(providerId);
  if (!provider) notFound();
  return <McpProviderDetailClient provider={provider} />;
}

export default function AdminMcpProviderPage({
  params,
}: {
  params: Promise<{ providerId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <McpProviderDetailContent params={params} />
    </Suspense>
  );
}
