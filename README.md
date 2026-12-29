# SAR Logistics Dashboard

Freight forwarding analytics, data quality reporting and an enquiry CRM for SAR Transport, built as a take-home assignment for an AI Product Engineer Intern role.

**Live URL:** https://sar-logistics-dashboard.vercel.app/

**Repository:** https://github.com/MyShahid/sar-logistics-dashboard

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 15.5 (App Router), React 19.1, TypeScript 5.9 |
| Styling and UI | Tailwind CSS 4.3, shadcn/ui (Radix UI 1.10) |
| Charts and map | Recharts 3.8, react-simple-maps 5.1 |
| Database | Supabase (Postgres with row level security), supabase-js 2.121, @supabase/ssr 0.12 |
| Forms and validation | React Hook Form 7.94, Zod 4.6 |
| Drag and drop | @hello-pangea/dnd 18 |
| Dates and Excel | date-fns 4.4, SheetJS (xlsx) 0.20.3 |

## Features

- **Dashboard** (`/`): KPI cards, revenue, margin, branch, customer and mode charts, filters (zone, branch, mode, direction, booking date) and a trade lane map.
- **Data Quality Report** (`/report`): every issue found with before and after examples, a deep dive on the date ambiguity, and the effect of cleaning on the figures.
- **Enquiry Tracker** (`/enquiries`): a drag-and-drop pipeline board (New, Contacted, Quoted, Won, Lost) and a sortable table, with create, edit and delete.
- **AI Log** (`/ai-log`): prompts given to the AI and mistakes it made that were caught.

## Data cleaning

The source workbook has 1,530 shipment rows. Ten issues were handled, in this order:

| # | Issue | Rows | Action |
| --- | --- | --- | --- |
| 1 | Day and month swapped in dates | 953 | Fixed |
| 2 | Duplicate job numbers | 30 | Removed |
| 3 | Salesperson name variants | 34 | Fixed |
| 4 | Zone does not match branch | 6 | Fixed |
| 5 | Foreign currency amounts (USD, AED) | 120 | Converted to INR |
| 6 | Cancelled jobs | 115 | Flagged, excluded from KPIs |
| 7 | Negative margin | 20 | Flagged |
| 8 | Delivered without invoice | 18 | Flagged |
| 9 | In transit but already paid | 70 | Flagged |
| 10 | Date order violations | 10 | Flagged |

**Key insight: date ambiguity.** Excel read many dd/mm dates as mm/dd, so 9 October was stored as 10 September. The data covers known months (bookings September to November; invoices and payments September to December), so a stored date is swapped back only if its day is one of those months. This corrects 1,174 dates in 953 rows and cuts rows with impossible date order from 575 to 10. A date that reads as a valid month either way cannot be proven from the cell alone, so the fix rests on that month range.

Result: 1,500 unique shipments, 1,385 after excluding cancellations, ₹36.15 Cr revenue and 14.20% gross margin.

## Setup

Requires Node.js 22 or later and a [Supabase](https://supabase.com) project.

1. Clone and install:

   ```bash
   git clone https://github.com/MyShahid/sar-logistics-dashboard.git
   cd sar-logistics-dashboard
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the values from your Supabase project settings:

   | Variable | Used by |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | App and seed scripts |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | App |
   | `SUPABASE_SERVICE_ROLE_KEY` | Seed scripts only. Keep it secret. |

3. Create the tables:

   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

4. Seed the data. Both commands replace what is already in the tables they fill:

   ```bash
   npx tsx scripts/seed.ts            # shipments and cleaning log
   npx tsx scripts/seed-enquiries.ts  # 15 sample enquiries
   ```

5. Run:

   ```bash
   npm run dev
   ```

   Then open http://localhost:3000.

Other commands: `npm run build`, `npm run lint`, `npx tsc --noEmit`, `npx tsx scripts/verify-cleaning.ts`.

## Deploying

On Vercel, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The service role key is not needed by the app. The report page reads `data/dataset.xlsx` at run time; `next.config.ts` already includes it in the deployment. The dashboard and report are pre-rendered and refresh at most hourly, so redeploy (or wait) after re-seeding shipments. Set the function region to Mumbai (`bom1`) if your database is there.

The app has no sign-in. Row level security makes shipments and the cleaning log read-only, but lets anyone who can reach the site add, change or delete enquiries.

## Project structure

```
src/
  app/            Pages: dashboard, report, enquiries, ai-log
  components/     dashboard, report, enquiries, layout, ui (shadcn)
  lib/            cleaning pipeline, Supabase clients, queries, calculations, formatting
scripts/          seed and verification scripts
data/             source workbook (not publicly served)
supabase/         SQL migrations
```

## Design decisions

- **Supabase rather than localStorage.** Enquiries are shared team records: they need to persist across devices and users, with constraints enforced by the database. The same store serves the cleaned shipment data.
- **Client-side filtering.** The dataset is small (1,385 active shipments), so the dashboard loads it once and filters in the browser. Filter changes are instant and need no further requests. A much larger dataset would call for filtering in the database.
- **No country borders on the map.** Only land is drawn, so the map shows trade lanes without depicting any disputed boundary.

## Screenshots

### Dashboard

![Dashboard page](docs/screenshots/dashboard.png)

### Data Quality Report

![Data Quality Report page](docs/screenshots/data-quality-report.png)

### Enquiry Tracker

![Enquiry Tracker page](docs/screenshots/enquiry-tracker.png)

### AI Log

![AI Log page](docs/screenshots/ai-log.png)

## Author

Mohd Shahid Khan
