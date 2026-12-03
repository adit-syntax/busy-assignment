# AI prompts

I used AI while building Vasati. These are the prompts I actually ran, grouped by task, with what I changed. Prompts are short on purpose.

## Planning and schema

**Prompt:** Read the assignment README and write a PRD for a MERN build. Cover all 10 goals, the folders, and the demo users.

**Result:** a full goal list, API list, and six MongoDB collections.

**Fix:** it set the rent grace period to 5 days in one place and 2 in another. I made `RENT_GRACE_DAYS` one env value and set the example to `1` so overdue alerts show up while testing early in the month.

## Backend models and auth

**Prompt:** Create the Mongoose models, JWT login, and role middleware. Keep it simple and server-enforced.

**Result:** working models and `MANAGER` / `CONTRACTOR` guards.

**Fix:** it gave `unitNumber` both `unique: true` and a separate unique index, which printed a duplicate index warning. I kept the index and removed the field option.

## Lifecycle and search

**Prompt:** Build the request status rules. Reopening a resolved request must go to Triaged. Add server-side search, filters, sorting, and paging with a total count.

**Result:** a clean transition table and one MongoDB aggregation using `$facet`.

**Fix:** the first version filtered where the contractor check should have been. I moved the contractor scope into the `$match` so a contractor can only ever load their own requests.

## Seed and tests

**Prompt:** Write a seed with realistic units, payments, and 8 weeks of resolved requests. Add node:test tests for RBAC, the status rules, bulk rent, and alerts.

**Result:** a full seed and a passing integration test suite.

**Fix:** the seed reset failed because `MaintenanceEvent.deleteMany()` hit the immutability hook. I reset with `MaintenanceEvent.collection.deleteMany()` in the seed only and left the hook on for normal app use.

## Frontend

**Prompt:** Build the React pages for dashboard, units, requests, bulk rent, and alerts. Keep it responsive.

**Result:** every app screen and a working sidebar.

**What went wrong:** the first pass looked like a generic admin template. Everything was the same white card on slate. I threw that styling out and rebuilt it around a brand palette and a real landing page. The pages also linked `/` as the dashboard, so I split the routes: `/` is the public landing page, `/dashboard` is the app.

## Landing page

**Prompt:** Build a landing page that feels like a real product, not a template. Use the existing stack, no new libraries. Make the ten features easy to scan and put the demo logins on the page.

**Result:** a long single file with a hero, product preview, feature grid, workflow section, roles, demo card, and FAQ.

**Fix:** the first hero tried to say everything at once. I cut it to one headline, one short paragraph, and two buttons. I also removed a fake "trusted by" logo strip, because there are no real customers and it would be dishonest.

## Final UI pass

**Prompt:** Remove decorative clutter, fake claims, em dashes, and the footer tech-stack line. Make the app pages share one set of components.

**Result:** a smaller design system in `index.css`, a shared `PageHeader`, and cleaner pages. I removed the grid and glow backgrounds, floating cards, fake stats, the display font, and the extra shadows. Every em dash became a hyphen, and the footer no longer lists the stack.

## Verification pass

**Prompt:** Check every README goal against the code, add tests for anything not covered, and remove leftover placeholder names.

**Result:** new tests for units and archiving, contractor-created requests, the full filter set, overpaid rent rows, the whole timeline, and the alert endpoints.

**What went wrong:** the new test showed a contractor getting a 403 when opening a request assigned to them. The detail endpoint loaded the contractor list before the permission check, so the ID comparison failed. I fixed the shared access helper to work with both raw IDs and populated users, and added a check so a duplicate row in one bulk upload cannot charge a unit twice.
