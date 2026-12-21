export interface McpProviderTool {
  id: string;
  name: string;
  description: string;
  kind: "read" | "write" | "schema";
}

export interface McpProviderRecord {
  id: "antigravity" | "cursor" | "kimi" | "chatgpt" | "gemini" | "claude";
  name: string;
  developer: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string[];
  iconSrc: string;
  category: string;
  transport: string;
  configPath: string;
  version: string;
  websiteUrl: string;
  accentGradient: string;
  prompts: string[];
  bullets: string[];
  tools: McpProviderTool[];
  configSnippet: string;
}

const SAMAJAM_MCP_TOOLS: McpProviderTool[] = [
  {
    id: "students",
    name: "Samajam Students",
    description:
      "Search roster, filter watchlist students, and inspect team & class assignments.",
    kind: "read",
  },
  {
    id: "teams",
    name: "Samajam Teams & Leaders",
    description:
      "Inspect team rotation order, attendance targets, and assigned team leaders.",
    kind: "read",
  },
  {
    id: "programmes",
    name: "Tuesday Programmes",
    description:
      "Read upcoming Tuesday slots, stage role assignments, and poster readiness.",
    kind: "write",
  },
  {
    id: "todos",
    name: "Team & General Todos",
    description:
      "Create per-team or General category tasks and check subtask completion.",
    kind: "write",
  },
  {
    id: "schema",
    name: "Live Postgres Schema",
    description:
      "Introspect tables, foreign-key connections, RLS policies, and live row counts.",
    kind: "schema",
  },
];

