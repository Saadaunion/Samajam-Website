export interface SupportDocSection {
  heading: string;
  body: string;
  bullets?: string[];
  code?: string;
  tip?: string;
}

export interface SupportDocArticle {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  readTime: string;
  intro: string;
  sections: SupportDocSection[];
  relatedHref?: string;
  relatedLabel?: string;
}

export const SUPPORT_DOC_GROUPS = [
  "Getting started",
  "Teams & Auth",
  "Calendar & Programmes",
  "Todos & Sync",
  "Developer & MCP",
] as const;

export const SUPPORT_ARTICLES: SupportDocArticle[] = [
  {
    id: "what-is-samajam",
    group: "Getting started",
    title: "What is Samajam Dashboard?",
    subtitle: "Overview of the association & team portals",
    readTime: "4 min read",
    intro:
      "Samajam Dashboard coordinates weekly Tuesday Kuttikal Samajam sessions across 4 student houses—Team Haritha, Team Neela, Team Surya, and Team Aruna—with dedicated, role-scoped workspaces for Main Admin and Team Leaders.",
    sections: [
      {
        heading: "Two role-scoped portals",
        body: "Every user signs in with Google OAuth and is routed automatically based on their role in Supabase.",
        bullets: [
          "Main Admin (/admin): Full control over students, teams, master Tuesday rotation, programmes, todos, settings, and developer tools.",
          "Team Leader Portal (/team): Scoped workspace where leaders manage their own team's roster, attendance, todos, preferences, and their own team's programmes.",
        ],
        tip: "Main Admin can also preview the Team Portal from the sidebar without losing admin privileges.",
      },
      {
        heading: "Live Supabase backend & Realtime sync",
        body: "All 12+ tables live in Supabase Postgres with React Query caching, request deduplication, optimistic updates, and real-time postgres_changes invalidation across open sessions.",
        code: `// Active Supabase project & auth callback
NEXT_PUBLIC_SUPABASE_URL=https://toldjajioamkbtjtsunl.supabase.co
Callback: https://toldjajioamkbtjtsunl.supabase.co/auth/v1/callback`,
      },
    ],
    relatedHref: "/admin",
    relatedLabel: "Open Admin Overview",
  },
  {
    id: "getting-started",
    group: "Getting started",
    title: "Getting started",
    subtitle: "First-time setup for a new academic year",
    readTime: "6 min read",
    intro:
      "Follow this step-by-step setup guide when configuring Samajam Dashboard for a new term or academic year.",
    sections: [
      {
        heading: "1. Configure Admin & Association Settings",
        body: "Open Admin → Settings to set the association name, academic year, default meeting time, and cycle start Tuesday.",
        bullets: [
          "Verify ADMIN_EMAIL in .env.local matches the Main Admin's Google account.",
          "Set the rotation order for Haritha, Neela, Surya, and Aruna.",
          "Add public holidays so Tuesday schedule generation skips them automatically.",
        ],
      },
      {
        heading: "2. Register Team Leaders & Students",
        body: "Add up to 3 leaders per team in Users & Leaders (using their exact Google emails), then add or bulk-import students into their assigned teams.",
        code: `-- Verify leaders are linked to valid teams
SELECT l.name, l.email, t.name AS team_name
FROM public.team_leaders l
JOIN public.teams t ON t.id = l.team_id
ORDER BY t.rotation_order;`,
        tip: "Students do not require email addresses—only Admission No, Name, Class, and Team.",
      },
      {
        heading: "3. Generate the Tuesday Rotation",
        body: "In Admin → Calendar, use Generate Schedule to populate upcoming Tuesday slots following the 2 General → 1 Team cycle.",
      },
    ],
    relatedHref: "/admin/settings",
    relatedLabel: "Open Admin Settings",
  },
  {
    id: "team-auth",
    group: "Teams & Auth",
    title: "Leader Authentication & Permissions",
    subtitle: "How Google OAuth & team boundaries work",
    readTime: "5 min read",
    intro:
      "Samajam enforces strict server-side authorization on every API route and layout using resolveUserRole() so team leaders only ever modify their own team's data.",
    sections: [
      {
        heading: "Email matching on sign-in",
        body: "When a user completes Google OAuth, the server checks ADMIN_EMAIL first, then looks up their lowercase email in public.team_leaders.",
        bullets: [
          "Unrecognized Google accounts are redirected to /login?error=unauthorized_account.",
          "Team Leaders are locked to their assigned team_id across /api/students, /api/team/settings, /api/todos, and /api/programmes.",
          "Admins have full access across all teams and developer routes.",
        ],
      },
      {
        heading: "Strict API route enforcement",
        body: "Even if a client attempts a direct API request for another team's ID, the backend returns 403 Forbidden.",
        code: `// Server-side guard pattern used in API routes
const resolved = await resolveUserRole(supabase, user.email);
if (resolved.kind === "leader" && targetTeamId !== resolved.leader.teamId) {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}`,
      },
    ],
    relatedHref: "/admin/users",
    relatedLabel: "Manage Users & Leaders",
  },
  {
    id: "organizing-teams",
    group: "Teams & Auth",
    title: "Organizing Teams & Settings",
    subtitle: "4 Houses, mottoes & attendance targets",
    readTime: "4 min read",
    intro:
      "Each house has its own UUID, color identity, rotation slot, motto, venue, and attendance target stored in public.teams and public.team_settings.",
    sections: [
      {
        heading: "Per-team preferences & sync",
        body: "Leaders can customize their team motto, meeting time, venue, target attendance percentage, and reminder toggles from Team Portal → Settings.",
        bullets: [
          "Saving Team Settings upserts public.team_settings and syncs motto, target_attendance_pct, and default_venue back to public.teams.",
          "React Query caches settings per teamId with optimistic updates and background refetching.",
        ],
      },
    ],
    relatedHref: "/admin/teams",
    relatedLabel: "View All Teams",
  },
  {
    id: "rotation-cycle",
    group: "Calendar & Programmes",
    title: "Tuesday Rotation Cycle",
    subtitle: "2 General Samajam → 1 Team schedule",
    readTime: "5 min read",
    intro:
      "The master calendar follows a configurable 2 General Samajam → 1 Team rotation across Tuesdays, with automatic shift previews when a session is postponed or cancelled.",
    sections: [
      {
        heading: "View-only vs editable calendar access",
        body: "Team Leaders can view the full Tuesday rotation calendar (including General Samajam and other teams' slots) in both List and Month views so they can plan ahead, while only Main Admin can edit the master schedule.",
        bullets: [
          "Your team's own slots are highlighted in emerald with an Open detail → action.",
          "Other teams' and General slots open in View-only mode.",
        ],
      },
    ],
    relatedHref: "/admin/calendar",
    relatedLabel: "Open Calendar",
  },
  {
    id: "programmes-roles",
    group: "Calendar & Programmes",
    title: "Programmes & Stage Roles",
    subtitle: "Strict team-owned programme editing",
    readTime: "5 min read",
    intro:
      "Each Tuesday programme has its own workspace with Overview, Attendance, Lists (stage roles), Todos, and Settings.",
    sections: [
      {
        heading: "Strict ownership rules",
        body: "Only the owning team's leaders (or Main Admin) can assign/remove stage roles, edit Leader notes, toggle reminder settings, or update programme attendance.",
        bullets: [
          "Calendar events (cal-seed-*) automatically resolve to their matching programme (prg-seed-*) by ID, sequence number, or date + title.",
          "Non-owning teams see a View-only lock state with all mutation buttons disabled.",
        ],
      },
    ],
    relatedHref: "/admin/programmes",
    relatedLabel: "Open Programmes",
  },
  {
    id: "general-todos",
    group: "Todos & Sync",
    title: "General & Team Todos",
    subtitle: "Per-team General tasks & subtasks",
    readTime: "5 min read",
    intro:
      "General is a Task Category alongside Team Prep, Posters & Media, Attendance, Stage & Logistics, and Admin & Cycle.",
    sections: [
      {
        heading: "Automatic per-team fan-out",
        body: "When Main Admin creates a General category task, POST /api/todos creates one independent task row (and subtasks) for every active team so each house can edit and complete its own checklist freely.",
        code: `POST /api/todos
{
  "title": "Finalize Term 2 Tuesday Poster Pack",
  "category": "general",
  "priority": "high",
  "subtasks": ["Verify team poster copy", "Approve bilingual layout"]
}`,
        tip: "In Admin Todos, duplicate General tasks collapse into one card under All Teams; filter by Category → General to inspect each team's progress.",
      },
    ],
    relatedHref: "/admin/todos",
    relatedLabel: "Open Tasks & Todos",
  },
  {
    id: "realtime-sync",
    group: "Todos & Sync",
    title: "Realtime Sync & Caching",
    subtitle: "Live updates without page reloads",
    readTime: "4 min read",
    intro:
      "React Query deduplicates requests and caches data in memory while RealtimeSyncBridge subscribes to Supabase postgres_changes across all core tables.",
    sections: [
      {
        heading: "How zero-refresh updates work",
        body: "Whenever any row is inserted, updated, or deleted in Postgres, RealtimeSyncBridge debounces the burst (120ms) and invalidates only the matching React Query keys.",
        bullets: [
          "Active views refetch in the background without flashing loading skeletons.",
          "Optimistic updates keep checkboxes, student edits, and settings toggles feeling instant.",
        ],
      },
    ],
  },
  {
    id: "mcp-database",
    group: "Developer & MCP",
    title: "MCP & Live Database Explorer",
    subtitle: "Schema connections, read-only rows & AI clients",
    readTime: "6 min read",
    intro:
      "Use the Developer section in the sidebar to inspect live Postgres tables, trace foreign-key relationships, and connect 6 AI clients via MCP.",
    sections: [
      {
        heading: "Three built-in developer workspaces",
        body: "All developer routes are protected by isAdminEmail() and read live Postgres metadata.",
        bullets: [
          "Developer → Database: Read-only catalog explorer for up to 50 live rows per table, column definitions, and storage metrics.",
          "Developer → Connection: Interactive, draggable schema graph with animated foreign-key flow lines and zoom/fit controls.",
          "Developer → MCP: Setup guides, live prompt demos, and copyable configs for Antigravity, Cursor, Kimi, ChatGPT, Gemini, and Claude.",
        ],
        code: `# Add Samajam Supabase MCP to Claude Code
claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=toldjajioamkbtjtsunl"`,
      },
    ],
    relatedHref: "/admin/mcp",
    relatedLabel: "Open MCP Integrations",
  },
];
