# Vasati - Property Rental & Maintenance

[![Backend tests](https://img.shields.io/badge/tests-18%2F18%20passing-brightgreen)](#testing)
[![Node](https://img.shields.io/badge/node-24.x-339933)](https://nodejs.org/)
[![React](https://img.shields.io/badge/react-18.x-61DAFB)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/mongodb-mongoose-47A248)](https://www.mongodb.com/)
[![Vite](https://img.shields.io/badge/vite-6.x-646CFF)](https://vitejs.dev/)

A MERN app for small property managers. Managers track units, rent, overdue
alerts, maintenance requests, contractors, and a rent roll. Contractors see only
the requests assigned to them. Every request keeps an append-only timeline.

Built for **BUSY Infotech Assignment 07 - Property Rental & Maintenance**.

## What is included

- Role-based login for `MANAGER` and `CONTRACTOR` (JWT, server-enforced RBAC).
- Units with create/edit/archive/restore, payment history, and grace-period overdue status.
- Maintenance requests with a strict `REPORTED -> TRIAGED -> SCHEDULED -> RESOLVED` lifecycle; reopen goes back to `TRIAGED`.
- Many-to-many contractor assignment with a guard against removing the last contractor from a scheduled request.
- Server-side search, filters, priority/status sorting, and pagination.
- Bulk rent import with per-row `matched` / `underpaid` / `overpaid` / `unmatched` classification, duplicate-row rejection, and CSV export.
- Manager dashboard with four headline numbers, status/contractor breakdowns, and an 8-week resolved chart.
- Append-only `MaintenanceEvent` timeline (no update/delete routes; Mongoose hooks block edits).
- Month-aware rent alerts with a navbar badge and dismissals that return in a later unpaid month.
- Public landing page, responsive app shell, and demo login cards.

## Architecture

```mermaid
flowchart LR
  Browser["React SPA<br/>Vite + Tailwind"] -->|"JSON + Bearer JWT"| API["Express REST API"]
  API -->|Mongoose| DB[("MongoDB")]
  API --> Rules["Lifecycle, rent classifier,<br/>alerts, dashboard, CSV"]
```

The browser never decides access. Express verifies the JWT, checks the role, and scopes every query. See [docs/architecture.md](docs/architecture.md) for one request end to end.

## Stack

| Layer | What is used |
|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS 3, Lucide icons |
| Backend | Node.js 24, Express 4, Mongoose 8, Zod 3 |
| Auth | JWT (`jsonwebtoken`), `bcryptjs`, `requireAuth` / `requireRole` middleware |
| Database | MongoDB (Atlas for hosted deploy; in-memory MongoDB for the local demo) |
| Tests | Node's built-in test runner, Supertest, `mongodb-memory-server` |
| Planned hosting | Render for the API and static frontend, or Vercel for the frontend; MongoDB Atlas for the database |
| Live deployment | Frontend on [Vercel](https://frontend-beta-six-ovp0s1p021.vercel.app), API on [Render](https://vasati-api.onrender.com/api/health), database on MongoDB Atlas |

## Quick start

Prerequisites: Node.js 20+ and npm.

### 1. API and demo database

```bash
cd backend
npm install
npm run dev:demo
```

`dev:demo` starts the API on `http://localhost:5000` and seeds an in-memory MongoDB on every start. No local MongoDB install is needed.

If you want a persistent local database instead:

```bash
# backend/.env: MONGO_URI=mongodb://127.0.0.1:27017/vasati
npm run seed
npm run dev
```

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. `/` is the public landing page; **Sign in** opens the login screen. The two demo cards fill the manager and Ravi credentials.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Property Manager (John Doe) | `manager@vasati.demo` | `Manager@123` |
| Contractor (Ravi Kumar) | `ravi@vasati.demo` | `Contractor@123` |
| Contractor (Meera Nair) | `meera@vasati.demo` | `Contractor@123` |
| Contractor (Arjun Patel) | `arjun@vasati.demo` | `Contractor@123` |

The seed contains 10 active units, 1 archived unit (`D-401`), 14 maintenance requests, current and previous month payments, and 8 weeks of resolved history.

## API

All endpoints except `/api/health` and `/api/auth/login` require `Authorization: Bearer <JWT>`.

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/api/health` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Any signed-in user |
| `GET` | `/api/auth/contractors` | Manager |
| `GET` | `/api/dashboard` | Any signed-in user (scoped) |
| `GET` | `/api/units` | Manager |
| `POST` | `/api/units` | Manager |
| `GET` | `/api/units/:id` | Manager |
| `PATCH` | `/api/units/:id` | Manager |
| `PATCH` | `/api/units/:id/archive` | Manager |
| `PATCH` | `/api/units/:id/restore` | Manager |
| `POST` | `/api/units/:id/payments` | Manager |
| `POST` | `/api/rent/bulk` | Manager |
| `GET` | `/api/rent/export?month=YYYY-MM` | Manager |
| `GET` | `/api/alerts` | Manager |
| `GET` | `/api/alerts/count` | Manager |
| `POST` | `/api/alerts/:unitId/dismiss` | Manager |
| `GET` | `/api/requests` | Any signed-in user (contractors see their own) |
| `GET` | `/api/requests/units-lookup` | Any signed-in user |
| `POST` | `/api/requests` | Any signed-in user |
| `GET` | `/api/requests/:id` | Manager or assigned contractor |
| `PATCH` | `/api/requests/:id` | Manager or assigned contractor |
| `POST` | `/api/requests/:id/transition` | Manager or assigned contractor |
| `POST` | `/api/requests/:id/notes` | Manager or assigned contractor |
| `POST` | `/api/requests/:id/contractors` | Manager |
| `DELETE` | `/api/requests/:id/contractors/:contractorId` | Manager |

## Testing

```bash
cd backend
npm test
```

18 integration tests cover RBAC, the status machine, the immutable timeline, search/filter/sort/pagination, bulk rent classification (including duplicate rejection), CSV export, alerts, the dashboard, and the seed. They run against an in-memory MongoDB, so no external service is needed.

Frontend production build:

```bash
cd frontend
npm run build
```

## Project structure

```text
vasati/
├── backend/
│   ├── src/
│   │   ├── config/          # env and Mongo connection
│   │   ├── controllers/     # auth, units, rent, requests, alerts, dashboard
│   │   ├── middleware/      # JWT auth, RBAC, error handler
│   │   ├── models/          # User, Unit, RentPayment, MaintenanceRequest, MaintenanceEvent, AlertDismissal
│   │   ├── routes/          # Express route modules
│   │   ├── services/        # request lifecycle state machine
│   │   ├── utils/           # dates, grace period, CSV
│   │   ├── app.js           # Express app
│   │   ├── devDemo.js       # in-memory MongoDB demo server
│   │   ├── seed.js          # demo data
│   │   └── server.js        # entry point
│   ├── tests/api.test.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # fetch client with JWT
│   │   ├── components/      # brand, layout, status badges
│   │   ├── context/         # auth context
│   │   └── pages/           # landing, login, dashboard, units, requests, rent, alerts
│   ├── vercel.json          # SPA rewrite for Vercel
│   └── package.json
├── docs/                    # required assignment docs
├── PRD.md
├── README.md
├── SUBMISSION.md
└── render.yaml              # Render blueprint
```

## Configuration

Backend (`backend/.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/vasati` | MongoDB connection string |
| `JWT_SECRET` | dev fallback | JWT signing secret; set a long random value in production |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin (comma-separated list supported) |
| `RENT_GRACE_DAYS` | `1` | Days after the 1st before unpaid rent is overdue |

Frontend (`frontend/.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | API base URL |

Never commit `.env` files. The repo's `.gitignore` excludes them.

## Deployment

Live deployment:

- **Live application (Vercel):** https://frontend-beta-six-ovp0s1p021.vercel.app
- **Live API (Render):** https://vasati-api.onrender.com ([Health check](https://vasati-api.onrender.com/api/health))
- **GitHub repository:** https://github.com/adit-syntax/busy-assignment
- **Database:** MongoDB Atlas

*(Note: The Render free-tier API sleeps when idle; the first request after inactivity may take 30–60 seconds to wake up.)*

Deployment config included in the repo:

- `render.yaml` - Render Blueprint for the API and a static frontend.
- `frontend/vercel.json` - SPA rewrite for Vercel (`/* -> /index.html`).

If redeploying from scratch:

1. Push this folder to a public GitHub repository.
2. Create a free MongoDB Atlas cluster, add a database user, allow network access (`0.0.0.0/0` for the demo), and copy the `MONGO_URI`.
3. In Render, create a Web Service (root directory `backend`, build `npm install`, start `npm start`) or Blueprint from `render.yaml` and set `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGIN`.
4. After the API is live, run `npm run seed` once against `MONGO_URI`.
5. Set `VITE_API_URL` to the Render API URL and deploy `frontend/` to Vercel.

The full checklist, credentials, cold-start note, and reflection answers are in [SUBMISSION.md](SUBMISSION.md).

## Documentation

- [Architecture](docs/architecture.md)
- [Schema](docs/schema.md)
- [Plan](docs/plan.md)
- [Decisions](docs/decisions.md)
- [AI prompts](docs/ai-prompts.md)
- [Submission](SUBMISSION.md)
- [PRD](PRD.md)

## Assignment context

This repo implements all ten goals in the BUSY Infotech Assignment 07 brief. The five required docs are under `docs/`. The goal checklist, demo credentials, time spent, and reflection are in `SUBMISSION.md`.
