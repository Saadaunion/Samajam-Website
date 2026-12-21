/**
 * Kuttikal Samajam – Build Progress & Todo Registry
 * --------------------------------------------------
 * Every requirement analyzed from Systemrequirment.md lives here.
 *
 * HOW TO TICK OFF AN ITEM IN CODE:
 * After implementing a feature or page, find its item below in `TODO_ITEMS`
 * and change `done: false` -> `done: true`.
 * The Todo Progress UI at `/` reads directly from this file so the progress bar,
 * roadmap milestones, and section counts stay strictly synced with the codebase.
 */

export type TodoCategory =
  | "setup"
  | "auth"
  | "admin"
  | "calendar"
  | "leader"
  | "student"
  | "analytics"
  | "poster"
  | "database";

export type TodoRole =
  | "Setup"
  | "Main Admin"
  | "Team Leader"
  | "Student"
  | "Backend";

export interface TodoSection {
  id: string;
  title: string;
  subtitle: string;
  roadmapStep: number;
  category: TodoCategory;
}

export interface TodoItem {
  id: string;
  title: string;
  description: string;
  sectionId: string;
  role: TodoRole;
  roadmapStep: number;
  done: boolean;
}

export interface RoadmapMilestone {
  step: number;
  title: string;
}

export interface OpenQuestion {
  id: number;
  question: string;
  currentDefault: string;
}

export const ROADMAP_MILESTONES: RoadmapMilestone[] = [
  { step: 1, title: "Auth & Roles" },
  { step: 2, title: "Students & Teams (Admin)" },
  { step: 3, title: "Calendar, Edit & Shift" },
  { step: 4, title: "Attendance (Team Leader)" },
  { step: 5, title: "Roles, Topics & Student Profile" },
  { step: 6, title: "Team Dashboards & Analytics" },
  { step: 7, title: "Poster Generator" },
];

export const TODO_SECTIONS: TodoSection[] = [
  {
    id: "setup",
    title: "Project Setup & Progress Tracker",
    subtitle: "Core Next.js + Tailwind foundation, progress board, and Supabase backend connection.",
    roadmapStep: 1,
    category: "setup",
  },
  {
    id: "auth",
    title: "Authentication & Role Access",
    subtitle: "Email login for Main Admins and Team Leaders with Supabase Row Level Security.",
    roadmapStep: 1,
    category: "auth",
  },
  {
    id: "admin-core",
    title: "Main Admin — Overview, Students & Teams",
    subtitle: "Admin overview, student CRUD & CSV import (no email needed), team creation, and 3 leaders per team.",
    roadmapStep: 2,
    category: "admin",
  },
  {
    id: "calendar",
    title: "Tuesday Calendar & Shift Engine",
    subtitle: "Auto-generated 2-General + 1-Team Tuesday cycle, holiday postponements, special slots, and shift preview.",
    roadmapStep: 3,
    category: "calendar",
  },
  {
    id: "attendance",
    title: "Attendance Tracking & Reports",
    subtitle: "Team-scoped attendance marking for Team Leaders and filterable CSV reports for Main Admin.",
    roadmapStep: 4,
    category: "leader",
  },
  {
    id: "roles-profiles",
    title: "Programme Roles, Topics & Student Profile",
    subtitle: "Programme detail assignments, leader role/topic setup, and simple read-only Student Profiles.",
    roadmapStep: 5,
    category: "student",
  },
  {
    id: "analytics",
    title: "Team Dashboards & Analytics",
    subtitle: "Attendance trends, programmes handled, and top participants for both Admins and Team Leaders.",
    roadmapStep: 6,
    category: "analytics",
  },
  {
    id: "poster",
    title: "Weekly Poster Templates & Generator",
    subtitle: "Pre-filled editable poster forms per programme type, template upload, and PNG/PDF export.",
    roadmapStep: 7,
    category: "poster",
  },
  {
    id: "database",
    title: "Supabase PostgreSQL Schema",
    subtitle: "Proposed relational tables and Row Level Security policies from Section 7.",
    roadmapStep: 1,
    category: "database",
  },
];

