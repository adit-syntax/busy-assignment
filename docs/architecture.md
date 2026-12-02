# Architecture

## Moving pieces and how they talk

The app has three parts:

1. **Frontend (React + Vite + Tailwind CSS):** A single-page app that renders separate navigation and screens based on the signed-in user's role (`MANAGER` or `CONTRACTOR`). It sends JSON requests to the backend with a JWT token in the `Authorization: Bearer` header.
2. **Backend (Node.js + Express):** A REST API that verifies JWT tokens, enforces role permissions, validates request inputs with Zod, runs business rules (state machine checks, bulk rent classification, alert calculation, CSV generation), and talks to MongoDB through Mongoose.
3. **Database (MongoDB):** Stores users, units, rent payments, maintenance requests, immutable timeline events, and monthly alert dismissals.

## Where each piece runs

- **Frontend:** Built as static files and hosted on **Vercel** (runs in the user's browser).
- **Backend:** Runs as a Node.js web service on **Render**.
- **Database:** Runs as a managed cluster on **MongoDB Atlas**.

## Representative request path (Moving a request to Scheduled)

1. A property manager opens a maintenance request in the browser and clicks **Move to Scheduled**.
2. React sends `POST /api/requests/:id/transition` with `{ status: "SCHEDULED" }` and the JWT in `Authorization`.
3. Express runs `requireAuth`, verifies the JWT, and loads the user from MongoDB into `req.user`.
4. `transitionRequestStatus` loads the `MaintenanceRequest` document and calls `validateStatusTransition(currentStatus, nextStatus, assignedContractorIds)`.
5. If the request is not currently `TRIAGED` or `assignedContractorIds` is empty, the server throws a `400` error and returns the exact reason.
6. Otherwise, it updates `status` to `SCHEDULED`, saves the request, inserts a new `STATUS_CHANGED` record into `maintenanceevents`, and returns the updated request to React.
7. React refreshes the request view and timeline with the new status and audit entry.

## What I decided not to build

- **Tenant login portal:** Only Property Managers and Maintenance Contractors have accounts, as required by the 10 core goals.
- **Photo uploads on requests:** Skipped S3/Cloudinary storage setup to keep hosting free and focus time on core workflows and tests.
- **Automated emails or SMS for alerts:** Alerts appear in the app's Alerts page and navbar badge instead of setting up an external mail service.
- **Background cron jobs:** Overdue rent and alerts are calculated directly from payment totals and the current date on request, so no extra worker process is needed.
