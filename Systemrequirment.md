# Kuttikal Samajam – Management Dashboard

A web dashboard to manage the **Kuttikal Samajam** (children's association) programmes: students, teams, calendar, attendance, participation records and weekly posters, all in one place.

---

## 1. Roles

| Role | Who | Access |
|---|---|---|
| **Main Admin** | Main organisers | Full dashboard |
| **Team Leader** | 3 leaders per team | Team dashboard |
| **Student** | Children | Simple read-only profile (no dashboard) |

---

## 2. Main Admin

### 2.1 Student management
- Add students one by one or in bulk (CSV import).
- Only the essentials are required:
  - Name
  - Admission number
  - Class
- Students do not need an email.

### 2.2 Team management
- Create teams and assign students to them.
- Each team has **3 team leaders**.
- Leaders **must have an email** (used for login).

### 2.3 Calendar
- Programmes happen **every Tuesday**.
- A **default schedule** is generated automatically in a repeating cycle:
  - 2 consecutive Tuesdays: **General Group Samajam**
  - Next Tuesday: **a Team's main programme** (teams rotate in order)
  - Then the cycle repeats.
- The cycle is configurable (number of general weeks, team rotation order).

#### Editing and the shift rule
Every date is a slot in a sequence. When the admin edits a date, the slots after it adjust automatically:

- **Change a slot's type or team:** only that date changes (option: "continue rotation from here").
- **Postpone / cancel a date (e.g. holiday):** the programme that was planned for that date **moves to the next Tuesday**, and every later programme **shifts forward by one week**.
- **Insert a special programme on a date:** the programme that was originally there **shifts forward**, and all later ones shift with it.
- Team rotation order is preserved after a shift.
- The admin sees a **preview** of what will move and confirms before saving.
- Attendance lists, assigned roles and posters follow the programme to its new date.

### 2.4 Analytics
- **Team dashboards:** view analytics and statistics for every team.
- **Student profiles:** view the profile of any student.

### 2.5 Admin panel pages

| # | Page | Purpose |
|---|---|---|
| 1 | **Login** | Email login for admins and leaders |
| 2 | **Overview** | Upcoming programme, overall attendance, team comparison, recent activity |
| 3 | **Students** | List, search, filter by class/team, add, edit, bulk import, deactivate |
| 4 | **Student Profile** | Attendance, participation, speeches, roles, simple analytics |
| 5 | **Teams** | Create/edit teams, assign students, assign 3 leaders |
| 6 | **Team Dashboard** | Team attendance trend, programmes handled, top participants |
| 7 | **Calendar** | Month/list view, default schedule generation, edit/postpone/insert with shift preview |
| 8 | **Programme Detail** | Type, team, topic, role assignments (inaugurator, chair, anchor, setup, speakers), attendance, poster |
| 9 | **Attendance Reports** | By date, team, student; export CSV |
| 10 | **Users & Leaders** | Manage admin and leader accounts, reset access |
| 11 | **Poster Templates** | Default inputs per programme type, template upload |
| 12 | **Settings** | Calendar cycle rules, holidays, academic year, role/topic lists |

---

## 3. Team Leader

Pages: **My Team Dashboard**, **Mark Attendance**, **Programme Roles & Topics**, **Poster Generator**.

- Mark attendance for students of their team.
- Assign roles and speech topics for their team's programme.
- Generate the weekly poster.

---

## 4. Student Profile (simple)

- Basic info (name, admission number, class, team)
- **Attendance:** days present (count and percentage)
- **Participation:** programmes and topics taken part in
- **Speeches:** topics spoken on
- **Roles held:** inaugurator, chair, anchor, setup, etc.
- A small analytics summary

---

## 5. Poster Generator

A poster is needed for every weekly programme.

- **Default inputs by programme type** (speech, anchoring, etc.), for example: date, programme name, inaugurator, chair, anchor, speech topic and speakers.
- Values are pre-filled from the calendar and role assignments; leaders can edit them.
- **Output:** a clean, downloadable poster (PNG/PDF).
- The final poster design/template will be supplied separately; use a simple placeholder template until then.

---

## 6. Tech Stack

- **Frontend:** React with **Next.js**
- **Backend / Database / Auth:** **Supabase** (PostgreSQL, Supabase Auth, Row Level Security)
- **Poster:** HTML/Canvas rendered to PNG/PDF
- **Hosting:** Vercel (frontend) + Supabase (backend)

Role-based access is enforced with Supabase Row Level Security so leaders only see their own team's data.

---

## 7. Data Model (proposed)

- **profiles:** id, email, role (`admin` / `leader`)
- **students:** id, name, admission_no, class, team_id, active
- **teams:** id, name, rotation_order
- **team_leaders:** team_id, profile_id (3 per team)
- **events:** id, date (Tuesday), type (`general` / `team`), team_id, title, status (`planned` / `done` / `postponed` / `cancelled`), sequence_no
- **attendance:** event_id, student_id, present
- **participation:** event_id, student_id, role, topic
- **poster_templates:** id, programme_type, default_fields, file

---

## 8. Open Questions

1. Is the cycle "2 general Tuesdays, then 1 team Tuesday" correct?
2. How many teams and students per team?
3. Do students need their own login, or is a profile viewed by admin/leader enough?
4. Leader login: email + password, magic link, or Google?
5. Poster language: Malayalam only?

---

## 9. Roadmap

1. Auth and roles
2. Students and teams (Admin)
3. Calendar with default schedule, edit and shift
4. Attendance (Team Leader)
5. Roles, topics and student profile
6. Team dashboards and analytics (Admin)
7. Poster generator
