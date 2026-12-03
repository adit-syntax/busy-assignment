# Decisions

## 1. MongoDB with Mongoose instead of Postgres with Prisma

- **Chose:** MongoDB (Atlas for the hosted deploy) with Mongoose.
- **Rejected:** PostgreSQL and Prisma.
- **Why:** I am faster in plain JavaScript end to end, and the request plus timeline shape fits documents well. I still keep unique indexes and enums in Mongoose, so the data stays strict where it matters.

## 2. JWT in the Authorization header instead of cookies

- **Chose:** `/api/auth/login` returns a signed JWT, and the client sends `Authorization: Bearer <token>`.
- **Rejected:** HTTP-only `SameSite` cookies.
- **Why:** In the planned free-tier split, the React app runs on Vercel and the API on Render, so they are on different domains. Cross-site cookies are unreliable in strict browser settings. A bearer token works without a shared custom domain.
- **Later reversed:** my first notes used HTTP-only cookies. I switched before writing the auth middleware once I thought about the split hosting.

## 3. A small unit lookup for contractors

- **Chose:** a separate `GET /api/requests/units-lookup` that returns only `id`, `unitNumber`, and `address`.
- **Rejected:** letting contractors call `GET /api/units` and removing rent on the client.
- **Why:** contractors need to pick a unit when they create a request, but they must not see rent or tenant money. Keeping `/api/units` manager-only and giving contractors a tiny read endpoint is simpler and safer than trusting the frontend to hide fields.

## 4. Rent alert dismissals keyed by unit and month

- **Chose:** an `AlertDismissal` collection with a unique index on `(unitId, month)`.
- **Rejected:** a single `alertDismissed` boolean on the unit.
- **Why:** the brief says a dismissed alert must come back if rent is still unpaid in a later month. A per-month key does that without a cron job or a reset routine.

## 5. Block removing the last contractor from a scheduled job

- **Chose:** return `400` if removing a contractor would leave a `SCHEDULED` request with no contractor.
- **Rejected:** silently leaving it empty or moving it back automatically.
- **Why:** the lifecycle says scheduling needs a contractor. If I let the last one be removed, the request is in a state that could never have been reached legally. A clear error is better than a quiet rule break.

## 6. A custom landing page and design tokens instead of a UI kit

- **Chose:** a hand-built landing page and a small set of brand colors plus shared component classes in `index.css`, using only Tailwind and the icons already installed.
- **Rejected:** heavy component kits and animation libraries.
- **Why:** the app needs to look like one product, not a stock admin theme. A few tokens and shared classes do that with far less code and no extra dependency. It also keeps the JS bundle small, which matters on a free host.
