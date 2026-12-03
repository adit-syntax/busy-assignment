# Submission

## Links

- **GitHub repository:** https://github.com/adit-syntax/busy-assignment
- **Live application (Vercel):** https://frontend-beta-six-ovp0s1p021.vercel.app
- **Live API (Render):** https://vasati-api.onrender.com ([Health check](https://vasati-api.onrender.com/api/health))

## Deployment status

The app is deployed and live:

- **Frontend:** Vercel (`vasati/frontend`, with `frontend/vercel.json` SPA rewrites and `VITE_API_URL=https://vasati-api.onrender.com`).
- **Backend API:** Render Web Service (`vasati/backend` at `https://vasati-api.onrender.com`).
- **Database:** MongoDB Atlas (`Cluster0`).

`render.yaml` is also included for Blueprint-based deploys on Render.

## Run locally

In one terminal:

```bash
cd backend
npm install
npm run dev:demo
```

The API starts on `http://localhost:5000` and seeds an in-memory MongoDB on every start.

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The first screen is the public landing page; **Sign in** opens the login form, and the demo cards fill the credentials.

## Notes for the reviewer

- `/` opens a short product landing page. **Sign in** or **Open demo** takes you to the login screen, where the demo account cards fill the credentials for you.
- Once the API is on Render's free tier, it can sleep when idle. If it has been asleep, the first login or API request can take 30-60 seconds. A slow first load is the host waking up, not a broken deploy.
- The database is pre-seeded: 10 active units, 1 archived unit (`D-401`) with its payment and maintenance history kept, 14 maintenance requests across all four statuses, and 8 weeks of resolved history for the dashboard chart.
- `RENT_GRACE_DAYS` is `1` in `.env.example`, so overdue rent alerts are visible when you sign in as a manager.
- If the live link is not available, use the **Run locally** steps above.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Property Manager | `manager@vasati.demo` | `Manager@123` |
| Maintenance Contractor (Ravi) | `ravi@vasati.demo` | `Contractor@123` |
| Maintenance Contractor (Meera) | `meera@vasati.demo` | `Contractor@123` |
| Maintenance Contractor (Arjun) | `arjun@vasati.demo` | `Contractor@123` |

The login screen also has two one-click demo cards for the manager and Ravi.

## Stack

| Layer | What I used | Why |
|-------|-------------|-----|
| Frontend | React 18, Vite, Tailwind CSS, Lucide icons | Fast to build, easy to keep tidy, and no heavy UI library to explain |
| Backend | Node.js, Express, Zod, JWT, bcryptjs | Simple REST API with role checks and validation I can point to |
| Database | MongoDB with Mongoose | Quick to model units, requests, and the timeline; good aggregation for search and stats |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas (free cluster) | Deployed live on free-tier hosting matching the MERN stack |

## Goal checklist

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles | Done | Email/password login with JWT; `MANAGER` and `CONTRACTOR` enforced by middleware and query scoping |
| 2 | Units | Done | Create, edit, archive/restore; archive keeps payments and requests; grace-period overdue status |
| 3 | Maintenance requests | Done | One unit per request; manager or assigned contractor can edit description and priority; unit detail lists its requests |
| 4 | Lifecycle with rules | Done | `REPORTED -> TRIAGED -> SCHEDULED -> RESOLVED`; scheduling needs a contractor; reopen goes to `TRIAGED`; illegal moves get a clear 400 |
| 5 | Assignment | Done | Many-to-many contractor assignment, manager-only; contractors get one list of their work across all units |
| 6 | Finding requests | Done | Server-side search, filters, rank sorting, and pagination with `totalMatches` (MongoDB aggregation) |
| 7 | Bulk rent and CSV | Done | Batch import classifies each row as matched, underpaid, overpaid, or unmatched; rent roll downloads as CSV |
| 8 | Dashboard | Done | Four headline KPIs, status and contractor breakdowns, and an 8-week resolved chart; contractor view hides rent |
| 9 | History you cannot rewrite | Done | Append-only `MaintenanceEvent`; no update or delete routes; Mongoose blocks changes |
| 10 | Rent alerts | Done | Alerts after the grace period, navbar badge, per-month dismissal that returns in a later unpaid month |

Extra (not required): a public landing page with product demo entry points and a custom visual theme.

## How much time did you actually spend?

About 10.5 hours: the ten goals, backend tests, the first UI, then a second pass on the landing page and the app styling, plus the docs and a final verification pass.

## What would you do next, with another 12 hours?

- Add Playwright tests for the main frontend flows: login, record payment, schedule a request, bulk import.
- Add search and pagination to the units table for larger portfolios.
- Cache the monthly rent balance instead of recomputing it on every alerts and dashboard request.

## What are you least happy with in this codebase, and why?

1. The rent alert and dashboard count recompute the current month's balances on every call. It is correct and easy to read, but it will get slower as the number of units grows.
2. The frontend has no automated browser tests. The API is covered by tests, but the UI is only checked by hand and by the production build.
