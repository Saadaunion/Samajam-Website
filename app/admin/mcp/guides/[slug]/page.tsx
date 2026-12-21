import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { McpGuideDetailClient } from "@/components/admin/mcp/McpGuideDetailClient";
import { getMcpGuideBySlug, MCP_GUIDE_POSTS } from "@/lib/mcp-guides-data";

export function generateStaticParams() {
  return MCP_GUIDE_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getMcpGuideBySlug(slug);
  return {
    title: `${post?.title ?? "MCP Guide"} | Samajam Admin`,
    description: post?.lead ?? "How Samajam MCP helps teams stay connected.",
  };
}

async function McpGuideDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getMcpGuideBySlug(slug);
  if (!post) notFound();
  return <McpGuideDetailClient post={post} />;
}

export default function AdminMcpGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <McpGuideDetailContent params={params} />
    </Suspense>
  );
}
