# Product Requirements Document (PRD) - Vasati

> **Project Name:** **Vasati** *(Sanskrit: वसति - dwelling, residence, abode)*  
> **Assignment:** BUSY Infotech - Assignment 07 (Property Rental & Maintenance)  
> **Stack:** MERN (MongoDB + Express.js + React + Node.js; Atlas for the hosted deploy)  
> **Target Deadline:** 3rd December 2026  

---

## 1. Executive Summary & Problem Statement

Small property management firms managing dozens of rental units often rely on spreadsheets for rent tracking and paper sticky notes for maintenance requests. This causes missed/misattributed payments, false late notices, lost repair requests, and zero visibility into overdue rent or stalled maintenance.

**Vasati** replaces spreadsheets and sticky notes with a single, role-secured web application where:
- **Property Managers** oversee the entire unit portfolio, record individual and bulk rent payments, export rent rolls, track overdue alerts, triage/assign maintenance requests, and inspect portfolio-wide metrics.
- **Maintenance Contractors** view and update only the maintenance requests assigned to them, without any access to units management, contractor assignments, or financial/rent data.

---

## 2. Folder & Repository Structure

The target layout for the public GitHub repository is:

```text
vasati/
├── backend/                  # Express.js + Mongoose REST API + Seed & Tests
│   ├── src/
│   │   ├── config/           # DB connection, env config
│   │   ├── middleware/       # JWT auth, RBAC guards, error handler
│   │   ├── models/           # Mongoose schemas (User, Unit, RentPayment, MaintenanceRequest, MaintenanceEvent, AlertDismissal)
│   │   ├── routes/           # Express route modules
│   │   ├── controllers/      # Request handlers & validation
│   │   ├── services/         # Request lifecycle state machine
│   │   ├── utils/            # CSV serializer, date/grace-period helpers
│   │   ├── seed.js           # Deterministic demo data seeder
│   │   ├── devDemo.js        # In-memory MongoDB demo server
│   │   └── server.js         # App entry point
│   ├── .env.example
│   └── package.json
├── frontend/                 # React + Vite + Tailwind CSS SPA
│   ├── src/
│   │   ├── api/              # Fetch client with auth token & 401/403 handling
│   │   ├── components/       # Brand/logo, Layout shell, StatusBadges
│   │   ├── context/          # AuthContext (role, user, login/logout)
│   │   ├── pages/            # Landing, Login, Dashboard, Units, UnitDetail, Requests, RequestDetail, RentBulk, Alerts
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── docs/                     # 5 mandatory assignment documentation files
│   ├── architecture.md
│   ├── schema.md
│   ├── plan.md
│   ├── decisions.md
│   └── ai-prompts.md
├── .gitignore
├── render.yaml
├── PRD.md
├── README.md
└── SUBMISSION.md
```

---

## 3. Tech Stack & Hosting Architecture (MERN)

| Layer | Technology | Planned Hosting (Free Tier) |
|---|---|---|
| **Frontend** | React 18 + Vite + Tailwind CSS + Lucide Icons | **Vercel** |
| **Backend** | Node.js (v24) + Express.js + `bcryptjs` + `jsonwebtoken` + `zod` | **Render** (Web Service) |
| **Database** | MongoDB + Mongoose ODM | **MongoDB Atlas** (M0 Free Cluster) |
| **Charts** | Lightweight CSS bar chart (8-week resolved trend) | Bundled in Frontend |

The hosted URL is still pending; `SUBMISSION.md` records the deploy steps. `render.yaml` is a Render Blueprint for the API and a static frontend. `frontend/vercel.json` adds the SPA rewrite for a Vercel frontend.

**Key Deployment Rules:**
- Secrets (`MONGO_URI`, `JWT_SECRET`) and per-host config (`CORS_ORIGIN`, `RENT_GRACE_DAYS`, `VITE_API_URL`) live exclusively in environment variables - never committed to Git.
- Cold-start / sleep behavior on Render Free Tier will be explicitly documented in `SUBMISSION.md`.

---

## 4. Functional Requirements (10 Mandatory Goals)

