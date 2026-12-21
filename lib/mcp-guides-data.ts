export interface McpGuideSection {
  heading: string;
  paragraphs: string[];
  callout?: string;
}

export interface McpGuideStep {
  stepNumber: number;
  title: string;
  description: string;
  code?: string;
  tip?: string;
}

export interface McpGuidePost {
  slug: "organized-workspaces" | "connected-providers";
  badge: string;
  title: string;
  readTime: string;
  author: string;
  publishedAt: string;
  heroGradient: string;
  lead: string;
  sections: McpGuideSection[];
  setupSteps: McpGuideStep[];
  highlights: { label: string; value: string }[];
}

export const MCP_GUIDE_POSTS: McpGuidePost[] = [
  {
    slug: "organized-workspaces",
    badge: "Workspace Guide",
    title: "How Organized Workspaces Keep Every Samajam Team Aligned",
    readTime: "7 min read",
    author: "Samajam Engineering",
    publishedAt: "December 2026",
    heroGradient: "from-[#D7DDD3] via-[#C6CEC1] to-[#B1BAA9]",
    lead: "When we started scaling weekly Tuesday Samajam sessions across four teams—Haritha, Neela, Surya, and Aruna—coordinators needed a single source of truth where General tasks fan out cleanly while every team keeps full ownership of its own roster, programmes, and progress.",
    sections: [
      {
        heading: "1. Where the coordination friction lived",
        paragraphs: [
          "Previously, assigning a shared preparation task—such as finalizing Term 2 bilingual poster packs or confirming parent notifications—meant either duplicating the same checklist four times by hand or sharing a single global record where one team's checkbox immediately marked it completed for everyone else.",
          "At the same time, team leaders needed clear authorization boundaries: Team Haritha should be able to view the entire Tuesday rotation calendar to plan ahead, but should never accidentally overwrite Team Neela's programme roles, attendance sheets, or team settings.",
        ],
        callout:
          "Key principle: Shared visibility across the association, strict ownership on every mutation.",
      },
      {
        heading: "2. Per-team General tasks & category separation",
        paragraphs: [
          "Instead of treating General as a shared Team Scope, General is now a first-class Category alongside Team Prep, Posters & Media, Attendance, Stage & Logistics, and Admin & Cycle.",
          "When Main Admin creates a task with the General category, the API automatically fans it out into one independent task row (with its own subtasks) per active team in Postgres. In the Admin Todos overview, duplicate General tasks collapse into a single summary card by default and expand whenever you filter by General or by a specific team.",
        ],
      },
      {
        heading: "3. Real-time sync without manual refreshes",
        paragraphs: [
          "All 12 core Samajam tables publish changes to supabase_realtime. A lightweight RealtimeSyncBridge mounted inside the React Query provider listens for postgres_changes, debounces bursts, and invalidates only the affected query keys in the background.",
          "That means when a leader checks off a subtask, updates a student's admission number, or saves team preferences, both the Team Portal and Main Admin dashboards stay synchronized without reloading.",
        ],
      },
      {
        heading: "4. The results across all 4 houses",
        paragraphs: [
          "Coordinators save hours of manual task duplication every term, team leaders get instant feedback on their own team's readiness, and Main Admin retains complete oversight across every Tuesday slot.",
        ],
      },
    ],
    setupSteps: [
      {
        stepNumber: 1,
        title: "Verify team leaders & team assignments",
        description:
          "Ensure each team leader's Google email is registered in Users & Leaders and mapped to their assigned team UUID in team_leaders.",
        code: `SELECT l.name, l.email, t.name AS team_name
FROM public.team_leaders l
JOIN public.teams t ON t.id = l.team_id
ORDER BY t.rotation_order;`,
        tip: "Leaders authenticate via Google OAuth and are automatically routed to /team with their team_id locked.",
      },
      {
        stepNumber: 2,
        title: "Create a General category task from Admin Todos",
        description:
          "Open Admin → Tasks & Todos, click New Task, and set Category to General. Team Scope automatically switches to All Teams (1 personal task per team).",
        code: `POST /api/todos
{
  "title": "Finalize Term 2 Tuesday Poster Pack",
  "category": "general",
  "priority": "high",
  "dueDate": "2026-12-22",
  "subtasks": ["Verify team poster copy", "Approve bilingual typography"]
}`,
      },
      {
        stepNumber: 3,
        title: "Configure per-team preferences & targets",
        description:
          "Each team leader can open Team Portal → Settings to customize their team motto, meeting time, venue, and target attendance percentage.",
        tip: "Changes sync automatically to public.team_settings and public.teams.",
      },
      {
        stepNumber: 4,
        title: "Monitor live progress across teams",
        description:
          "Filter by Category → General in Admin Todos to inspect each team's independent completion progress, or view live updates in Developer → Database.",
      },
    ],
    highlights: [
      { label: "Teams Synced", value: "4 Houses" },
      { label: "Realtime Latency", value: "< 150ms" },
      { label: "Manual Duplication", value: "0%" },
    ],
  },
  {
    slug: "connected-providers",
    badge: "MCP Architecture",
    title: "Connecting 6 AI Providers to One Live Samajam Postgres Schema",
    readTime: "8 min read",
    author: "Samajam Platform Team",
    publishedAt: "December 2026",
    heroGradient: "from-[#DBEAFE] via-[#E0F2FE] to-[#BAE6FD]",
    lead: "Whether a coordinator uses Antigravity, Cursor, Kimi, ChatGPT, Gemini, or Claude, every AI client connects to the exact same Supabase MCP endpoint, live Postgres schema, and Row-Level Security policies.",
    sections: [
      {
        heading: "1. Why one shared MCP layer matters",
        paragraphs: [
          "Different team members rely on different AI environments—developers inspect TypeScript routes and foreign-key schemas inside Antigravity or Cursor, while coordinators draft bilingual Malayalam/English announcements and review attendance trends in Claude, Gemini, Kimi, or ChatGPT.",
          "Instead of maintaining fragile one-off export scripts for each tool, Samajam connects all six providers to a single Model Context Protocol (MCP) server backed directly by Supabase Postgres.",
        ],
        callout:
          "One schema, six AI clients: every query reflects live rows with zero CSV exports.",
      },
      {
        heading: "2. Live schema introspection & visual graph",
        paragraphs: [
          "Using Developer → Connection, admins can inspect all 12+ public tables, drag nodes, trace animated foreign-key flows, and export CREATE TABLE SQL. Meanwhile, Developer → Database provides a read-only catalog explorer to preview up to 50 live rows per table.",
          "Because the schema endpoint calls Postgres system catalogs directly via get_schema_connections(), any new migration or foreign key appears automatically.",
        ],
      },
      {
        heading: "3. Security, RLS & read/write boundaries",
        paragraphs: [
          "Every MCP request authenticates against your Supabase project (toldjajioamkbtjtsunl) and respects Row-Level Security policies. Admin-only developer endpoints verify isAdminEmail(user.email) on every request.",
        ],
      },
      {
        heading: "4. The results",
        paragraphs: [
          "Every AI assistant reads the exact same live student rosters, Tuesday rotation slots, and todo checklists—cutting manual prep time while keeping data governance centralized.",
        ],
      },
    ],
    setupSteps: [
      {
        stepNumber: 1,
        title: "Open Admin → Developer → MCP",
        description:
          "Navigate to Developer → MCP in the sidebar and choose your AI client (Antigravity, Cursor, Kimi, ChatGPT, Gemini, or Claude) from the provider grid.",
        tip: "You can also copy the shared MCP endpoint URL directly from the top-right Copy MCP URL button.",
      },
      {
        stepNumber: 2,
        title: "Add the Samajam MCP server config",
        description:
          "Copy the provider-specific JSON or CLI snippet from the provider detail page into your client's MCP configuration file.",
        code: `# Claude Code CLI example:
claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl"

# Cursor / Antigravity JSON example:
{
  "mcpServers": {
    "samajam": {
      "url": "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl"
    }
  }
}`,
      },
      {
        stepNumber: 3,
        title: "Authenticate your Supabase session",
        description:
          "Complete the OAuth or token authentication prompt in your AI client so it can discover Samajam's tables and MCP tools.",
        tip: "In Claude Code, run `claude /mcp`, select `supabase`, and choose Authenticate.",
      },
      {
        stepNumber: 4,
        title: "Run your first live Samajam query",
        description:
          "Test the connection by asking your AI client to inspect upcoming Tuesday programmes, check watchlist attendance, or verify foreign-key links in Developer → Connection.",
        code: `Example prompt:
"List all planned Tuesday programmes for December and show assigned stage roles for each team."`,
      },
    ],
    highlights: [
      { label: "Supported Clients", value: "6 Providers" },
      { label: "Live Tables", value: "12+ Public" },
      { label: "RLS Enforcement", value: "100%" },
    ],
  },
];

export function getMcpGuideBySlug(slug: string): McpGuidePost | undefined {
  return MCP_GUIDE_POSTS.find((p) => p.slug === slug);
}
