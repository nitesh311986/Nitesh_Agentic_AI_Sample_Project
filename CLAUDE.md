# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

EventHub is a full-stack event ticket booking platform built for QA training. Users browse events, book tickets, manage bookings, and create events. Each user operates in an isolated sandbox.

- **Frontend** (`frontend/`, port 3000): Next.js 14 App Router, React 18, TypeScript, Tailwind, React Query v5
- **Backend** (`backend/`, port 3001): Express, Prisma 5, MySQL 8+, JWT auth. Swagger UI at `/api/docs`
- **Tests** (`tests/`): Playwright E2E, Chromium only. There are no unit or API tests

The root, `frontend/` and `backend/` are separate npm packages, each with its own lockfile (not workspaces).

## Commands

```bash
# Setup (needs backend/.env and frontend/.env.local; copy the .example files)
npm install && npm run setup   # setup only covers backend + frontend, not root
npm run db:push                # Push schema without creating a migration
npm run migrate                # prisma migrate dev (interactive, creates a migration)
npm run seed                   # DELETES all user-created events and their bookings, then upserts test users + static events

npm run dev                    # Frontend + backend concurrently
npm run build                  # Frontend production build

# Tests (see the warning below about which environment they hit)
npm run test
npm run test:ui
npm run test:report
npx playwright test tests/<file>.spec.js --reporter=line
npx playwright test -g "TC-001" --reporter=line
docker compose run --build --rm tests   # Run the suite in the Playwright container

# PR checks that CI enforces
cd backend && npx prisma validate && npx prisma format   # CI fails if format changes the file
cd frontend && npx tsc --noEmit && npm run build
```

`npm run lint` runs `next lint`, but no ESLint config is committed, so it prompts for setup instead of linting.

## Tests run against the deployed site

`playwright.config.ts` sets `baseURL` to `https://eventhub.rahulshettyacademy.com`, and `tests/booking-management.spec.js` also hardcodes it in a `BASE_URL` constant. Local changes are **not** exercised by `npm run test` unless both are pointed at `http://localhost:3000`.

Tests share one account and clear its bookings. Tests within a file run serially, but separate spec files run in parallel workers by default, so specs that use the same account can interfere with each other (use `--workers=1` or another account).

## Backend Architecture

Routes → Controllers → Services → Repositories → Prisma. Business rules live in services. Services throw the typed errors in `src/utils/errors.js`, and `src/middleware/errorHandler.js` maps them (and Prisma error codes) to HTTP responses. A new error class must be registered there or it becomes a 500.

All `/api/events` and `/api/bookings` routes require a JWT. Services and repositories take `userId` explicitly, and the sandbox depends on it being passed: event queries return static events plus the user's own.

**Seat availability is computed per user, not stored.** `Event.availableSeats` normally does not change on booking. `withPersonalSeats` in `eventService.js` subtracts the current user's booked quantity on read, and `createBooking` does the same check. Cancelling just deletes the booking row, which restores the seats. One exception: when the booking limit forces pruning of a booking for the *same* event, `availableSeats` is permanently decremented. The README's description of atomic decrement/restore is outdated.

Route files carry Swagger JSDoc; update it when changing an endpoint.

## Frontend Architecture

- Pages use the React Query hooks in `lib/hooks/`, which call `lib/api/*Api.js`. Mutations invalidate `bookings` and/or `events` queries.
- Auth is client-side only: `AuthProvider` (`lib/hooks/useAuth.tsx`) keeps the JWT in `localStorage` as `eventhub_token`, and `AuthGuard` redirects to `/login`.
- **There are two API layers.** `client.js` (axios, attaches the JWT, redirects on 401) and `client.ts` (fetch, no auth) share a module path. Next.js resolves `.js` first, so `client.js` is what runs, while `tsc` type-checks against `client.ts`. Extend `eventsApi.js`/`bookingsApi.js`; `events.ts`/`bookings.ts` are older (only `bookingsApi.clearAll` is used, and `cancel` there calls a route that doesn't exist).

## Key Business Rules

- Max 6 user-created events; creating another deletes the oldest
- Max 9 bookings per user; creating another deletes the oldest, preferring one for a different event
- 1–10 tickets per booking
- Booking ref is `<first character of event title, uppercase>-XXXXXX`
- Refund eligibility is client-side only: 1 ticket = eligible, >1 = not eligible
- Viewing another user's booking returns 403, shown as "Access Denied"
- Static (seeded) events cannot be edited or deleted. The seed creates 3, not the 10 the README mentions

## Testing Conventions

- Test files go in `tests/` as `<feature-name>.spec.js`, in JavaScript, with step comments
- Locator priority: data-testid > role > label/placeholder > ID > CSS class
- No `page.waitForTimeout()`; use `expect().toBeVisible()`
- Tests must be self-contained (login → action → assert)
- Test account: `rahulshetty1@gmail.com` / `Magiclife1!` (the seed also creates `rahulshetty1@yahoo.com` with the same password, useful for cross-user tests)

Full standards are in the `playwright-best-practices` skill; business rules, API reference and UI selectors are in the `eventhub-domain` skill (both under `.claude/skills/`). Where the domain docs and code disagree, trust the code.

## Project Skills

- `/create-scenarios <area>`: functional test scenarios (see `docs/test-scenarios.md`)
- `/test-strategy <scenarios>`: assign scenarios to test pyramid layers (see `docs/test-strategy.md`)
- `/generate-tests <feature>`: write and validate Playwright tests
- `/review-tests <file>`: review test quality

## Deployment

Pushing to `main` runs the Playwright suite (`.github/workflows/playwright.yml`) and uploads the HTML report as an artifact. In the original `rahulshettyacademy/eventhub` repo only, it also deploys to production (`.github/workflows/deploy.yml`) after the CI checks pass; in any other copy the deploy is skipped. Database migrations are **not** applied by the deploy. CI's schema-drift job compares `schema.prisma` with the production database and fails on any difference, so a schema change must be applied manually on the server (`npx prisma migrate deploy`) before the PR can merge.

## Code Style

- Backend: CommonJS JavaScript with JSDoc
- Frontend: TypeScript for pages and hooks, Tailwind utility classes; many components are still `.jsx`
