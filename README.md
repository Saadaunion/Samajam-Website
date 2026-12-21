# Kuttikal Samajam Dashboard

A full-stack management portal for **Kuttikal Samajam** built with **Next.js 16.5 (App Router & Turbopack)**, **React 19**, **Tailwind CSS v4**, **TanStack React Query**, and **Supabase** (Auth, Postgres, and Storage).

It powers both the **Main Admin Dashboard** (`/admin`) and the **Team Leader Portal** (`/team`) for managing weekly Tuesday Samajam programmes, rotating house teams, student rosters, attendance, todos, analytics, and official programme posters.

---

## Key Features

### Main Admin Portal (`/admin`)
- **Overview (`/admin`)**: Live Samajam metrics, Attendance & Participation Forecast, Cycle Goal Progress, Weekly Attendance Overview, and rotating team cards.
- **Students (`/admin/students` & `/admin/students/[studentId]`)**:
  - Single & Bulk CSV student import with duplicate detection and photo upload (`avatars` Supabase Storage bucket).
  - Dynamic student detail pages with live attendance ledger, admin attendance override confirmation modal, stage role history, and profile editing.
- **Teams (`/admin/teams` & `/admin/teams/[teamId]`)**: Create/edit rotating teams with custom colors, manage team leaders, and inspect team-level programmes, attendance, members, todos, and settings.
- **Tuesday Rotation Calendar (`/admin/calendar`)**: Automated Tuesday slot scheduling (`2 General → 4 Team Rotation → Repeat` or custom rotation order) with live programme links.
- **Programmes (`/admin/programmes` & `/admin/programmes/[programmeId]`)**: Stage role assignments (`Qira'ath`, `Welcome Speech`, `Inaugurator`, `Anchor`, `Reviewer`, `Orators`, `Motivator`, `Q-Talk`, `Debaters`, `Singers`), attendance, lists, todos, and settings.
- **Official Poster Generator (`/admin/posters` & `/admin/poster-templates`)**:
  - Uses the official 4:5 Samajam maroon programme sheet (`/posters/programme.png`, `2048 × 2560` px).
  - Auto-prefills assigned students from Team Admin programme roles, switches between teams, prompts a confirmation dialog before overriding pre-filled roles, supports multi-column overflow (`13` Orators/col, `4` Singers/col), and exports high-res PNGs (single team or all teams) and printable PDFs.
- **Attendance & Analytics (`/admin/attendance`, `/admin/analytics`)**: Live session attendance marking, Samajam Activity multi-team trend chart, Participation Mix, Team Performance Comparison, and CSV report exports.
- **Todos & Subtasks (`/admin/todos`)**: Team-scoped and General category todos with interactive subtasks.
- **Developer & Support (`/admin/connection`, `/admin/database`, `/admin/mcp`, `/admin/support`)**:
  - Interactive Postgres Schema Connections visualizer.
  - Live Database Explorer with sample data inspection, CSV export, and protected row/table/all-table deletion (`Delete Table Data` confirmation).
  - Samajam MCP setup guides for Antigravity, Cursor, Kimi, ChatGPT, Gemini, and Claude.

### Team Leader Portal (`/team`)
- Scoped automatically to the signed-in leader's assigned team (`team_leaders.email`).
- Dedicated views for team overview, student roster (with photo upload), Tuesday attendance marking, team programmes & stage role assignments, todos, and team settings.

---

## Tech Stack

- **Framework**: Next.js `16.5.0` (App Router, Turbopack, Cache Components)
- **UI**: React `19.3.1`, Tailwind CSS `4.3.3`, Lucide React
- **State & Caching**: TanStack React Query `v5` (auto-caching, deduplication, optimistic updates, background refetching)
- **Backend & Auth**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`) with Google OAuth & Row-Level Security (RLS)

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your Supabase credentials and admin email(s):

```bash
cp .env.local.example .env.local
```

```env
# Supabase project URL and public API keys
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key

# Comma-separated list of Google emails allowed to access /admin
ADMIN_EMAILS=admin@example.com
```

### 3. Supabase Google OAuth Setup

In your Supabase Dashboard (**Authentication → Providers → Google**), configure Google OAuth and add the callback URL:

```text
https://<your-project-ref>.supabase.co/auth/v1/callback
```

- **Main Admin Access**: Granted when the authenticated Google email matches `ADMIN_EMAILS`.
- **Team Leader Access**: Granted when the authenticated Google email matches a record in the `team_leaders` table, scoped strictly to that leader's `team_id`.

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server with Turbopack |
| `npm run build` | Run TypeScript type-checking and build for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint across the repository |
| `npm run dev:vinext` | Start the Vite/vinext Cloudflare Workers dev server (`:3001`) |
| `npm run build:vinext` | Build the Cloudflare Workers bundle (`.cloudflare/output`) |
| `npm run start:vinext` | Preview the built Cloudflare Worker locally |
| `npm run deploy:vinext` | Deploy the app to Cloudflare Workers |

---

## Deploying to Cloudflare Workers

This repository is configured with **vinext** (`vite.config.ts` + `cloudflare.config.ts`) for Cloudflare Workers:

1. Authenticate with Cloudflare:
   ```bash
   npx cf login
   ```
2. Build & preview locally in `workerd`:
   ```bash
   npm run build:vinext
   npm run start:vinext
   ```
3. Set your environment variables and secrets (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `ADMIN_EMAILS`) in **Cloudflare Dashboard → Workers & Pages → Settings → Variables and Secrets** (never hardcode keys in `cloudflare.config.ts`, `wrangler.jsonc`, or `wrangler.toml`), then deploy:
   ```bash
   npm run deploy:vinext
   ```
   Or deploy from your local machine using your gitignored `.env.local` secrets:
   ```bash
   npx cf deploy --secrets-file .env.local
   ```
   For local `workerd` preview (`npm run start:vinext`), copy `.dev.vars.example` to `.dev.vars` (gitignored).

---

## Project Structure

```text
├── app/
│   ├── admin/              # Main Admin pages (overview, students, teams, calendar, posters, analytics, developer)
│   ├── api/                # Route handlers (students, teams, attendance, programmes, calendar, todos, settings, developer)
│   ├── auth/callback/      # Supabase OAuth callback handler
│   ├── login/              # Google Sign-In page
│   └── team/               # Team Leader portal pages
├── components/
│   ├── admin/              # Admin UI components grouped by domain
│   ├── providers/          # React Query & app providers
│   └── team/               # Team Leader portal components
├── lib/
│   ├── hooks/              # TanStack React Query hooks & optimistic mutations
│   ├── supabase/           # Supabase browser/server clients, auth helpers, storage uploaders, row mappers
│   ├── calendar-engine.ts  # Tuesday rotation & scheduling helpers
│   └── poster-canvas-export.ts # 2048x2560 HTML5 Canvas PNG & PDF poster renderer
└── public/
    ├── icons/              # Provider & UI icons
    └── posters/            # Official programme poster template (programme.png)
```
# Samajam-Website