### Goal 1: Accounts & Roles (Server-Enforced RBAC)
- **Authentication:** Email + password login (`POST /api/auth/login`), returning a signed JWT + user profile (`id`, `name`, `email`, `role`). Current session verification via `GET /api/auth/me`.
- **Roles:**
  1. `MANAGER` (Property Manager)
     - Full access: view/create/edit/archive/restore units, record single & bulk rent payments, export CSV, view/dismiss rent alerts, create/edit maintenance requests, change statuses, assign/unassign contractors, view manager dashboard.
  2. `CONTRACTOR` (Maintenance Contractor)
     - Restricted access: view & update **only** maintenance requests assigned to them (`assignedContractorIds` contains `req.user.id`); can create new requests and edit `description`/`priority` of accessible requests; can add notes and update status per lifecycle rules.
     - **Blocked (`403 Forbidden`)** from: creating/editing/archiving units, viewing any rent/payment/alert/CSV endpoints, assigning/unassigning contractors, or viewing/updating requests not assigned to them.
- **Enforcement:** Implemented via Express middleware (`requireAuth`, `requireRole('MANAGER')`) and query-level scoping in request controllers-not hidden solely in the React UI.

### Goal 2: Units & Rent Payments
- **Unit Fields:**
  - `unitNumber` (String, unique, trimmed, e.g., `"101"`, `"B-202"`)
  - `address` (String, required)
  - `monthlyRent` (Number, required, `>= 1`)
  - `tenantName` (String, required)
  - `isArchived` (Boolean, default `false`)
- **Operations:**
  - Create unit (`POST /api/units`)
  - Edit unit details (`PATCH /api/units/:id`)
  - Archive / Restore unit (`PATCH /api/units/:id/archive`, `PATCH /api/units/:id/restore`)
  - Default portfolio view (`GET /api/units`) excludes archived units unless `?includeArchived=true` or `?archived=true`.
  - Archiving **never** deletes payment history or maintenance requests; opening an archived unit still displays its history.
- **Rent Due & Grace Period Rules:**
  - Rent is due on the **1st of each calendar month** (`YYYY-MM`).
  - **Grace Period:** Configurable via `RENT_GRACE_DAYS` (set to **1** in `.env.example` → the 1st is within grace; from the 2nd onward, any active unit whose total payments for that month `< monthlyRent` is marked **Overdue**).
- **Recording Payments:**
  - Manager records payment against a unit (`POST /api/units/:id/payments`) with `amount` (`> 0`), `month` (`YYYY-MM`), and optional `note`.
  - The unit detail page lists every recorded payment (month, amount, note) and shows the current month's payment status (`Matched`, `Partial (Grace)`, `Overdue (Partial)`, `Pending (Grace)`, `Overdue`, `Overpaid`).

### Goal 3: Maintenance Requests
- **Relationship:** Every request belongs to **exactly one** unit (`unitId` required).
- **Fields:** `unitId`, `description` (required), `priority` (`LOW` | `MEDIUM` | `HIGH` | `URGENT`), `status` (default `REPORTED`), `assignedContractorIds` (`[ObjectId]`).
- **Creation & Editing Permissions:**
  - Both `MANAGER` and `CONTRACTOR` can create a maintenance request (`POST /api/requests`).
  - Both `MANAGER` and `CONTRACTOR` (when assigned) can edit `description` and `priority` (`PATCH /api/requests/:id`), **but this endpoint rejects `assignedContractorIds` with `403`** so contractor assignments cannot be modified here.
  - Opening a unit (`/units/:id`) shows all maintenance requests belonging to that unit.

### Goal 4: Maintenance Request Lifecycle (Strict Server State Machine)
- **Allowed States:** `REPORTED` → `TRIAGED` → `SCHEDULED` → `RESOLVED`
- **Valid Transition Matrix (Enforced on Server):**
  - `REPORTED` → `TRIAGED`
  - `TRIAGED` → `SCHEDULED` *(Prerequisite: `assignedContractorIds.length >= 1`)*
  - `SCHEDULED` → `RESOLVED`
  - `RESOLVED` → `TRIAGED` *(Reopen - explicitly returns to `TRIAGED`, **never** `REPORTED`)*
- **Rejection Rules (`400 Bad Request` with clear reason):**
  - Attempting `TRIAGED → SCHEDULED` with 0 assigned contractors → rejected: `"Cannot move request to SCHEDULED unless at least one contractor is already assigned."`
  - Any skipped or backward (other than `RESOLVED → TRIAGED`) transition → rejected with `"Invalid status transition from <current> to <next>. Allowed next status: <allowed>."`
  - Repeating the current status → rejected with `"Request is already in <status> status."`
