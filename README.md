# WallFlex — School Management System

A full-stack school administration and learner information management system built for Zimbabwean primary and secondary schools (ECD, Infant, Junior, Upper Primary, and Forms 1–6).

## Architecture

- **Frontend:** React 18 + TypeScript, Vite 6, Tailwind CSS v4, Radix UI / Shadcn-style primitives, Lucide React, React Router v6, TanStack Query, React Hook Form + Zod, Recharts, `jspdf` + `jspdf-autotable` (PDF), `xlsx` + `papaparse` (Excel/CSV).
- **Backend (PostgreSQL / Supabase):** Complete normalized 33-table schema, strict Row Level Security (RLS), atomic payment/receipt RPC, and USD/ZWG reporting views in [`supabase/migrations/`](./supabase/migrations/).
- **Instant Local Demo Mode:** When `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not set in `.env`, WallFlex runs on a real transactional `localStorage` database pre-seeded with clearly labelled Zimbabwean school demonstration records (`WallFlex Demonstration Academy`, Harare). Every dashboard metric, subject count, USD/ZWG balance, receipt, report, and audit log is computed dynamically from actual records. Demo data can be cleared or reset anytime in **Settings → Backend & Demo Data**.

## Quick Start

```bash
npm install
npm run dev
```

Build & type-check:

```bash
npm run typecheck
npm run build
```

## Connecting Live Supabase PostgreSQL

1. Run `supabase/migrations/001_schema.sql`, `002_rls_and_security.sql`, and `003_functions_and_views.sql` (and optionally `004_seed_demo.sql`) in your Supabase SQL Editor.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Create private Storage buckets `learner-photos` and `learner-documents`.

## Core Financial Rules (USD & ZWG)

- USD and ZWG ledgers are **strictly separated** — balances are never combined automatically.
- Formula: `Outstanding Balance = Previous Balance + New Charges − Payments − Approved Credits`.
- Historical payments are immutable and are never modified when exchange rates change.
