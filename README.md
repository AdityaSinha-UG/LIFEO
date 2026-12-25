# LIFEO

**LIFEO** is a local-first personal life operating system combining a focused daily checklist, RPG-style quests, XP/level progression, wellbeing journaling, and a unified progress centre.

## Live Demo
Once GitHub Pages is enabled in repository **Settings → Pages → Source: GitHub Actions**, LIFEO deploys automatically to:
- `https://adityasinha-ug.github.io/LIFEO/`

## Run Locally
```bash
npm install
npm run dev
```

## Build & Preview
```bash
npm run build
npm run preview
```

## Tests & Typecheck
```bash
npm run typecheck
npm test
```

## Key Features
- **Local-First Persistence**: All records are stored in browser IndexedDB with JSON backup export and restore.
- **Focused Daily Checklist**: Manage pending and completed tasks directly on Home, with inline Quick Add, edit, postpone, delete, and idempotent `+1 XP` completion awards.
- **Main Goals & Side Quests**: Milestone tracking, progress bars, pause/archive/resume, and automatic categorisation (`DAILY QUESTS`, `MAIN GOALS`, `SIDE QUESTS`).
- **Conversational Action Parser**: Offline deterministic setup and **Edit My Plan** interface with explicit review/confirmation before applying changes.
- **Unified Progress Centre**: Single interactive Recharts view across 8 metrics with comparison overlay and Daily/Weekly/Monthly/Yearly/Custom ranges.
- **Private Wellbeing Journal**: Separate self-reported check-ins and verified medical records (never infers diagnoses or hormone levels).
- **PWA Support**: Works offline with a web app manifest and service worker.