- **Side Effects:**
  - Moving to `RESOLVED` stamps `resolvedAt = new Date()`.
  - Reopening (`RESOLVED → TRIAGED`) clears `resolvedAt = null`.
  - Every status change writes an immutable `STATUS_CHANGED` event to `MaintenanceEvent`.

### Goal 5: Contractor Assignment (Many-to-Many)
- **Cardinality:**
  - One maintenance request can have **0 to N** contractors.
  - One contractor can be assigned to **0 to N** requests simultaneously.
- **Manager-Only Endpoints:**
  - `POST /api/requests/:id/contractors` (`{ contractorId }`) - validates target user has role `CONTRACTOR`, adds idempotently, logs `CONTRACTOR_ASSIGNED` event.
  - `DELETE /api/requests/:id/contractors/:contractorId` - removes contractor, logs `CONTRACTOR_UNASSIGNED` event.
  - *Invariant Guard:* If request is currently `SCHEDULED` and removing this contractor would leave 0 contractors, server rejects with `400 Bad Request`: `"Cannot remove the last contractor while the request is SCHEDULED. Assign another contractor or reopen first."`
- **Contractor Unified View:**
  - Contractors have a single **"My Assigned Requests"** view listing every request assigned to them across all units.

### Goal 6: Finding Requests (100% Server-Side Search, Filter, Sort, Pagination)
- **Endpoint:** `GET /api/requests`
- **Query Parameters:**
  - `search`: case-insensitive text search across `description` (MongoDB `$regex` / text match)
  - `unitId`: filter by specific unit
  - `status`: filter by `REPORTED` | `TRIAGED` | `SCHEDULED` | `RESOLVED`
  - `contractorId`: filter by assigned contractor (Manager only; ignored/overridden to `req.user.id` for Contractors)
  - `priority`: filter by `LOW` | `MEDIUM` | `HIGH` | `URGENT`
  - `sortBy`: `createdAt` | `priority` | `status`
  - `sortOrder`: `asc` | `desc`
  - `page` (default `1`), `limit` (default `10`, max `50`)
- **Server-Side Execution:**
  - Uses MongoDB Aggregation Pipeline (`$match` → `$addFields` for numeric `priorityRank` & `statusRank` → `$sort` → `$facet` for `items` + `totalMatches` count) so sorting by priority orders `URGENT > HIGH > MEDIUM > LOW` accurately on the server and returns `{ items, totalMatches, page, limit, totalPages }`.
  - Browser never fetches all requests to filter/sort locally.

### Goal 7: Bulk Rent Recording & CSV Export
- **Bulk Rent Recording (`POST /api/rent/bulk` - Manager only):**
  - Input: `{ month: "YYYY-MM", entries: [{ unitIdentifier: string, amount: number }] }`
  - UI supports: (a) pasting CSV/TSV lines (`unitNumber,amount`) or (b) loading a `.csv`/`.txt` file into the same text area.
  - Processing per row:
    - Look up unit by `unitNumber` (case-insensitive, trimmed; archived units are still matched so their history stays consistent). If no unit matches → `unmatched`.
    - If unit does not exist → `{ unitIdentifier, amountReceived, monthlyRent: null, tenantName: null, classification: "unmatched", recorded: false }` (no DB write).
    - Reject the whole batch with `400` if the same unit identifier appears more than once, so one upload cannot charge a unit twice.
    - If unit exists → insert `RentPayment` and classify row based on `amountReceived` vs `unit.monthlyRent`:
      - `amountReceived === unit.monthlyRent` → `matched`
      - `amountReceived < unit.monthlyRent` → `underpaid`
      - `amountReceived > unit.monthlyRent` → `overpaid`
  - Response: `{ month, summary: { total, matched, underpaid, overpaid, unmatched }, rows: [...] }`.
- **CSV Export (`GET /api/rent/export?month=YYYY-MM` - Manager only):**
  - Returns `Content-Type: text/csv; charset=utf-8` and `Content-Disposition: attachment; filename="rent-roll-YYYY-MM.csv"`.
  - Columns: `Unit Number,Address,Tenant Name,Monthly Rent,Amount Paid,Month,Payment Status` (for all active units for the selected/current month).