export const TODO_ITEMS: TodoItem[] = [
  // Setup & Progress Tracker
  {
    id: "SETUP-01",
    title: "Install Next.js & Tailwind CSS",
    description:
      "Bootstrap Next.js App Router with TypeScript, ESLint, and Tailwind CSS v4 inside the project folder.",
    sectionId: "setup",
    role: "Setup",
    roadmapStep: 1,
    done: true,
  },
  {
    id: "SETUP-02",
    title: "Todo & Build Progress Tracker UI",
    description:
      "Create this single-page progress dashboard backed by code-controlled ticks in lib/todo-data.ts.",
    sectionId: "setup",
    role: "Setup",
    roadmapStep: 1,
    done: true,
  },
  {
    id: "SETUP-03",
    title: "Supabase Project, Auth & RLS Setup",
    description:
      "Configure Supabase client, environment variables, auth session handling, and team-scoped Row Level Security.",
    sectionId: "setup",
    role: "Backend",
    roadmapStep: 1,
    done: false,
  },

  // Auth & Roles (Roadmap 1)
  {
    id: "AUTH-01",
    title: "Email Login Integration (Supabase Auth)",
    description:
      "Support email-based sign-in for Main Admins and Team Leaders (students do not require login credentials).",
    sectionId: "auth",
    role: "Backend",
    roadmapStep: 1,
    done: false,
  },
  {
    id: "AUTH-02",
    title: "Admin Page 1: Login UI (/login)",
    description:
      "Build the Login page with semantic email/password fields, password visibility toggle, and error feedback.",
    sectionId: "auth",
    role: "Main Admin",
    roadmapStep: 1,
    done: true,
  },
  {
    id: "AUTH-03",
    title: "Role-Based Access & Team Scoping",
    description:
      "Enforce role checks so Main Admins access the full dashboard while Team Leaders only see their own team's data.",
    sectionId: "auth",
    role: "Backend",
    roadmapStep: 1,
    done: false,
  },

  // Main Admin — Overview, Students & Teams (Roadmap 2)
  {
    id: "ADM-01",
    title: "Admin Page 2: Overview Dashboard (/admin)",
    description:
      "Show the upcoming Tuesday programme, overall attendance stats, team comparison cards, and recent activity at /admin.",
    sectionId: "admin-core",
    role: "Main Admin",
    roadmapStep: 2,
    done: true,
  },
  {
    id: "ADM-02",
    title: "Admin Page 3: Students Management (/admin/students)",
    description:
      "List, search, filter by class/team, add/edit (Name, Admission Number, Class — no email), and deactivate students at /admin/students.",
    sectionId: "admin-core",
    role: "Main Admin",
    roadmapStep: 2,
    done: true,
  },
  {
    id: "ADM-03",
    title: "Bulk Student CSV Import",
    description:
      "Upload or paste CSV rows with validation preview to bulk import student names, admission numbers, classes, and teams.",
    sectionId: "admin-core",
    role: "Main Admin",
    roadmapStep: 2,
    done: true,
  },
  {
    id: "ADM-04",
    title: "Admin Page 5: Teams Management (/admin/teams)",
    description:
      "Create and edit teams, set team rotation order, and assign students to teams at /admin/teams.",
    sectionId: "admin-core",
    role: "Main Admin",
    roadmapStep: 2,
    done: true,
  },
  {
    id: "ADM-05",
    title: "Assign 3 Team Leaders per Team",
    description:
      "Assign 3 Team Leaders to each team and require an email address for every leader account.",
    sectionId: "admin-core",
    role: "Main Admin",
    roadmapStep: 2,
    done: true,
  },
  {
    id: "ADM-06",
    title: "Admin Page 10: Users & Leaders (/admin/users)",
    description:
      "Manage Main Admin and Team Leader accounts, update team assignments, and reset account access.",
    sectionId: "admin-core",
    role: "Main Admin",
    roadmapStep: 2,
    done: true,
  },

  // Calendar & Shift Engine (Roadmap 3)
  {
    id: "CAL-01",
    title: "Admin Page 7: Calendar (Month & List Views) (/admin/calendar)",
    description:
      "Display every Tuesday programme slot in both Month grid view and sequential List view at /admin/calendar.",
    sectionId: "calendar",
    role: "Main Admin",
    roadmapStep: 3,
    done: true,
  },
  {
    id: "CAL-02",
    title: "Default Cycle Schedule Generator",
    description:
      "Auto-generate Tuesdays in a configurable cycle (default: 2 General Group Samajam weeks, then 1 rotating Team programme).",
    sectionId: "calendar",
    role: "Main Admin",
    roadmapStep: 3,
    done: true,
  },
  {
    id: "CAL-03",
    title: "Slot Edit & Continue Rotation Option",
    description:
      "Change a specific Tuesday's type or team with an optional 'continue rotation from here' recalculation.",
    sectionId: "calendar",
    role: "Main Admin",
    roadmapStep: 3,
    done: true,
  },
  {
    id: "CAL-04",
    title: "Postpone / Cancel Holiday Shift Rule",
    description:
      "When a Tuesday is postponed/cancelled, move its programme to the next Tuesday and shift all later programmes +1 week.",
    sectionId: "calendar",
    role: "Main Admin",
    roadmapStep: 3,
    done: true,
  },
  {
    id: "CAL-05",
    title: "Insert Special Programme Shift Rule",
    description:
      "Insert a special programme on a chosen Tuesday and shift the displaced and all subsequent programmes forward preserving team order.",
    sectionId: "calendar",
    role: "Main Admin",
    roadmapStep: 3,
    done: true,
  },
  {
    id: "CAL-06",
    title: "Shift Preview Modal & Linked Data Preservation",
    description:
      "Preview old vs. new dates before saving, ensuring attendance lists, assigned roles, and posters follow each shifted programme.",
    sectionId: "calendar",
    role: "Main Admin",
    roadmapStep: 3,
    done: true,
  },
  {
    id: "CAL-07",
    title: "Admin Page 12: Settings (/admin/settings)",
    description:
      "Configure calendar cycle rules, team rotation order, Tuesday holidays, academic year, and role/topic presets at /admin/settings.",
    sectionId: "calendar",
    role: "Main Admin",
    roadmapStep: 3,
    done: true,
  },

  // Attendance (Roadmap 4)
  {
    id: "LDR-01",
    title: "Team Leader Page 2: Mark Attendance (/team-admin/attendance)",
    description:
      "Allow Team Leaders to mark Present/Absent attendance quickly for students belonging to their own team.",
    sectionId: "attendance",
    role: "Team Leader",
    roadmapStep: 4,
    done: true,
  },
  {
    id: "ADM-07",
    title: "Admin Page 9: Attendance Quick Review & CSV Export (/admin/attendance)",
    description:
      "Filter attendance reports by date, team, or student and export the filtered report as CSV.",
    sectionId: "attendance",
    role: "Main Admin",
    roadmapStep: 4,
    done: true,
  },

  // Programme Roles, Topics & Student Profile (Roadmap 5)
  {
    id: "PRG-01",
    title: "Admin Page 8: Programme Detail (/admin/programmes)",
    description:
      "View and manage programme type, team, topic, role assignments (inaugurator, chair, anchor, setup, speakers), attendance, and poster.",
    sectionId: "roles-profiles",
    role: "Main Admin",
    roadmapStep: 5,
    done: true,
  },
  {
    id: "LDR-02",
    title: "Team Leader Page 3: Programme Roles & Topics (/team-admin/calendar)",
    description:
      "Assign team students to programme roles and speech topics for their team's Tuesday programme.",
    sectionId: "roles-profiles",
    role: "Team Leader",
    roadmapStep: 5,
    done: true,
  },
  {
    id: "STU-01",
    title: "Admin Page 4: Student Profile (/admin/students/[studentId])",
    description:
      "Display student info, attendance count & %, participation history, speech topics spoken on, roles held, and a simple analytics summary.",
    sectionId: "roles-profiles",
    role: "Student",
    roadmapStep: 5,
    done: true,
  },

  // Team Dashboards & Analytics (Roadmap 6)
  {
    id: "ANL-01",
    title: "Admin Page 6: Analytics & Reports Dashboard (/admin/analytics)",
    description:
      "Show per-team attendance trends, programmes handled, team leaders, roster, and top participating students.",
    sectionId: "analytics",
    role: "Main Admin",
    roadmapStep: 6,
    done: true,
  },
  {
    id: "LDR-03",
    title: "Team Leader Page 1: My Team Dashboard (/team-admin)",
    description:
      "Provide Team Leaders with their own team's analytics, upcoming programme status, and quick navigation.",
    sectionId: "analytics",
    role: "Team Leader",
    roadmapStep: 6,
    done: true,
  },

  // Poster Generator & Templates (Roadmap 7)
  {
    id: "PST-01",
    title: "Admin Page 11: Poster Templates (/admin/poster-templates)",
    description:
      "Configure default poster input fields per programme type (speech, anchoring, team, general) and upload background templates.",
    sectionId: "poster",
    role: "Main Admin",
    roadmapStep: 7,
    done: true,
  },
  {
    id: "PST-02",
    title: "Team Leader Page 4: Poster Generator Form & Live Preview (/admin/posters)",
    description:
      "Pre-fill date, programme name, inaugurator, chair, anchor, speech topic, and speakers from calendar/roles with inline editing.",
    sectionId: "poster",
    role: "Team Leader",
    roadmapStep: 7,
    done: true,
  },
  {
    id: "PST-03",
    title: "Poster PNG & PDF Export (HTML/Canvas)",
    description:
      "Render the edited poster template cleanly via HTML/Canvas into a downloadable PNG image and printable PDF.",
    sectionId: "poster",
    role: "Team Leader",
    roadmapStep: 7,
    done: true,
  },

  // Database Schema (Section 7)
  {
    id: "DB-01",
    title: "Core Identity & Roster Tables",
    description:
      "Create Supabase PostgreSQL tables for profiles (admin/leader), teams (rotation_order), team_leaders (3 per team), and students.",
    sectionId: "database",
    role: "Backend",
    roadmapStep: 1,
    done: false,
  },
  {
    id: "DB-02",
    title: "Programme, Attendance & Poster Tables",
    description:
      "Create Supabase PostgreSQL tables for events (sequence_no, status), attendance, participation, and poster_templates.",
    sectionId: "database",
    role: "Backend",
    roadmapStep: 3,
    done: false,
  },
];

export const OPEN_QUESTIONS: OpenQuestion[] = [
  {
    id: 1,
    question: 'Is the cycle "2 general Tuesdays, then 1 team Tuesday" correct?',
    currentDefault: "Default set to 2 General + 1 Team (configurable in Settings)",
  },
  {
    id: 2,
    question: "How many teams and students per team?",
    currentDefault: "Supports dynamic team count and roster sizes",
  },
  {
    id: 3,
    question: "Do students need their own login, or is a profile viewed by admin/leader enough?",
    currentDefault: "Read-only profile viewed by Admin/Leader (no student email/login)",
  },
  {
    id: 4,
    question: "Leader login: email + password, magic link, or Google?",
    currentDefault: "Email login via Supabase Auth",
  },
  {
    id: 5,
    question: "Poster language: Malayalam only?",
    currentDefault: "Full Unicode support for Malayalam & English fields",
  },
];
