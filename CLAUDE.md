# SAR Logistics Dashboard

Freight forwarding analytics dashboard for SAR Transport. Take-home assignment for AI Product Engineer Intern role.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS v4
- shadcn/ui (new-york style, custom light theme in globals.css) + Recharts (via shadcn chart)
- Supabase (Postgres + RLS) for persistence
- react-simple-maps for trade lane visualization
- @hello-pangea/dnd for CRM drag-and-drop
- Zod for validation, date-fns for dates

## Project Structure

src/
  app/              # Next.js App Router pages (server components by default)
    (dashboard)/     # Dashboard (/) - KPIs, filters, trade lane map, charts, loading skeleton
    report/          # Data Quality Report (Part B)
    enquiries/       # Enquiry Tracker CRM (Part C) - pipeline board and table view
    ai-log/          # AI prompts and caught mistakes (static)
  components/
    dashboard/       # KPI cards, charts, filters, trade lane map
    report/          # Issues table, date deep dive, impact summary
    enquiries/       # Pipeline board, table, new/edit form
    layout/          # Sidebar navigation, page header and width
  lib/
    cleaning/        # Data cleaning pipeline (10 issues, pure functions)
    supabase/        # client.ts (browser), public.ts (cookie-free server reads)
    queries.ts       # Server-side Supabase query functions
    enquiry-actions.ts # Browser-side enquiry reads and writes
    aggregations.ts  # Pure KPI/chart calculations (server and browser)
    filters.ts       # Dashboard filter types and filtering
    report-data.ts   # Report figures recalculated from data/dataset.xlsx (server only)
    constants.ts     # Exchange rates, zone-branch map, port coordinates
    formatters.ts    # Indian currency (Cr/L), percentage, number formatting
    types.ts         # Shipment, Enquiry, CleaningLogEntry interfaces
scripts/
  seed.ts            # Parses XLSX, runs cleaning pipeline, inserts into Supabase
  verify-cleaning.ts # Validates cleaning output numbers
  seed-enquiries.ts  # Replaces enquiries with 15 samples
data/
  dataset.xlsx       # Source dataset (NOT in public/ - keep it here)
supabase/
  migrations/        # shipments, enquiries, cleaning_log, enquiry stages/sources

## Commands

npm run dev          # Start dev server (reads from hosted Supabase)
npm run build        # Production build (must pass before committing)
npm run lint         # ESLint
npx tsc --noEmit     # Type check
npx tsx scripts/seed.ts           # Seed Supabase (needs SUPABASE_SERVICE_ROLE_KEY)
npx tsx scripts/seed-enquiries.ts # Reset enquiries to sample data (deletes existing ones)
npx tsx scripts/verify-cleaning.ts # Verify cleaning pipeline numbers

## Key Numbers (verify after any data change)

- 1,530 raw rows -> 1,500 after dedup (30 exact duplicates removed)
- 1,385 non-cancelled shipments (115 cancelled)
- Total revenue (non-cancelled): ₹36,15,26,656.30 (₹36.15 Cr)
- Total cost: ₹31,01,82,182.27
- Gross profit: ₹5,13,44,474.03 (14.20% GP margin)

## Data Cleaning (10 Issues - Order Matters)

1. DATE FORMAT SWAP (Critical): Excel read some dd/mm dates as mm/dd. Swap a serial date back only if its stored day is a month the column covers (booking 9-11, invoice and payment 9-12); other serials are genuine.
2. DUPLICATES: 30 job_nos appear twice. Remove second copy.
3. SALESPERSON NAMES: Normalize variants ("Rahul  Sharma" -> "Rahul Sharma", "Priya N" -> "Priya Nair").
4. ZONE MISASSIGNMENT: 6 Pune rows tagged 'North' corrected to 'West' (7 in source, 1 removed as duplicate first).
5. CURRENCY: USD (83.50) and AED (22.73) converted to INR.
6. CANCELLED: 115 cancelled jobs flagged, excluded from KPI calculations.
7. NEGATIVE MARGIN: 20 jobs where revenue < cost, flagged but kept.
8. DELIVERED WITHOUT INVOICE: 18 delivered jobs missing invoice_date, flagged.
9. IN-TRANSIT WITH PAYMENT: 70 in-transit rows with payment_date, flagged.
10. DATE LOGIC: After fix #1, only 10 date-order violations remain (from 575).

## Conventions

- Server Components by default. Use "use client" only when needed (interactivity, hooks).
- The dashboard fetches all non-cancelled shipments once; dashboard-view.tsx filters them in the browser.
- Server data fetching goes through src/lib/queries.ts using the cookie-free public client, so / and /report are pre-rendered and revalidate hourly. After re-seeding, redeploy or wait an hour.
- Colors come from CSS variables in globals.css (including --chart-1 to --chart-6); don't hard-code hex in components.
- Every page uses PageHeader and PageMain from components/layout/page-shell.tsx. The enquiries page is the exception: it reads and writes from the browser through src/lib/enquiry-actions.ts.
- Enquiry stages and sources are defined in types.ts and must match the CHECK constraints (migration 004).
- Supabase returns max 1,000 rows per request - queries must paginate.
- Indian number formatting: use formatIndianCurrency() from formatters.ts.
- Cancelled shipments (status = 'Cancelled') excluded from all dashboard KPIs and charts.
- The dataset.xlsx must stay in data/, never in public/.
- Lint, type-check and build must all pass before committing.
- Do not modify the cleaning pipeline without re-running verify-cleaning.ts.

## Supabase

- Project: sar-logistics (hosted, not local Docker)
- Migrations pushed with: npx supabase db push --remote
- Seed uses SUPABASE_SERVICE_ROLE_KEY (never the anon key for writes)
- RLS is enabled: shipments and cleaning_log are read-only public, enquiries allow all ops
- .env.local has NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

## Do Not

- Do not put secrets or Supabase keys in this file
- Do not move dataset.xlsx back to public/
- Do not change cleaning pipeline logic without verifying numbers match
- Do not use localStorage for data persistence - everything goes through Supabase
- Do not install xlsx from npm (vulnerable 0.18.5) - we use 0.20.3 from SheetJS CDN
