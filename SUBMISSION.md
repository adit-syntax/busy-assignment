# Submission

Fill this in and commit it. This is the first file we open.

## Links

- **GitHub repository:** <add your public GitHub repo URL here>
- **Live application:** <add your deployed Vercel URL here>

## Notes for the reviewer

- The backend API is hosted on Render's free tier, so if it has been idle, the first login or API request may take 30–60 seconds to wake up.
- Demo data is pre-seeded with 10 active units, 1 archived unit (`D-401` with preserved payment and maintenance history), 14 maintenance requests across all 4 statuses, and 8 weeks of resolved request history for the dashboard chart.
- Default `RENT_GRACE_DAYS` is set to `2` in `.env.example` so overdue rent alerts are visible immediately after the 2nd of the month.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Property Manager | `manager@vasati.demo` | `Manager@123` |
| Maintenance Contractor (Ravi) | `ravi@vasati.demo` | `Contractor@123` |
| Maintenance Contractor (Meera) | `meera@vasati.demo` | `Contractor@123` |
| Maintenance Contractor (Arjun) | `arjun@vasati.demo` | `Contractor@123` |

*(You can also click either demo card on the login screen to auto-fill credentials.)*

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | React 18, Vite, Tailwind CSS, Lucide Icons | Fast to build clean, responsive operational tables, forms, and charts |
| Backend | Node.js, Express, Zod, JWT, bcryptjs | Simple REST API with clear server-side RBAC, validation, and state machine checks |
| Database | MongoDB with Mongoose | Quick schema iteration in JS with aggregation pipelines for server-side filtering and stats |
| Hosting | Vercel (Frontend), Render (Backend), MongoDB Atlas (DB) | Reliable free-tier separation matching the MERN stack |

## Goal checklist

Mark each honestly. Partial is fine — say what is partial.

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles | Done | Email/password JWT login; `MANAGER` and `CONTRACTOR` roles enforced by Express middleware and query scoping |
| 2 | Units | Done | Create, edit, archive/restore (preserves history), grace period overdue status, and single rent payment recording |
| 3 | Maintenance requests | Done | Tied to 1 unit, priority & description editable by manager/assigned contractor, unit detail shows its requests |
| 4 | Lifecycle with rules | Done | Strict `REPORTED -> TRIAGED -> SCHEDULED -> RESOLVED` transitions; requires contractor for `SCHEDULED`; reopen goes to `TRIAGED` |
| 5 | Assignment | Done | Many-to-many contractor assignment (manager-only); blocks removing last contractor from `SCHEDULED`; unified contractor list |
| 6 | Finding requests | Done | 100% server-side MongoDB aggregation for description search, filters, rank-based sorting, and pagination with `totalMatches` |
| 7 | Bulk rent & CSV export | Done | Bulk import (`POST /api/rent/bulk`) classifies rows as matched, underpaid, overpaid, or unmatched; CSV rent roll download |
| 8 | Dashboard | Done | 4 headline KPIs, status & contractor breakdowns, and 8-week resolved trend bar chart (contractor view hides rent data) |
| 9 | Immutable history | Done | Append-only `MaintenanceEvent` timeline; no update/delete routes and Mongoose hooks reject mutations |
| 10 | Rent alerts | Done | Alerts area + navbar count badge after grace period; dismissals keyed by `(unitId, month)` so alerts return next month if unpaid |

## How much time did you actually spend?

About 8.5 hours total across setup, backend + integration tests, frontend UI, and documentation.

## What would you do next, with another 12 hours?

- Add frontend end-to-end Playwright tests covering full UI flows alongside the backend API integration suite.
- Add pagination and search on the Units table as portfolios grow beyond a few dozen units.
- Add photo attachments on maintenance requests using signed S3/Cloudinary uploads and move `alert/count` caching to avoid recomputing on every navigation.

## What are you least happy with in this codebase, and why?

1. The rent alert calculation recomputes active unit payment totals on each `/api/alerts` or `/api/alerts/count` request instead of reading a pre-aggregated monthly balance, which will slow down at larger unit counts.
2. There are automated integration tests for the entire backend (`backend/tests/api.test.js`), but no automated UI/E2E tests for the React components yet.
