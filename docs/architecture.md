# Architecture

## Moving pieces

The app has three parts and a small public front door:

1. **Public landing page (React):** the page at `/` explains the product and sends people to the demo login. It is part of the same React build, not a separate site.
2. **Frontend app (React + Vite + Tailwind):** after sign in, the app renders screens based on the user's role (`MANAGER` or `CONTRACTOR`). It sends JSON to the API with a JWT in the `Authorization: Bearer` header. It holds a small design system (brand tokens, logo, status badges) so the landing, login, and app look like one product.
3. **Backend (Node.js + Express):** a REST API. It verifies the JWT, enforces roles, validates input with Zod, runs the business rules (status machine, bulk rent classification, alerts, CSV), and talks to MongoDB through Mongoose.
4. **Database (MongoDB):** users, units, rent payments, maintenance requests, append-only timeline events, and monthly alert dismissals.

## Where each piece runs

- **Frontend:** a static Vite build. Locally it runs on `http://localhost:5173`; the intended free-tier host is **Vercel**.
- **Backend:** a Node.js service. Locally it runs on `http://localhost:5000`; the intended free-tier host is **Render**.
- **Database:** MongoDB. The local demo uses an in-memory MongoDB (started by `npm run dev:demo`); the intended hosted database is a free **MongoDB Atlas** cluster.

The frontend calls the API at `VITE_API_URL` (default `http://localhost:5000`). The backend reads `MONGO_URI` (default `mongodb://127.0.0.1:27017/vasati`). Secrets and per-host config stay in environment variables; nothing sensitive is committed. The repo includes `render.yaml` (Render blueprint) and `frontend/vercel.json` (Vercel SPA rewrite) for the deploy. The app is not deployed yet, and `SUBMISSION.md` records the exact steps.

## Routes

- `/` - public landing page.
- `/login` - sign in. `?demo=manager` or `?demo=contractor` pre-fills the demo account.
- `/dashboard`, `/units`, `/units/:id`, `/requests`, `/requests/:id`, `/rent-bulk`, `/alerts` - protected app screens.
- Manager-only screens (`/units`, `/units/:id`, `/rent-bulk`, `/alerts`) are also guarded in the router, but the real check is in the API.

## One request, end to end

Example: a manager moves a maintenance request to Scheduled.

1. The manager opens a request and clicks **Move to Scheduled**.
2. React sends `POST /api/requests/:id/transition` with `{ status: "SCHEDULED" }` and the JWT.
3. Express runs `requireAuth`, verifies the token, and loads the user into `req.user`.
4. `transitionRequestStatus` loads the request and calls `validateStatusTransition(currentStatus, nextStatus, assignedContractorIds)`.
5. If the request is not `TRIAGED`, or no contractor is assigned, the server returns a `400` with the reason.
6. Otherwise it saves the new status, inserts a `STATUS_CHANGED` event, and returns the updated request.
7. React reloads the request and timeline so the new status and audit entry appear.

The same pattern applies everywhere: the browser asks, the API decides. Hiding a button is never the only guard.

## What I decided not to build

- **A tenant login portal:** the brief only needs manager and contractor accounts. Stretch only.
- **Photo uploads on requests:** needs an object store and signed uploads. Left out to keep the free hosting path simple.
- **Email or SMS alerts:** rent alerts live in the app and the navbar badge.
- **Background cron jobs:** overdue rent and alerts are computed from payments and the current date when requested, so there is no worker to run.
- **A heavy UI kit:** I used plain Tailwind and a few icons instead of pulling in an animation library, so the bundle stays light and the styles are easy to read.
