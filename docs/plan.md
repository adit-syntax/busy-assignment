# Plan

## How I split the work

- **Session 1 - Setup and planning:** read the brief, wrote the PRD, set up the MERN folders, and initialized git.
- **Session 2 - Backend core:** Express app, MongoDB models, JWT login, and role middleware.
- **Session 3 - Rent and units:** unit CRUD, archive/restore, single payments, grace period, and overdue status.
- **Session 4 - Maintenance:** the request lifecycle rules, contractor assignment, server-side search/filter/sort/pagination, and the append-only timeline.
- **Session 5 - Bulk actions and dashboard:** bulk rent classification, CSV export, month-aware alerts, and dashboard stats.
- **Session 6 - Backend tests and seed:** integration tests for RBAC, the state machine, bulk rent, alerts, and the dashboard, plus a realistic seed.
- **Session 7 - Frontend:** login, app shell, dashboard, units, requests, request detail, bulk rent, and alerts.
- **Session 8 - Landing page and UI pass:** added the public landing page, rebuilt the login screen, set up the brand colors and shared component styles, and restyled the dashboard and app shell so the product feels consistent.
- **Session 9 - Docs, verification, and cleanup:** filled the five required docs, added tests for units, filters, the timeline, and the alert endpoints, fixed a contractor detail-access bug and a duplicate-charge bug, added the Render/Vercel deploy configs, removed decorative clutter and em dashes, and checked the build and every doc against the code.

## Build order and why

I built the backend first and tested it against an in-memory MongoDB before writing much UI. That caught the tricky rules early: contractor scoping, the "no scheduling without a contractor" rule, and the append-only timeline. Building the UI on top of working endpoints is much faster than debugging both sides at once.

## Estimate vs actual

- **Backend models, auth, and endpoints:** planned ~3.5h, took ~2.5h.
- **Search, bulk rent, alerts, and tests:** planned ~3h, took ~2h. The test runs found a seed reset bug with the timeline hook straight away.
- **Frontend screens:** planned ~3.5h, took ~2.5h.
- **Landing page and UI pass:** extra ~1.5h that I did not plan for at the start.
- **Docs, verification, and submission prep:** planned ~2h, took ~2h.

## What I cut

- No stretch goals. All ten core goals mattered more than a half-finished extra.
- No animation library. The landing page uses CSS transitions, which is enough and keeps the bundle small.
- No E2E browser tests. The backend suite covers the rules; a Playwright pass is the first thing I would add next.