export const MCP_PROVIDERS: McpProviderRecord[] = [
  {
    id: "antigravity",
    name: "Antigravity",
    developer: "Google DeepMind",
    tagline: "Autonomous multi-agent IDE & MCP workspace",
    shortDescription:
      "Connect Samajam's live database, todos, and programme workflows directly inside Antigravity.",
    fullDescription: [
      "Use Antigravity as an autonomous engineering & operations workspace connected directly to Samajam.",
      "Query live student attendance, inspect foreign-key schemas, and automate Tuesday programme prep without leaving your agent session.",
    ],
    iconSrc: "/icons/google-antigravity-icon.png",
    category: "Agentic IDE",
    transport: "HTTP / Stdio MCP",
    configPath: "~/.gemini/antigravity/mcp_config.json",
    version: "2.4.0",
    websiteUrl: "https://antigravity.google",
    accentGradient: "from-[#1E3A8A] via-[#2563EB] to-[#38BDF8]",
    prompts: [
      "Samajam: Inspect Team Haritha's watchlist students and create a follow-up todo for their leaders",
      "Samajam: Summarize upcoming Tuesday programmes and verify stage role assignments",
      "Samajam: Check live Postgres schema connections and verify RLS policies across all tables",
    ],
    bullets: [
      "Inspect live Supabase tables, foreign keys, and row counts.",
      "Read and update team-scoped todos and Tuesday programme roles.",
      "Zero-config tool discovery inside Antigravity agent sessions.",
      "Respects Supabase RLS and Main Admin / Team Leader boundaries.",
    ],
    tools: SAMAJAM_MCP_TOOLS,
    configSnippet: `{
  "mcpServers": {
    "samajam": {
      "command": "npx",
      "args": ["-y", "@supabase/mcp-server-supabase@latest", "--project-ref", "toldjajioamkbtjtsunl"]
    }
  }
}`,
  },
  {
    id: "cursor",
    name: "Cursor",
    developer: "Anysphere",
    tagline: "AI code editor with project-scoped MCP tools",
    shortDescription:
      "Turn Samajam schema insights and live programme data into actionable tasks inside Cursor.",
    fullDescription: [
      "Attach Samajam MCP to Cursor Composer and Chat so code edits stay aligned with your live Supabase schema.",
      "Inspect table columns, run read-only diagnostics, and verify migrations right from your editor.",
    ],
    iconSrc: "/icons/cursor-ai-code-icon.png",
    category: "AI Code Editor",
    transport: "Stdio / HTTP MCP",
    configPath: ".cursor/mcp.json",
    version: "1.8.2",
    websiteUrl: "https://cursor.com",
    accentGradient: "from-[#0F172A] via-[#1E3A8A] to-[#0284C7]",
    prompts: [
      "Samajam: Check the students and teams columns before updating the roster API route",
      "Samajam: List all planned Tuesday programmes missing poster readiness",
      "Samajam: Verify foreign-key delete rules for team_settings and admin_todos",
    ],
    bullets: [
      "Project-level .cursor/mcp.json support for instant team sharing.",
      "Schema-aware TypeScript generation and API route verification.",
      "Query live attendance and programme records while debugging.",
      "Supports both local stdio and remote HTTP MCP transport.",
    ],
    tools: SAMAJAM_MCP_TOOLS,
    configSnippet: `{
  "mcpServers": {
    "samajam": {
      "url": "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl"
    }
  }
}`,
  },
  {
    id: "kimi",
    name: "Kimi",
    developer: "Moonshot AI",
    tagline: "Long-context reasoning with live Samajam tools",
    shortDescription:
      "Analyze term-wide attendance trends, bilingual programme plans, and rosters with Kimi.",
    fullDescription: [
      "Connect Kimi to Samajam MCP to analyze full-term attendance logs, compare team performance, and draft bilingual Malayalam/English summaries.",
      "Ideal for long-context reviews across all 4 teams and 20+ Tuesday sessions.",
    ],
    iconSrc: "/icons/kimi-ai-icon.svg",
    category: "AI Assistant",
    transport: "HTTP / SSE MCP",
    configPath: "~/.kimi/mcp.json",
    version: "1.5.0",
    websiteUrl: "https://kimi.ai",
    accentGradient: "from-[#1E293B] via-[#234B84] to-[#0EA5E9]",
    prompts: [
      "Samajam: Compare attendance momentum across Haritha, Neela, Surya, and Aruna this term",
      "Samajam: Draft bilingual Tuesday programme announcements from upcoming calendar slots",
      "Samajam: Summarize open subtasks across all General category todos",
    ],
    bullets: [
      "Long-context analysis across full-term attendance and student rosters.",
      "Generate bilingual Malayalam & English poster copy from programme topics.",
      "Review multi-team todo completion and cycle rotation order.",
      "Fast read/write integration via HTTP MCP.",
    ],
    tools: SAMAJAM_MCP_TOOLS,
    configSnippet: `{
  "mcpServers": {
    "samajam": {
      "transport": "http",
      "url": "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl"
    }
  }
}`,
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    developer: "OpenAI",
    tagline: "Interactive apps & connectors for Samajam workflows",
    shortDescription:
      "Generate summaries, draft programme plans, and review team attendance inside ChatGPT.",
    fullDescription: [
      "Connect Samajam MCP as a ChatGPT connector to inspect live association data through natural conversation.",
      "Draft weekly coordinator digests, verify student participation, and prepare Tuesday run-sheets effortlessly.",
    ],
    iconSrc: "/icons/chatgpt-icon.svg",
    category: "AI Workspace",
    transport: "Remote HTTP MCP",
    configPath: "ChatGPT Settings → Connectors",
    version: "3.1.0",
    websiteUrl: "https://chatgpt.com",
    accentGradient: "from-[#0F172A] via-[#0F766E] to-[#38BDF8]",
    prompts: [
      "Samajam: Search active students in Team Neela and list those below 75% attendance",
      "Samajam: Draft a coordinator digest for next Tuesday's Samajam programme",
      "Samajam: Show all General category tasks and which teams still have open steps",
    ],
    bullets: [
      "Remote OAuth-secured MCP connector in ChatGPT Settings.",
      "Natural-language queries over students, teams, and programmes.",
      "Create and organize weekly coordinator checklists.",
      "Respects user permissions and training data preferences.",
    ],
    tools: SAMAJAM_MCP_TOOLS,
    configSnippet: `{
  "name": "Samajam",
  "url": "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl",
  "auth": "oauth"
}`,
  },
  {
    id: "gemini",
    name: "Gemini",
    developer: "Google",
    tagline: "Multimodal reasoning & CLI MCP integration",
    shortDescription:
      "Use Gemini CLI and Google AI workflows with live Samajam database and schedule context.",
    fullDescription: [
      "Link Samajam MCP to Gemini CLI to query live rosters, inspect Postgres schemas, and coordinate Tuesday events from your terminal or workspace.",
      "Combine Gemini's multimodal understanding with structured Samajam records.",
    ],
    iconSrc: "/icons/google-gemini-icon.svg",
    category: "AI Assistant & CLI",
    transport: "HTTP / Stdio MCP",
    configPath: "~/.gemini/settings.json",
    version: "2.2.0",
    websiteUrl: "https://gemini.google.com",
    accentGradient: "from-[#1D4ED8] via-[#2563EB] to-[#60A5FA]",
    prompts: [
      "Samajam: List all Tuesday calendar events for December and highlight team-owned slots",
      "Samajam: Check Team Surya's target attendance vs current active roster",
      "Samajam: Inspect programme_roles for the next scheduled slot",
    ],
    bullets: [
      "Native Gemini CLI support via ~/.gemini/settings.json.",
      "Query live Tuesday rotation calendar and programme details.",
      "Cross-check team attendance targets and student roles.",
      "Seamless integration with Antigravity and Google Workspace.",
    ],
    tools: SAMAJAM_MCP_TOOLS,
    configSnippet: `{
  "mcpServers": {
    "samajam": {
      "httpUrl": "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl"
    }
  }
}`,
  },
  {
    id: "claude",
    name: "Claude",
    developer: "Anthropic",
    tagline: "Claude Code & Desktop MCP connector",
    shortDescription:
      "Connect Claude Desktop or Claude Code to manage Samajam schemas, todos, and rosters.",
    fullDescription: [
      "Add Samajam MCP to Claude Code or Claude Desktop with a single command or JSON block.",
      "Query Postgres tables, review RLS policies, and manage General or team-specific coordinator tasks directly.",
    ],
    iconSrc: "/icons/claude-ai-icon.svg",
    category: "AI Desktop & CLI",
    transport: "HTTP / Stdio MCP",
    configPath: "claude mcp add --transport http",
    version: "2.0.1",
    websiteUrl: "https://claude.ai",
    accentGradient: "from-[#7C2D12] via-[#C2410C] to-[#F59E0B]",
    prompts: [
      "Samajam: Create a General category todo for all 4 teams with 3 preparation steps",
      "Samajam: Audit RLS policies across all 12 Samajam tables",
      "Samajam: Show attendance breakdown for the latest completed Tuesday session",
    ],
    bullets: [
      "One-command CLI setup with `claude mcp add --transport http`.",
      "Full support in both Claude Code and Claude Desktop.",
      "Safe schema inspection and migration verification.",
      "Instant access to live students, teams, and programme tools.",
    ],
    tools: SAMAJAM_MCP_TOOLS,
    configSnippet: `claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl"`,
  },
];

export function getMcpProviderById(id: string): McpProviderRecord | undefined {
  return MCP_PROVIDERS.find((p) => p.id === id);
}