### Goal 8: Dashboard
- **Manager Dashboard (`GET /api/dashboard`):**
  1. **4 Headline KPIs:**
     - `openRequests`: count of requests where `status !== 'RESOLVED'`
     - `overdueUnits`: count of active units where current month `paidTotal < monthlyRent` AND past grace period
     - `resolvedThisWeek`: count of requests with `resolvedAt` in the current week starting Monday (UTC)
     - `rentCollectedThisMonth`: sum of `RentPayment.amount` for current `YYYY-MM`
  2. **2 Breakdowns:**
     - **By Status:** counts for `REPORTED`, `TRIAGED`, `SCHEDULED`, `RESOLVED`
     - **By Contractor:** each contractor's name + count of assigned requests (plus `Unassigned` count)
  3. **1 Chart:**
     - **Requests Resolved per Week (Last 8 Weeks):** 8 chronological weekly buckets (zero-filled for weeks with 0 resolved requests), rendered as a clean bar chart.
- **Contractor View:**
  - Contractors get the same endpoint shape, scoped to their assigned requests: open and resolved-this-week counts, status breakdown, and the 8-week chart, with **zero rent/financial numbers**.

### Goal 9: Immutable History / Audit Timeline
- **Collection:** `MaintenanceEvent` (Append-Only)
- **Logged Events:**
  - `CREATED`: request creation timestamp & creator
  - `DETAILS_UPDATED`: description/priority changes + actor
  - `STATUS_CHANGED`: `fromValue`, `toValue`, `actorName`, `actorRole`, timestamp
  - `CONTRACTOR_ASSIGNED`: contractor assigned + actor + timestamp
  - `CONTRACTOR_UNASSIGNED`: contractor removed + actor + timestamp
  - `NOTE_ADDED`: note text (`POST /api/requests/:id/notes`) + actor + timestamp
- **Immutability Guarantee:**
  - Zero `PUT`, `PATCH`, or `DELETE` API routes exist for events.
  - Mongoose schema blocks `updateOne`/`findOneAndUpdate`/`deleteOne` hooks on `MaintenanceEvent`.
  - Even Property Managers cannot edit or delete any timeline entry.

### Goal 10: Rent Alerts (Grace-Period & Month-Aware Dismissal)
- **Alert Trigger Logic (`GET /api/alerts` & `GET /api/alerts/count` - Manager only):**
  - Target month = current calendar month (`YYYY-MM`).
  - If the current day of month is `<= RENT_GRACE_DAYS`, there are no current-month overdue alerts yet.
  - Once `day > RENT_GRACE_DAYS`, every active (non-archived) unit whose sum of payments for `YYYY-MM` is `< unit.monthlyRent` is an active alert, **unless** an `AlertDismissal` record exists for `(unitId, month)`. Only the current month is evaluated; a later unpaid month produces a new alert.
- **Navigation Badge:**
  - Top/side navigation bar displays a live count badge of active (non-dismissed) rent alerts for Managers.
- **Dismissal & Reappearance Rule:**
  - `POST /api/alerts/:unitId/dismiss` creates `{ unitId, month: currentMonth, dismissedBy, dismissedAt }`.
  - Because dismissals are keyed by **`(unitId, month)`** (compound unique index), dismissing a unit in `2026-12` hides its alert for `2026-12`, **and if rent is still unmatched after the grace period in `2027-01` (or any later month), the alert automatically returns**.

---

## 5. MongoDB Data Model (`docs/schema.md` Blueprint)

1. **`users`**: `_id`, `name`, `email` (unique), `passwordHash`, `role` (`MANAGER` | `CONTRACTOR`), `createdAt`, `updatedAt`
2. **`units`**: `_id`, `unitNumber` (unique), `address`, `monthlyRent`, `tenantName`, `isArchived`, `archivedAt`, `createdAt`, `updatedAt`
3. **`rentpayments`**: `_id`, `unitId` (ref `Unit`, indexed), `month` (`YYYY-MM`, indexed), `amount`, `recordedBy` (ref `User`), `note`, `createdAt`, `updatedAt`
4. **`maintenancerequests`**: `_id`, `unitId` (ref `Unit`, indexed), `description`, `priority`, `status`, `assignedContractorIds` (`[ObjectId]` ref `User`, indexed), `createdBy` (ref `User`), `resolvedAt`, `createdAt`, `updatedAt`
5. **`maintenanceevents`**: `_id`, `requestId` (ref `MaintenanceRequest`, indexed), `eventType`, `actorId` (ref `User`), `actorName`, `actorRole`, `fromValue`, `toValue`, `targetContractorId`, `targetContractorName`, `note`, `createdAt`
6. **`alertdismissals`**: `_id`, `unitId` (ref `Unit`), `month` (`YYYY-MM`), `dismissedBy` (ref `User`), `dismissedAt` - **Unique compound index on `(unitId, month)`**

