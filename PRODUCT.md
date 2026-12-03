# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Property managers at small rental portfolios who handle rent collection, maintenance requests, and contractor coordination. Maintenance contractors who need a short list of assigned jobs without access to rent or tenant finances.

## Product Purpose

Vasati keeps rent, maintenance, and contractor work in one place. It replaces spreadsheets and chat threads with a single record of units, payments, requests, and assignments. Success means a manager can see what needs attention and a contractor can complete assigned work without exposing financial data.

## Positioning

The same request and rent record serves two roles with server-enforced scope: managers see the portfolio, contractors see only assigned work. The maintenance lifecycle is enforced by the API, not just the UI, and every change is appended to a read-only timeline.

## Operating Context

Small property teams run monthly rent collection, track overdue units after a grace period, triage maintenance requests, assign one or more contractors, and keep a record for later reference. The demo runs with seeded data and two accounts.

## Capabilities and Constraints

- Manager and contractor roles with server-side authorization.
- Units with rent payments, archive/restore, and preserved history.
- Maintenance requests with a strict Reported -> Triaged -> Scheduled -> Resolved lifecycle.
- Contractor assignment; scheduling requires at least one contractor.
- Server-side search, filters, sorting, and pagination for requests.
- Bulk rent entry with matched, underpaid, overpaid, and unmatched classification.
- CSV rent-roll export.
- Month-aware rent alerts with dismissals.
- Dashboard metrics and an 8-week resolved trend.
- Append-only maintenance timeline.
- React + Vite frontend, Express + MongoDB backend. No payment processing, file uploads, notifications, or multi-tenant billing.

## Brand Commitments

Name: Vasati. Voice: plain, specific, calm. No hype, no invented customers, no fake proof. The product is a working demo for a small property team.

## Evidence on Hand

- Working seeded demo with manager and contractor accounts.
- Real product screens: dashboard, units, requests, request detail, bulk rent, alerts.
- Source and tests in the repository.
- No real customers, testimonials, press, or production usage data. Do not fabricate them.

## Product Principles

1. Show the work, not a claim.
2. Keep both roles on one record with server-enforced boundaries.
3. Make the next action obvious.
4. Preserve history; do not rewrite it.
5. Keep the surface calm enough to use every day.

## Accessibility & Inclusion

Standard web accessibility: keyboard focus, semantic headings, readable contrast, responsive layouts, and reduced-motion support.
