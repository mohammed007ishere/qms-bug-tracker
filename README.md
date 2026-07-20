# QMS Bug Tracker

A lightweight quality management system for tracking bugs across multiple systems/products. Built with Next.js (App Router) and SQLite.

## Features

- Register multiple systems/products and track bugs per system
- Bug fields: severity, priority, status, steps to reproduce, expected/actual result, reporter, assignee, root cause, corrective action
- Status workflow: `open → in_progress → in_review → resolved/closed`, with `reopened` support
- Full audit trail per bug (every status change and note is logged with a timestamp)
- Dashboard with counts by status, severity, and system
- Filterable bug list (status, severity, system, search)
- REST API (`/api/systems`, `/api/bugs`, `/api/bugs/[id]`) for programmatic access

## Stack

- Next.js 16 (App Router, Server Actions, Turbopack)
- SQLite via `better-sqlite3`
- Tailwind CSS
- Zod for validation

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The SQLite database is created automatically at `data/qms.db` on first run (this file is gitignored).

## Production

```bash
npm run build
npm start
```

## Data model

- `systems` — the systems/products being tracked
- `bugs` — bug reports, linked to a system
- `bug_events` — audit trail of status changes and notes for every bug
