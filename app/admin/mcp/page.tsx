import type { Metadata } from "next";
import { McpHubClient } from "@/components/admin/mcp/McpHubClient";

export const metadata: Metadata = {
  title: "MCP Integrations | Developer · Samajam Admin",
  description:
    "Connect Antigravity, Cursor, Kimi, ChatGPT, Gemini, and Claude to Samajam MCP.",
};

export default function AdminMcpPage() {
  return <McpHubClient />;
}
