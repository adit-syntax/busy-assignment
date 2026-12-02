# AI prompts

Short log of the prompts used while building Vasati, in order.

## Project planning and schema

### Prompt
`Read the assignment README and draft a clear PRD and folder layout for a MERN app (frontend/, backend/, docs/) covering all 10 goals.`

### What you got
A full breakdown of all 10 goals, API routes, 6 MongoDB collections, and a commit plan.

### What you corrected
Changed the default `RENT_GRACE_DAYS` from 5 to 2 in `.env.example` so overdue rent alerts show up immediately when testing on the 3rd of the month, and removed extra stretch features from the main plan.

## Backend models, auth, and lifecycle

### Prompt
`Create the Mongoose models (User, Unit, RentPayment, MaintenanceRequest, MaintenanceEvent, AlertDismissal), JWT auth middleware, and strict status transition validator.`

### What you got
Working models, role guards (`MANAGER` / `CONTRACTOR`), and `validateStatusTransition`.

### What you corrected
Removed `unique: true` from the `unitNumber` field definition in `Unit.js` because `unitSchema.index({ unitNumber: 1 }, { unique: true })` was already declared and Mongoose printed a duplicate index warning during tests.

## Maintenance requests search and contractor access

### Prompt
`Build the /api/requests endpoints with server-side search, filters, priority/status sorting, pagination with totalMatches, and contractor assignment rules.`

### What you got
MongoDB aggregation pipeline with `$facet` for paginated items + total count, and manager-only contractor assignment routes.

### What you corrected
Added `GET /api/requests/units-lookup` returning only unit numbers and addresses so contractors can pick a unit when creating a request without gaining access to `/api/units` (which contains monthly rent and tenant data).

## Seed data and integration tests

### Prompt
`Write a seed script with realistic units, payments, 8 weeks of resolved maintenance requests, and node:test integration tests covering RBAC, state machine, bulk rent, and alerts.`

### What you got
6 passing API tests and a complete `seed.js` script.

### What you corrected
When I added a test calling `runSeed()`, it failed because `MaintenanceEvent.deleteMany({})` triggered the Mongoose `pre('deleteMany')` immutability hook I had added for Goal 9. I updated `seed.js` to use `MaintenanceEvent.collection.deleteMany({})` directly during seed resets while keeping the Mongoose hook active for all normal app queries.

## Frontend UI

### Prompt
`Build the React + Vite + Tailwind frontend pages for Dashboard (with 8-week bar chart), Units, Bulk Rent CSV, Alerts with nav badge, and Requests with timeline.`

### What you got
Responsive sidebar layout, role-scoped navigation, all 7 pages, and `vercel.json` for SPA routing.

### What you corrected
Added one-click demo login fill buttons on `LoginPage.jsx` for both Manager and Contractor roles so reviewers can test both permission levels without copy-pasting credentials manually.
