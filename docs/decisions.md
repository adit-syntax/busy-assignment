# Decisions

## Decision 1: MongoDB + Mongoose instead of PostgreSQL + Prisma

- **Chose:** MongoDB Atlas with Mongoose (MERN stack).
- **Rejected:** PostgreSQL with Prisma.
- **Why:** Moving fast in plain JavaScript across both backend and frontend saved setup time and let me model `MaintenanceRequest` and `MaintenanceEvent` cleanly without writing SQL migrations. I kept strict schema validation and unique indexes in Mongoose so data integrity stayed solid.

## Decision 2: Bearer JWT in Authorization header instead of HTTP-only cookies

- **Chose:** Returning a signed JWT from `/api/auth/login` and sending it via `Authorization: Bearer <token>`.
- **Rejected:** HTTP-only `SameSite` cookies.
- **Why:** When hosting the React app on Vercel and the Express API on Render, they sit on different domains. Cross-site cookies often fail in strict browser privacy settings without a shared custom domain.
- **Later reversed:** I initially planned to use HTTP-only cookies in my early auth notes, then switched to Bearer tokens before writing the middleware so Vercel + Render deployment works reliably out of the box.

## Decision 3: Dedicated `/api/requests/units-lookup` endpoint for contractors

- **Chose:** A separate read endpoint returning only `id`, `unitNumber`, and `address` for active units.
- **Rejected:** Letting contractors call `GET /api/units` and stripping rent fields on the frontend.
- **Why:** Goal 3 allows contractors to create maintenance requests (which requires picking a unit), while Goal 1 forbids contractors from seeing rent data. Keeping `/api/units` manager-only and exposing a minimal lookup endpoint guarantees rent and tenant info never reach a contractor's browser.

## Decision 4: Keying rent alert dismissals by `(unitId, month)`

- **Chose:** A separate `AlertDismissal` collection with a unique index on `(unitId, month)`.
- **Rejected:** Storing a `dismissedAlert: true` boolean on the `Unit` document.
- **Why:** Goal 10 requires that a dismissed alert must return in a later month if the unit's rent is still unmatched after the grace period. Keying by month handles this automatically without needing any monthly reset cron job.

## Decision 5: Blocking removal of the last contractor on a Scheduled request

- **Chose:** Rejecting `DELETE /api/requests/:id/contractors/:contractorId` with `400` if the request is `SCHEDULED` and only one contractor remains.
- **Rejected:** Silently leaving a `SCHEDULED` request with zero contractors or auto-moving its status backward.
- **Why:** Goal 4 requires that a `SCHEDULED` request must always have an assigned contractor. Blocking the removal with a clear message keeps the status invariant consistent and avoids unexpected automatic status changes.