---

## 6. Seed Data & Demo Credentials

`backend/src/seed.js` populates realistic demo data (reset/seed) so the demo app is immediately testable:
- **Users:**
  - Manager: `manager@vasati.demo` / `Manager@123` (Role: `MANAGER`)
  - Contractor 1: `ravi@vasati.demo` / `Contractor@123` (Role: `CONTRACTOR`)
  - Contractor 2: `meera@vasati.demo` / `Contractor@123` (Role: `CONTRACTOR`)
  - Contractor 3: `arjun@vasati.demo` / `Contractor@123` (Role: `CONTRACTOR`)
- **Units:** 10 active units + 1 archived unit (with historical requests and payments preserved). The mix includes fully paid units, a partial payment, an overpayment, and several overdue units, so the alerts badge and overdue KPI show real numbers with `RENT_GRACE_DAYS=1`.
- **Maintenance Requests:** 14 requests distributed across `REPORTED`, `TRIAGED`, `SCHEDULED`, and `RESOLVED`, with `resolvedAt` dates spread across the **last 8 weeks** so the dashboard 8-week chart is richly populated, plus full immutable `MaintenanceEvent` timelines.

---

## 7. Incremental Git Commit Plan (Mandatory Submission Requirement)

We will **not** do a single bulk commit. We will commit incrementally after every milestone:
1. `chore: initialize vasati workspace with assignment docs and prd`
2. `feat(backend): setup express server, mongodb connection, and core schemas`
3. `feat(auth): implement email/password login, jwt middleware, and role guards`
4. `feat(units): add unit crud, archive/restore, and single rent payment recording`
5. `feat(requests): add maintenance requests, strict lifecycle validator, and immutable timeline`
6. `feat(requests): add contractor assignments and server-side search/filter/sort/pagination`
7. `feat(rent): add bulk rent recording classification, csv export, and month-aware rent alerts`
8. `feat(dashboard): add manager dashboard metrics, breakdowns, 8-week chart, and seed script`
9. `feat(frontend): scaffold react vite tailwind app with auth and navigation shell`
10. `feat(frontend): build dashboard, units, rent bulk/csv, and alerts pages`
11. `feat(frontend): build maintenance requests search/filter, detail timeline, and contractor view`
12. `test(backend): add integration/unit tests for rbac, state machine, bulk rent, and alerts`
13. `docs: complete architecture, schema, plan, decisions, ai-prompts, and submission files`

The actual history has 11 commits; some planned steps were combined where the code landed together.

---

## 8. Documentation & Submission Checklist (`README.md` + `SUBMISSION.md`)

Before final submission, all of these must be complete and verified:
- [x] `docs/architecture.md` - Moving pieces, communication, runtime locations, 1 end-to-end request path, what was intentionally not built.
- [x] `docs/schema.md` - All 6 collections/fields, 1:N vs M:N relationships, DB vs App constraints, deliberate denormalisation (`actorName`, `assignedContractorIds`), 100x scale bottleneck analysis.
- [x] `docs/plan.md` - Session breakdown, build order & rationale, estimate vs actual time, cuts made.
- [x] `docs/decisions.md` - Minimum **5 real decisions** (chosen, rejected, why), with **at least 1 marked `Later reversed:`**.
- [x] `docs/ai-prompts.md` - Actual prompts used in sequence, grouped by task, including **at least 1 prompt that produced bad/wrong output and how it was corrected**.
- [ ] `SUBMISSION.md` - content, credentials, stack, checklist, time, and reflections are complete; GitHub repo URL and live URL are still placeholders.
- [ ] Public GitHub Repo + Live Deployed URL submitted via the BUSY Infotech Google Form (`https://forms.gle/uR54czVkSxWJsoPRA`).
