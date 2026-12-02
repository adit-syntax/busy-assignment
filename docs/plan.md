# Plan

## How I broke the work into sessions

- **Session 1 — Setup, schema, and auth:** Initialized git, planned the scope in `PRD.md`, set up the Express app, wrote all six Mongoose models, and implemented JWT login + role middleware.
- **Session 2 — Rent, bulk actions, and alerts:** Built units CRUD, archive/restore, single payment recording, bulk rent classification, CSV export, and month-based rent alerts.
- **Session 3 — Maintenance workflow, dashboard, and backend tests:** Built the request lifecycle state machine, contractor assignments, MongoDB aggregation search/filter/pagination, dashboard stats, seed script, and integration tests.
- **Session 4 — Frontend UI:** Built the React + Vite + Tailwind interface for login, dashboard, units, bulk rent, alerts, requests search/filters, and request timeline.
- **Session 5 — Verification and documentation:** Fixed bugs found during test runs, verified frontend production build, updated all docs, and prepared for deployment.

## Build order and why

I built the **data models and backend API first**, verified all business rules with automated tests against an in-memory MongoDB instance, and then built the React UI on top of working endpoints. Starting with the backend caught edge cases early (like contractor access boundaries and immutable timeline hooks) before writing any UI screens.

## Estimate vs actual

- **Backend models, auth, and core endpoints:** Estimated 3.5h, took ~2.5h.
- **Search aggregation, bulk rent, alerts, and integration tests:** Estimated 3h, took ~2h (running real MongoDB tests caught a seed-reset bug immediately).
- **Frontend UI across all pages:** Estimated 3.5h, took ~2.5h.
- **Docs, polish, and deployment prep:** Estimated 2h, took ~1.5h.

## What was cut when running short

- Kept UI styling clean and functional using Tailwind utilities instead of adding extra animation libraries.
- Left out all optional stretch goals (tenant portal, photo uploads, email notifications) to make sure all 10 core requirements and automated tests were solid.
