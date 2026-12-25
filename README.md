# LIFEO

**Live App:** [https://lifeo-self.vercel.app/](https://lifeo-self.vercel.app/)

**LIFEO** is a local-first personal life operating system that brings together daily planning, goal tracking, personal wellbeing, and RPG-style progression — with a clean, focused daily checklist at its center.

---

## Why I Created LIFEO

Most productivity and todo apps feel either too generic, too cluttered, or too rigid for real student and developer life. I wanted a single place that actually helps me stay consistent with:

- College schedules, deadlines, and everyday tasks
- Long-term learning goals and personal development projects
- Supporting goals like applications, portfolios, and skill-building
- Health, recovery, and wellbeing — without turning life into a spreadsheet

I built **LIFEO** so managing real life feels like progressing through your own game: simple daily actions, clear milestones, honest accountability, and steady XP progression — all running **locally in your browser** with zero cloud lock-in or paid APIs.

---

## Key Features

- **Focused Daily Checklist (Home)** — Manage pending and completed tasks directly from Home with Quick Add, edit, postpone, delete, and smooth completion animations.
- **RPG XP & Level Progression** — Earn **1 XP per completed task** (idempotent — never double-awarded, never lost on missed days) with configurable level thresholds (`15, +20, +25, +30...`) and unlockable achievements.
- **Main Goals & Side Quests** — Separate big long-term ambitions (**Main Goals**) from smaller supporting objectives (**Side Quests**), complete with milestones, progress bars, and pause/archive controls.
- **Automatic Categorisation & Activity Feedback** — Items are automatically organised into `DAILY QUESTS`, `MAIN GOALS`, or `SIDE QUESTS`, with clear `Newly added` and `Updated` toast notifications and temporary `NEW` badges.
- **Conversational Setup & Edit My Plan** — An offline deterministic command interface to set up or update routines, tasks, and goals with review-before-commit confirmation.
- **Date-Controlled Planner** — Navigate yesterday, today, tomorrow, or any past/future date with a 7-day strip and expandable month calendar.
- **Unified Progress Centre** — One interactive chart view (powered by Recharts) across 8 selectable metrics, metric comparisons, and Daily/Weekly/Monthly/Yearly/Custom ranges using only real stored data.
- **Private Wellbeing Journal** — Optional self-reported check-ins kept strictly separate from verified medical records. No medical scores, diagnoses, or hormone estimates are ever generated.
- **Local-First & Offline Ready** — Stored in browser IndexedDB with full JSON backup export/restore and PWA support.

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **Framer Motion** (animations & micro-interactions)
- **Recharts** (interactive analytics)
- **IndexedDB** (local-first persistence)
- **Vitest** (unit tests)
- **Vercel** (live hosting)

---

## Run Locally

```bash
git clone https://github.com/AdityaSinha-UG/LIFEO.git
cd LIFEO
npm install
npm run dev
```

## Build & Verify

```bash
npm run typecheck
npm test
npm run build
```

---

## Privacy Note

LIFEO has no backend database, no required account login, and no paid external API. All user data stays locally on your device/browser. Use **Profile & Settings → Export Backup (JSON)** to save or transfer your data anytime.
