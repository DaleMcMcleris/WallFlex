# WallFlex Supabase Backend Setup

This directory contains the complete PostgreSQL schema, Row Level Security (RLS) policies, atomic RPC functions, reporting views, and optional Zimbabwean school demo seed data.

## Applying Migrations

Using the Supabase CLI against your project:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Or run the migration files in order inside the **Supabase Dashboard → SQL Editor**:

1. `migrations/001_schema.sql` — 33 normalized tables, enums, indexes, and `updated_at` triggers.
2. `migrations/002_rls_and_security.sql` — Role-scoped Row Level Security enforced at the database layer.
3. `migrations/003_functions_and_views.sql` — Separate USD/ZWG fee balance views, subject count views, and `record_payment_atomic` RPC.
4. `migrations/004_seed_demo.sql` — *(Optional)* Clearly labelled demonstration school seed data.

## Storage Buckets

Create two private buckets in Supabase Storage:
- `learner-photos` (profile photographs)
- `learner-documents` (birth certificates, transfer letters, medical records)

## Environment Variables

Copy `.env.example` to `.env` in the project root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

To remove demo data at any time:

```sql
DELETE FROM public.schools WHERE is_demo_data = TRUE;
```
