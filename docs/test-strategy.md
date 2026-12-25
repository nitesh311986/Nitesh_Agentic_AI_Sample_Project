# EventHub — Test Strategy

Generated: 2026-12-25
Input: `docs/test-scenarios.md` (184 scenarios)
Scope: Entire application

Each scenario has one **primary** layer, counted once. "Also covered by" lists deliberate extra coverage. ⚠ marks scenarios whose expected result differs from the current code or documentation; see the scenario for details.

---

## 1. Layer Distribution

| Layer | Scenarios | Focus | Target run time |
|---|---|---|---|
| **Unit** | 27 | Validators, reference and price logic, service branching, auth middleware | under 5 s |
| **API / Integration** | 64 | Database queries, isolation, limits, cascades, concurrency, HTTP contract | under 1 min |
| **Component** | 75 | Rendering, form behaviour, UI states, client cache | 2–4 min |
| **E2E** | 18 | Critical journeys through the full stack | 1–3 min |
| **Total** | **184** | | |

Run times are targets, not measurements: only 6 E2E tests exist today.

**Shape.** E2E is the narrow top, as it should be. Unit is not the widest layer by scenario count, for two reasons: most backend logic is a database query plus a small condition, and much of the application's behaviour is in React pages. Unit grows by test case rather than scenario, since one validator scenario becomes many table-driven cases. Forcing database behaviour into stubbed unit tests to improve the shape would only test the stubs.

---

## 2. What Has to Be Set Up First

Only Playwright is installed, and only E2E tests exist. The other layers need:

| Layer | Setup |
|---|---|
| Unit | Use Node's built-in runner: `node --test` in `backend/`. No new dependency. Keep files in `backend/test/`, **not** `tests/unit/`: Playwright's default pattern also matches `*.test.js`, so it would try to run them. Stub `src/config/database` or the repositories before loading a service |
| API | Playwright's `request` fixture against `http://localhost:3001/api`, with local MySQL and `npm run seed` |
| Component | Playwright with `page.route()` against `npm run dev`. This drives whole pages, since `BookingForm`, `RefundEligibility` and similar are not exported. Use `page.clock` for the 4 s refund check and 4.5 s toast |
| E2E | Existing setup |

**Separate the environments.** `playwright.config.ts` has one project pointing at the live site, and CI runs everything in `tests/` against it on each push to `main`. Adding API and component tests without changing this would run them against production. Define one Playwright project per layer, with the base URL taken from an environment variable, and let the live-site job run only the E2E project.

**Never run these against the live site:**

- TC-125, TC-101 and TC-401: the same-event fallback permanently lowers a seat count. On a seeded event that affects every user.
- TC-424 and TC-425: concurrency tests.
- TC-421, TC-422 and TC-423: may cause 500 errors.
- Any test that registers an account per run: there is no endpoint to delete users.

TC-210 is the exception: it only has value against a deployed environment, sends one read-only request, and needs the owner's permission.

**Test data.** Locally, register a unique user per API or E2E test. That gives a clean sandbox and allows parallel runs. The two shared accounts are published in this repository, so on the live site anyone can change their bookings mid-test.

**Known defects.** Write the test for the intended behaviour and mark it `test.fail()` (Playwright) or `todo` (`node --test`) with the TC number. The suite stays green, and a Playwright test marked this way reports when the bug is fixed.

---

## 3. Layer Assignments

### Unit (27)

No database, network or browser. Services are tested with stubbed repositories.

**`backend/test/bookingService.test.js`** — `bookingService` with stubbed repositories

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-102 | P0 | Booking reference first character matches event title first character | `randomRef` bookingService.js:11 (via `createBooking`) | Title "World Tech Summit" → ref starts `W-` | E2E (exists), API TC-120 |
| TC-106 | P0 | Total price is calculated as price × quantity | `createBooking` bookingService.js:68 | price "1499.00" × 3 → 4497 | API TC-121, Component TC-526 |
| TC-120 | P0 | Booking reference format | `randomRef` bookingService.js:11 | Ref matches `^[A-Z]-[A-Z0-9]{6}$` | API |
| TC-405 | P2 | Booking reference uniqueness — collision retry mechanism | `generateUniqueRef` bookingService.js:21 | `findByRef` stub collides once → retried; collides 10 times → timestamp ref | — |
| TC-408 | P2 | Event title starting with a number — booking ref prefix is uppercase of that character | `randomRef` bookingService.js:12 | "100 Days Festival" → `1-` | — |
| TC-428 | P2 | Lowercase title gives an uppercase ref prefix | `randomRef` bookingService.js:12 | "jazz night" → `J-` | — |
| TC-429 ⚠ | P3 | Title starting with an emoji | `randomRef` bookingService.js:12 | "🎉 Party" → prefix is a whole character | — |
| TC-124 ⚠ | P0 | A rejected booking must not delete an existing booking | `createBooking` bookingService.js:70-95 | 9 bookings and a missing event, or too few seats → `delete` stub never called | API |
| TC-303 | P1 | Create booking for non-existent event returns 404 | `createBooking` bookingService.js:83 | Event stub returns null → `NotFoundError` | API TC-215 |
| TC-302 | P0 | Create booking with insufficient seats returns 400 | `createBooking` bookingService.js:88 | 0 seats left → `InsufficientSeatsError` with counts in the message | API |
| TC-410 | P0 | Book one more than the remaining seats | `createBooking` bookingService.js:88 | 3 left, 4 requested → error; 3 requested → success | API TC-409 |
| TC-412 | P0 | The 9th booking does not prune | `createBooking` bookingService.js:70 | Count 8 → no delete; count 9 → one delete | API TC-100 |

**`backend/test/eventService.test.js`** — `eventService` with stubbed repositories

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-114 | P0 | Static events cannot be edited | `updateEvent` eventService.js:76 | Static event → `ForbiddenError`; `update` stub not called | API |
| TC-115 | P0 | Static events cannot be deleted | `deleteEvent` eventService.js:96 | Static event → `ForbiddenError`; `delete` stub not called | API |
| TC-413 | P0 | The 6th event does not prune | `createEvent` eventService.js:48 | Count 5 → no delete; count 6 → one delete | API TC-110 |

**`backend/test/authService.test.js`** — `authService` with a stubbed `userRepository`

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-224 | P1 | Login failure does not reveal whether the email exists | `login` authService.js:27 | Unknown email and wrong password give the same message | — |

**`backend/test/validators.test.js`** — Validator chains run against plain `req` objects

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-304 | P1 | Create booking with missing required fields returns 400 | `validateCreateBooking` bookingValidator.js:15 | Each required field omitted in turn | API: one 400 smoke case |
| TC-305 | P1 | Create booking with quantity = 0 or negative returns 400 | `validateCreateBooking` bookingValidator.js:40 | Quantity 0 and −1 rejected, 1 accepted | — |
| TC-306 | P1 | Create booking with quantity > 10 returns 400 | `validateCreateBooking` bookingValidator.js:40 | Quantity 11 rejected, 10 accepted | — |
| TC-320 | P1 | Booking API rejects invalid customer data | `validateCreateBooking` bookingValidator.js:15 | Bad name, email and phone each name the field | — |
| TC-321 ⚠ | P2 | Phone must contain digits | `validateCreateBooking` bookingValidator.js:35 | Phone "----------" rejected | — |
| TC-417 | P2 | Name and phone length boundaries | `validateCreateBooking` bookingValidator.js:24,35 | Name 1/2 characters, phone 9/10 digits | — |
| TC-419 ⚠ | P2 | Customer email is stored as entered | `validateCreateBooking` bookingValidator.js:29 | `req.body.customerEmail` is unchanged after validation | — |
| TC-315 | P1 | Create event with missing required fields | `validateCreateEvent` eventValidator.js:16 | Each required field omitted in turn | API: one 400 smoke case |
| TC-316 | P0 | Create event with a past date | `validateCreateEvent` eventValidator.js:42 | Yesterday rejected, tomorrow accepted | Component (form message) |
| TC-317 | P1 | Create event with invalid numbers | `validateCreateEvent` eventValidator.js:49,53 | Negative and text price; 0 and 1.5 seats | — |

**`backend/test/authMiddleware.test.js`** — `authMiddleware` with fake `req`, `res`, `next`

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-209 | P0 | Tampered, malformed or expired token is rejected | authMiddleware.js:4 | Bad signature, expired token, missing `Bearer ` → 401; `next` not called | API TC-207 |

### API / Integration (64)

Real Express app and MySQL. Covers query behaviour, cascades, middleware wiring, isolation and concurrency.

**`tests/api/auth.api.spec.js`** — Authentication

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-223 | P0 | Passwords are never returned | `POST /register`, `POST /login`, `GET /me` | No password field or hash in any body | — |
| TC-225 ⚠ | P1 | Password strength is enforced by the API | `validateAuth` authRoutes.js:7 | `aaaaaa` → 400 | — |
| TC-314 | P1 | Auth API rejects invalid input | `validateAuth` authRoutes.js:7 | Bad input → 400 with `details` | — |
| TC-326 ⚠ | P2 | Non-string password is a client error | `validateAuth` authRoutes.js:7 | Numeric password → 400 | — |
| TC-312 ⚠ | P0 | Register with an existing email | `authService.register` authService.js:18 | Second registration refused with "Email already registered" | Component (toast) |
| TC-420 | P2 | Email uniqueness ignores case | `userRepository.findByEmail` | Same email in different case refused | — |
| TC-210 | P0 | Token signed with the repository's fallback secret is rejected | `JWT_SECRET` in config/env.js | Token signed with the fallback secret → 401 | — |

**`tests/api/events.api.spec.js`** — Events

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-013 | P1 | Search events by title, description or venue | `eventRepository.findAll` | Match on title, description and venue | Component (URL state) |
| TC-014 | P1 | Filter events by category | `eventRepository.findAll` | `category` filter | Component (URL state) |
| TC-015 | P1 | Filter events by city | `eventRepository.findAll` | `city` filter | Component (URL state) |
| TC-430 | P1 | Combined search, category and city filters | `eventRepository.findAll` (`where.AND`) | All filters combined keep the ownership rule | — |
| TC-126 | P2 | Events are listed static first, then newest | `eventRepository.findAll` ordering | Static first, then newest | — |
| TC-222 | P1 | SQL metacharacters in search are harmless | `eventRepository.findAll` | `' OR 1=1 --` → 200, empty list | — |
| TC-110 | P0 | Creating a 7th event replaces the oldest own event | `eventService.createEvent` eventService.js:48 | 7th event removes the oldest; count stays 6 | Unit TC-413 |
| TC-111 | P1 | Static events do not count toward the 6-event limit | `eventRepository.countUserDynamic` | Static events not counted | — |
| TC-112 | P1 | Pruning an event also deletes its bookings | Schema `onDelete: Cascade` | Pruned event's booking → 404 | — |
| TC-113 | P0 | Deleting an event cascades to its bookings | Schema `onDelete: Cascade` | Deleted event's bookings are gone | — |
| TC-117 | P0 | Seat availability is per user | `withPersonalSeats` eventService.js:6 | A sees N − 2, B sees N | — |
| TC-123 ⚠ | P0 | Changing total seats updates availability | `updateEvent` eventService.js:73 | Seats 10 → 20 gives `availableSeats` 20 | — |
| TC-322 | P1 | Update or delete a non-existent event | `updateEvent`, `deleteEvent` | Missing id → 404 | — |
| TC-323 | P2 | Partial event update | `PUT /api/events/:id` | Partial body → 400 | — |
| TC-414 | P2 | Free event | `createEvent`, `createBooking` | Price 0 accepted, total 0 | — |
| TC-421 ⚠ | P2 | Text longer than the column limit | VARCHAR(191) columns | 192-character title → 400 | — |
| TC-422 ⚠ | P3 | Numbers above the database limits | DECIMAL(10,2) and INT columns | Overflow → 400 | — |
| TC-423 ⚠ | P2 | Pagination parameter boundaries | `getEvents` eventService.js:23 | `page` and `limit` boundaries | — |

**`tests/api/bookings.api.spec.js`** — Bookings

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-007 | P1 | Lookup booking by reference via API | `getBookingByRef` bookingService.js:61 | 200 with nested event | — |
| TC-100 | P0 | FIFO pruning — 10th booking replaces oldest booking from a different event | `createBooking` bookingService.js:70 | 10th booking removes the oldest for another event | Unit TC-412 |
| TC-400 | P0 | Exactly 9 bookings — adding a 10th prunes oldest from a DIFFERENT event (preferred) | `findOldestUserBookingExcludingEvent` | Oldest is for the same event → next oldest is removed instead | — |
| TC-101 | P1 | FIFO pruning — same-event fallback permanently burns a seat | `createBooking` bookingService.js:96 | Same-event fallback, on the user's own event | — |
| TC-401 | P1 | Exactly 9 bookings all from same event — 10th triggers same-event fallback and burns seat | `createBooking` bookingService.js:96 | Duplicate of TC-101; one test covers both | — |
| TC-107 | P1 | Bookings page shows max 10 bookings per page (pagination) | `getBookings` bookingService.js:37 | Response shape and `limit` | — |
| TC-407 | P2 | Pagination on bookings list (API) — page 2 with partial results | `getBookings` bookingService.js:37 | 9 bookings, `page=2&limit=5` → 4 rows | — |
| TC-108 | P1 | Cancelling a booking releases seat count for dynamic events (computed) | `cancelBooking` bookingService.js:126 | Own event's seats restored | — |
| TC-118 | P1 | Cancelling a static-event booking restores the seats | `cancelBooking` bookingService.js:126 | Static event's seats restored | — |
| TC-119 | P1 | The same user can book the same event repeatedly | `createBooking` | Two bookings, summed seats | — |
| TC-121 | P0 | Total price is computed by the server | `createBooking` | Submitted `totalPrice` ignored | Unit TC-106 |
| TC-301 | P1 | GET /api/bookings/:id with non-existent ID returns 404 | `getBookingById` bookingService.js:56 | 404 with message | Component TC-300 |
| TC-307 | P1 | Cancel a booking that has already been cancelled returns 404 | `cancelBooking` bookingService.js:128 | Second cancel → 404 | — |
| TC-328 | P2 | Look up a non-existent booking reference | `getBookingByRef` bookingService.js:63 | Unknown ref → 404 | — |
| TC-406 | P2 | Clear all bookings when only one booking exists | `clearAllBookings` bookingService.js:121 | Message "1 booking(s) cleared" | E2E TC-004 |
| TC-409 | P0 | Book exactly the last remaining seats | `createBooking` bookingService.js:88 | Booking all 3 seats leaves 0 | Component TC-516 |
| TC-424 ⚠ | P1 | Simultaneous bookings for the last seat | `createBooking` | 2 parallel requests for 1 seat → one 201 | — |
| TC-425 ⚠ | P2 | Simultaneous bookings at the 9-booking limit | `createBooking` | Parallel requests at 8 bookings → at most 9 | — |
| TC-427 ⚠ | P1 | Booking an event whose date has passed | `createBooking` | Blocked: product decision on past events | — |

**`tests/api/security.api.spec.js`** — Access control and isolation (two users)

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-201 | P0 | Cross-user booking access returns 403 via API | `getBookingById` bookingService.js:57 | 403 | E2E TC-200 |
| TC-202 ⚠ | P0 | Cross-user booking cancellation is refused via API | `cancelBooking` bookingService.js:128 | 404, and the owner can still read the booking | — |
| TC-206 | P1 | Cross-user booking lookup by ref returns 403 | `getBookingByRef` bookingService.js:64 | 403 | — |
| TC-203 | P0 | Unauthenticated access to bookings list returns 401 | authMiddleware on `GET /bookings` | 401 | Unit TC-209 |
| TC-204 | P0 | Unauthenticated access to booking detail returns 401 | authMiddleware on `GET /bookings/:id` | 401 | Unit TC-209 |
| TC-205 | P0 | Unauthenticated DELETE /api/bookings returns 401 | authMiddleware on `DELETE /bookings` | 401, nothing deleted | Unit TC-209 |
| TC-207 | P0 | Unauthenticated access to every events endpoint | authMiddleware on all `/events` routes | 401 for 5 method and path pairs | Unit TC-209 |
| TC-208 | P0 | Unauthenticated booking creation and single cancel | authMiddleware on `POST` and `DELETE /bookings/:id` | 401, no side effect | Unit TC-209 |
| TC-213 | P0 | Another user's event is not visible | `eventRepository.findById(id, userId)` | Absent from list; 404 by id | — |
| TC-214 | P0 | Another user's event cannot be edited or deleted | `updateEvent`, `deleteEvent` | 404; event unchanged | — |
| TC-215 | P0 | Another user's event cannot be booked | `createBooking` bookingService.js:83 | 404; no booking | — |
| TC-216 | P0 | Clear all affects only the current user | `bookingRepository.deleteAllForUser` | Other user's bookings remain | — |
| TC-217 | P0 | Bookings list contains only own bookings | `bookingRepository.findAll` | Only own rows, also with `eventId` | — |
| TC-219 | P0 | Protected fields cannot be set when creating an event | `createEvent` payload | `isStatic`, `userId`, `availableSeats` ignored | — |
| TC-220 | P0 | Protected fields cannot be set when creating a booking | `createBooking` data | `userId`, `status`, `bookingRef` ignored | — |
| TC-125 ⚠ | P0 | One user's bookings must not reduce seats for others | `decrementSeats` bookingService.js:96 | User B's seat count unchanged | — |

**`tests/api/platform.api.spec.js`** — App-level behaviour

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-024 | P2 | Health and config endpoints respond without a token | app.js:62, app.js:96 | Health and config: 200 without a token | — |
| TC-324 ⚠ | P2 | Non-numeric ids are client errors | Repositories, errorHandler.js | `abc` as an id → 4xx | — |
| TC-325 ⚠ | P2 | Malformed JSON is a client error | errorHandler.js | Malformed JSON → 400 | — |
| TC-327 | P3 | Unknown API route | app.js:103 | Unknown route → 404 | — |

### Component (75)

Real Next.js page in Chromium with every API call mocked by `page.route()`. No backend. The tests seed `localStorage.eventhub_token` and mock `GET /api/auth/me`.

**`tests/component/auth.spec.js`** — `LoginPage`, `RegisterPage`, `AuthGuard`, `AuthProvider`

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-309 ⚠ | P0 | Login with a wrong password | login/page.tsx:43 | Mock a login failure → toast, no token stored | API: status code |
| TC-310 | P2 | Failed login with a demo email shows the sample-credentials warning | login/page.tsx:52 | Demo email failure → inline warning, no toast | — |
| TC-311 | P1 | Login form validation | login/page.tsx:36 | Field messages; no request sent | — |
| TC-313 | P1 | Register form validation | register/page.tsx:33 | One case per rule; mismatch | — |
| TC-416 | P2 | Password length boundaries | register/page.tsx:24, login/page.tsx:36 | Lengths 7/8 and 5/6 | — |
| TC-524 | P2 | Live password checklist | register/page.tsx:24 | Each rule turns green and back | — |
| TC-525 | P2 | Auth buttons show progress | login and register pages | Delayed response → progress text, disabled | — |
| TC-536 | P3 | Explore links follow the feature flag | login/page.tsx:19 | Flag true and false | API TC-024 |
| TC-211 | P0 | Protected pages redirect to login | AuthGuard.tsx:9 | 7 protected paths redirect without a token | — |
| TC-212 | P1 | Expired session redirects to login | client.js 401 interceptor | Mock 401 → `/login`, token removed | — |
| TC-011 | P1 | Session survives a page reload | useAuth.tsx:22 | Token and mocked `/me` 200 → stays on page | E2E TC-009 (reload step) |
| TC-330 ⚠ | P1 | A temporary server failure does not log the user out | useAuth.tsx:40 | Mock `/me` 500 → token kept | — |

**`tests/component/events.spec.js`** — `EventsPage`, `EventCard`, `EventFilters`, `HomePage`, `EventDetailPage`

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-016 | P0 | View event details | events/[id]/page.tsx:160 | All fields rendered | E2E TC-017 |
| TC-023 | P2 | Home page navigation and featured events | app/page.tsx:8 | `limit=6` requested; link works | — |
| TC-221 | P1 | Script content is displayed as text | React rendering of titles and names | Script strings shown as text; no dialog event | — |
| TC-329 | P1 | Event page for a non-existent id | events/[id]/page.tsx:160 | Mock 404 → "Event not found" | — |
| TC-431 | P2 | Search containing special characters | EventFilters.jsx:39 | `R&B #1` encoded and restored | — |
| TC-432 ⚠ | P2 | Event in a city missing from the filter list | EventFilters.jsx `CITIES` | Custom city can be filtered | — |
| TC-434 ⚠ | P2 | Image URL without https | EventCard.jsx:52 | Mock http and scheme-less image URLs → page still renders | Unit (`validateCreateEvent`) |
| TC-511 | P2 | Events list loading state | events/page.tsx:14 | 12 skeletons | — |
| TC-512 | P1 | Events list empty state | events/page.tsx:14 | Empty list message | — |
| TC-513 | P1 | Events list error state and retry | events/page.tsx:14 | Fail, then Retry succeeds | — |
| TC-514 | P1 | Sandbox banner appears with more than 5 events | events/page.tsx:14 | 5 events → no banner; 6 → banner | — |
| TC-516 | P0 | Sold-out event display | EventCard.jsx:53, events/[id]/page.tsx:83 | 0 seats → both pages disabled | API TC-409 |
| TC-517 | P2 | Low-seat indicator | EventCard.jsx:26 | 11, 10 and 1 seats | — |
| TC-518 | P2 | "Featured" label only on static events | EventCard.jsx:52 | Badge only when `isStatic` | — |
| TC-520 | P2 | Clear filters button | EventFilters.jsx:53 | Clears inputs and URL | — |
| TC-521 | P2 | Search is debounced | useDebounce.js:9 | One request after typing stops | — |
| TC-522 ⚠ | P1 | Direct link to a later events page | EventFilters.jsx mount effect | `?page=2` survives load and Back | — |
| TC-523 ⚠ | P2 | Browser Back keeps filter inputs in sync | EventFilters.jsx:28 | Dropdown follows browser Back | — |

**`tests/component/booking-form.spec.js`** — `BookingForm`, `BookingConfirmation`

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-319 | P1 | Booking form validation | events/[id]/page.tsx:88 | Inline errors; no request sent | Unit TC-320 |
| TC-402 | P1 | Booking with quantity = 1 (minimum) — full happy path | events/[id]/page.tsx:69 | "−" disabled at 1; POST body has `quantity: 1` | E2E TC-006 |
| TC-403 | P1 | Booking with quantity = 10 (maximum) | events/[id]/page.tsx:81 | "+" disabled at 10; POST body has 10 | Unit TC-306 |
| TC-411 | P1 | Quantity picker is capped by remaining seats | events/[id]/page.tsx:81 | 3 seats → stops at 3 | — |
| TC-415 ⚠ | P1 | Prices with cents are displayed exactly | events/[id]/page.tsx `fmt_price` | $49.99 and $149.97 | — |
| TC-418 ⚠ | P2 | Name padded with spaces | events/[id]/page.tsx:88 | " A" → inline error | — |
| TC-426 | P1 | Double-click on "Confirm Booking" | events/[id]/page.tsx:97 | Delayed POST, double-click → one request | — |
| TC-526 | P1 | Price summary follows quantity | events/[id]/page.tsx:69 | Total follows quantity | Unit TC-106 |

**`tests/component/booking-ui.spec.js`** — `BookingsPage`, `BookingDetailPage`, `BookingCard`, dialogs

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-005 | P2 | Navigate back to bookings list from detail page | bookings/[id]/page.tsx:91 | Back button opens `/bookings` | — |
| TC-021 | P1 | Cancel a booking from the bookings list card | BookingCard.jsx:35 | DELETE sent; card disappears | E2E TC-003 |
| TC-103 | P0 | Refund eligibility — single ticket booking is eligible | `RefundEligibility` bookings/[id]/page.tsx:21 | Quantity 1 → eligible | — |
| TC-104 | P0 | Refund eligibility — multi-ticket booking is NOT eligible | `RefundEligibility` | Quantity 3 → not eligible, count shown | — |
| TC-404 | P1 | Refund eligibility boundary — quantity = 2 is NOT eligible (just above threshold) | `RefundEligibility` | Quantity 2 → not eligible | — |
| TC-105 | P1 | Refund eligibility spinner shows for approximately 4 seconds | `RefundEligibility` | Spinner before 4s, result after; use `page.clock` | — |
| TC-508 | P2 | Refund eligibility — "Check eligibility" button hidden after result shown | `RefundEligibility` | Button → spinner → result | — |
| TC-109 | P2 | Bookings list shows "Clear all bookings" button whenever bookings exist | bookings/page.tsx:14 | Button visible with bookings | — |
| TC-122 ⚠ | P1 | Changing an event's price does not change past bookings | bookings/[id]/page.tsx:91 | Mock price 150, total 200, quantity 2 → figures agree | API: `totalPrice` unchanged after price edit |
| TC-300 | P1 | Navigate to non-existent booking ID shows "Booking not found" | bookings/[id]/page.tsx:91 | Mock 404 → "Booking not found" | API TC-301 |
| TC-308 | P2 | Bookings page shows error state when server is unreachable | bookings/page.tsx:14 | Mock 500 → error state and Retry | — |
| TC-331 ⚠ | P2 | Clear all bookings fails on the server | `handleClearAll` bookings/page.tsx:27 | Mock 500 → error shown, button enabled | — |
| TC-500 | P1 | Bookings list shows skeleton loading state while fetching | bookings/page.tsx:14 | 5 skeletons | — |
| TC-501 | P1 | Bookings list shows empty state when user has no bookings | bookings/page.tsx:14 | Empty state and link | — |
| TC-502 | P2 | Booking detail page shows loading spinner while fetching | bookings/[id]/page.tsx:91 | Spinner while loading | — |
| TC-503 | P0 | Cancel booking confirmation dialog appears before deletion | ConfirmDialog.jsx:5 | Title, ref and seat count shown | E2E TC-003 |
| TC-504 | P1 | Cancel booking dialog close without confirming does NOT cancel | bookings/[id]/page.tsx:91 | "Cancel" → no DELETE request | — |
| TC-507 | P2 | "Clear all bookings" button shows "Clearing..." while in progress | bookings/page.tsx:27 | "Clearing…" and disabled | — |
| TC-509 | P0 | Booking detail shows "Access Denied" state for 403 errors | bookings/[id]/page.tsx:91 | Mock 403 → "Access Denied", not "not found" | E2E TC-200 |
| TC-510 | P2 | Bookings page pagination UI renders when total exceeds page size | Pagination.jsx:3 | `totalPages: 3` → controls; URL gets `page=2` | — |
| TC-515 ⚠ | P2 | Bookings page sandbox banner | bookings/page.tsx:14 | Blocked: rule or page must change | — |
| TC-527 ⚠ | P2 | Cancelled booking is not shown from cache | useBookings.ts:35 | Stateful mock: Back after cancel → not found | — |
| TC-528 ⚠ | P2 | Seats refresh after clearing all bookings | bookings/page.tsx:27, useEvents.ts:7 | Stateful mock: events refetched after clear-all | — |
| TC-529 | P3 | "Clear all bookings" when there are none | bookings/page.tsx:14 | Empty list and clear-all → no error | — |
| TC-530 | P1 | Dismissing the clear-all prompt | bookings/page.tsx:27 | Dismiss prompt → no DELETE request | — |
| TC-532 | P2 | Dialogs close by Escape, backdrop and X | Modal.jsx:5 | Escape, backdrop and X | — |
| TC-533 ⚠ | P3 | Escape while a cancellation is in progress | ConfirmDialog.jsx:5, Modal.jsx:5 | Escape while pending → no page error | — |
| TC-537 | P3 | Success toast disappears | Toast.tsx:28 | Gone after 4.5s (`page.clock`) or on × | — |

**`tests/component/admin.spec.js`** — `AdminEventsPage`, `EventForm`, `AdminBookingsPage`, `Navbar`

| TC | Pri | Scenario | Target | Check | Also covered by |
|---|---|---|---|---|---|
| TC-022 | P1 | View and cancel a booking from the admin bookings page | admin/bookings/page.tsx:67 | Modal content; cancel sends DELETE | — |
| TC-318 ⚠ | P2 | Create event with an invalid image URL | EventForm.jsx:63 | Bad image URL → message on the field | Unit (`validateCreateEvent`) |
| TC-332 | P2 | Failed event delete is rolled back | admin/events/page.tsx:45 | Mock 500 → row returns, error toast | — |
| TC-433 ⚠ | P2 | Remove an event's image | EventForm.jsx:76 | PUT body clears `imageUrl` | — |
| TC-435 | P3 | Delete the event currently being edited | admin/events/page.tsx:45 | Form resets when its event is deleted | — |
| TC-519 | P1 | Static events are read-only in the admin table | admin/events/page.tsx:23 | "Read-only" on static rows only | Unit TC-114, TC-115 |
| TC-531 | P2 | Admin bookings status filter | admin/bookings/page.tsx:67 | Sends `status`; empty state | — |
| TC-534 | P2 | Cancel edit | admin/events/page.tsx:42 | Form cleared; no request | — |
| TC-535 ⚠ | P2 | Navbar state | Navbar.jsx:17 | Highlight, outside click, mobile menu | — |

### E2E (18)

Real browser, frontend, backend and database. Only journeys whose value is the integration itself.

**`tests/booking-management.spec.js`** — Booking journeys (existing file)

| TC | Pri | Scenario | Journey | Status and notes | Also covered by |
|---|---|---|---|---|---|
| TC-001 | P0 | View bookings list with existing bookings | Login → book → `/bookings` | Exists | — |
| TC-002 | P0 | View single booking detail page | Login → book → list → detail | Exists; add price and total assertions | — |
| TC-505 | P2 | Booking detail breadcrumb displays the booking reference | Same journey as TC-002 | Add: the existing assertion checks the header, not the breadcrumb | — |
| TC-003 | P0 | Cancel a single booking from the detail page | Detail → cancel → list | Exists | API TC-307 |
| TC-506 | P0 | Cancel booking success — toast and redirect | Same journey as TC-003 | Exists inside TC-003 | — |
| TC-004 | P0 | Clear all bookings from the bookings list page | Clear all → empty state | Exists | API TC-406 |
| TC-006 | P1 | Navigate to bookings via "View My Bookings" after completing a booking | Book → "View My Bookings" | Exists | — |
| TC-017 | P0 | Book an event end to end | Events list → detail → quantity 2 → confirm → list | New; assert total = price × 2 | Unit TC-106 |
| TC-116 ⚠ | P0 | Seat count drops immediately after booking | Book → `/events` → detail without reloading | New; expected to fail today | API TC-117 |

**`tests/auth.spec.js`** — Authentication and session journeys

| TC | Pri | Scenario | Journey | Status and notes | Also covered by |
|---|---|---|---|---|---|
| TC-008 | P0 | Register a new account | Register → home | New | API |
| TC-009 | P0 | Log in with valid credentials | Login → home → reload | New; the reload step also proves TC-011 with a real token | — |
| TC-010 | P0 | Log out | Logout → protected page → login | New | Component TC-211 |
| TC-200 | P0 | Cross-user booking access returns "Access Denied" (UI) | User A books → User B opens the URL | New; two browser contexts | API TC-201, Component TC-509 |
| TC-218 ⚠ | P0 | Previous user's data is not shown after switching accounts | User A logs out → User B logs in, same tab | New; no `page.goto` after login, or the cache is cleared and the bug hidden | — |

**`tests/event-management.spec.js`** — Event journeys

| TC | Pri | Scenario | Journey | Status and notes | Also covered by |
|---|---|---|---|---|---|
| TC-012 | P0 | Browse the events list | Login → `/events` | New; static and own events listed | API TC-213 |
| TC-018 | P0 | Create an event from the admin page | Create → table → `/events` | New | API TC-110 |
| TC-019 | P0 | Edit an own event | Edit → table shows new values | New | — |
| TC-020 | P0 | Delete an own event | Delete → detail shows not found | New | API TC-113 |

---

## 4. Decision Rationale — Contested Assignments

**Validation (TC-304, 305, 306, 315, 316, 317, 320, 321, 417, 419): Unit instead of API.**
`validateCreateBooking` and `validateCreateEvent` are exported and need only a `req` object. One API smoke test per route proves the validator is connected; repeating every case over HTTP adds nothing.

**Auth input checks (TC-225, 314, 326): API, although they are simple logic.**
`validateAuth` is a private function in `authRoutes.js:7`, unlike the other two validators. Moving it to `src/validators/` would let these move down to Unit.

**Reference format (TC-102, 120, 405, 408, 428, 429): Unit.**
`randomRef` and `generateUniqueRef` are not exported, so call `createBooking` with stubbed repositories and inspect the result. TC-405 can only be tested here, as a collision cannot be produced on demand against a real database.

**Pruning limits (TC-100, 110, 412, 413): split between Unit and API.**
The threshold (`count >= 9`, `count >= 6`) is a branch, so TC-412 and TC-413 are Unit. Which row is oldest is decided by `orderBy` and `not` in Prisma, which a stub cannot prove, so TC-100 and TC-110 are API.

**Lost booking on a failed request (TC-124): Unit, repeated at API.**
The defect is the order of calls inside `createBooking`, which a stub shows exactly. It loses user data, so an API test also confirms all 9 bookings survive.

**Static event protection (TC-114, 115): Unit, repeated at API.**
The guard is a one-line branch. The API repeat confirms the error becomes a 403.

**Same-event fallback (TC-101, 401 against TC-125): API, on different events.**
These conflict if they use the same event: TC-101 and 401 expect the seat to be lost, TC-125 says other users must not be affected. Run TC-101 and 401 on the user's own event and TC-125 on a static one. Whether losing a seat is wanted at all is a product question; the domain rules do not mention it.

**Cross-user booking access (TC-200, 201, 509): one layer each.**
API proves the 403. Component proves the page shows "Access Denied" rather than "not found" for a mocked 403, so TC-509 moves down from E2E. TC-200 stays E2E as the single proof that both halves work together.

**Account switching (TC-218): E2E.**
Mocked responses would work, but this is a P0 privacy issue spanning real logout, login, token and cache. The user must switch by clicking, because a page reload clears the cache and hides the bug.

**Cache behaviour (TC-116 E2E; TC-527, 528 Component).**
All three concern missing query invalidation. TC-116 is a P0 domain rule on the main journey, so it gets the full stack. The other two need only a mock that changes its answer after the DELETE.

**Cancel dialog (TC-503, 504, 021): Component, moved down from E2E.**
The old strategy said dialogs need a live DOM; component tests here run in a real browser and have one. TC-003 already covers the real cancellation.

**Quantity limits (TC-402, 403, 411): Component, moved down from E2E.**
They check disabled buttons and the submitted number. The server limits are TC-305 and TC-306.

**Login and registration errors (TC-309, 312): different primary layers.**
For a wrong password the risk is in the page (toast, no redirect, no token), so Component. For a duplicate email the risk is the uniqueness rule, so API. Avoid asserting the exact status code until the mismatch with the API reference (documented 401 and 409, actual 400) is settled.

**Redirects without a session (TC-211, 212): Component.**
`AuthGuard` and the 401 interceptor run entirely in the browser. TC-010 covers one real case.

**Script content (TC-221): Component.**
The risk is in rendering, and a mocked title reaches the same code. It also avoids storing script text in a shared database.

**Refund check (TC-103, 104, 105, 404, 508): Component.**
It is client-side only, with no API call. `page.clock` removes the 4-second wait.

---

## 5. Anti-Patterns

### In the existing tests (`tests/booking-management.spec.js`)

| Finding | Effect | Fix |
|---|---|---|
| TC-002's breadcrumb step uses `span.font-mono.font-bold`, which matches the header badge (`[id]/page.tsx:157`), not the breadcrumb (`:150`) | TC-505 looks covered but is not | Scope the locator to the breadcrumb `nav` |
| `bookEvent` filters cards by `book-now-btn` to skip sold-out events, but sold-out cards have the same test id with the text "Sold Out" (`EventCard.jsx:111`) | Fails if the first card is sold out | Filter by the text "Book Now" |
| Every test logs in, clears bookings and most book through the UI | Slow, and a login or booking fault fails every test | Set up through the API; keep one UI login test and one UI booking test |
| All tests share one published account and clear its bookings | Interference between spec files, CI runs and other people | Unique user per test locally; one worker on the live site |
| `BASE_URL` is hardcoded as well as set in the config | Cannot target a local build without editing the file | Use relative URLs with `baseURL` |
| TC-102 checks pure logic at E2E | Slow for what it proves | Cover variations at Unit; keep this as the one UI check |
| TC-006 repeats the body of `bookEvent` | Two copies to maintain | Reuse the helper |
| No test asserts a price or total | Rule 9 has no coverage | Add to TC-002 and TC-017 |
| CSS classes used where ids exist (`.confirm-booking-btn` for `#confirm-booking`) | Breaks the project's locator priority | Use the id, or add a test id |

### At the suite level

- **All 6 tests are E2E.** This is the "ice cream cone" shape: no unit, API or component tests exist.
- **Critical flows with no test:** registration, logout, event create, edit and delete, and all cross-user security.
- **CI tests the live site after merging**, so no test blocks a pull request, and a run can start before the new version is deployed.

### To avoid when generating tests

- Checking validation messages or status codes at E2E.
- Setting up 9 bookings or 6 events through the UI.
- Changing an assertion to match a known defect. Use `test.fail()` with the TC number.

---

## 6. Critical Rules by Layer

| Rule | Unit | API | Component | E2E |
|---|---|---|---|---|
| Booking reference format | TC-102, 120, 405, 408, 428 | TC-120 | — | TC-102 |
| Total = price × quantity | TC-106 | TC-121 | TC-122, 526 | TC-017 |
| Seat limits | TC-302, 410 | TC-409, 424 | TC-411, 516 | TC-116 |
| Seats are per user | — | TC-117, 125 | — | — |
| 9-booking limit | TC-124, 412 | TC-100, 124, 425 | — | — |
| 6-event limit | TC-413 | TC-110, 111, 112 | — | — |
| Static events are read-only | TC-114, 115 | TC-114, 115 | TC-519 | — |
| Refund eligibility | — | — | TC-103, 104, 404 | — |
| Login required | TC-209 | TC-203, 204, 205, 207, 208 | TC-211, 212 | TC-010 |
| User isolation | — | TC-201, 202, 206, 213, 214, 215, 216, 217 | TC-509 | TC-200, 218 |

---

## 7. Implementation Order

First split the Playwright projects by layer and fix the first two findings in section 5. Then work through the tiers. TC-427 and TC-515 wait for product decisions.

**Tier 1 — P0: every PR, blocks merge**

- Unit: TC-102, TC-106, TC-114, TC-115, TC-120, TC-124, TC-209, TC-302, TC-316, TC-410, TC-412, TC-413
- API / Integration: TC-100, TC-110, TC-113, TC-117, TC-121, TC-123, TC-125, TC-201, TC-202, TC-203, TC-204, TC-205, TC-207, TC-208, TC-210, TC-213, TC-214, TC-215, TC-216, TC-217, TC-219, TC-220, TC-223, TC-312, TC-400, TC-409
- Component: TC-016, TC-103, TC-104, TC-211, TC-309, TC-503, TC-509, TC-516
- E2E: TC-001, TC-002, TC-003, TC-004, TC-008, TC-009, TC-010, TC-012, TC-017, TC-018, TC-019, TC-020, TC-116, TC-200, TC-218, TC-506

**Tier 2 — P1: every PR**

- Unit: TC-224, TC-303, TC-304, TC-305, TC-306, TC-315, TC-317, TC-320
- API / Integration: TC-007, TC-013, TC-014, TC-015, TC-101, TC-107, TC-108, TC-111, TC-112, TC-118, TC-119, TC-206, TC-222, TC-225, TC-301, TC-307, TC-314, TC-322, TC-401, TC-424, TC-427, TC-430
- Component: TC-011, TC-021, TC-022, TC-105, TC-122, TC-212, TC-221, TC-300, TC-311, TC-313, TC-319, TC-329, TC-330, TC-402, TC-403, TC-404, TC-411, TC-415, TC-426, TC-500, TC-501, TC-504, TC-512, TC-513, TC-514, TC-519, TC-522, TC-526, TC-530
- E2E: TC-006

**Tier 3 — P2 and P3: nightly or before release**

- Unit: TC-321, TC-405, TC-408, TC-417, TC-419, TC-428, TC-429
- API / Integration: TC-024, TC-126, TC-323, TC-324, TC-325, TC-326, TC-328, TC-406, TC-407, TC-414, TC-420, TC-421, TC-423, TC-425, TC-327, TC-422
- Component: TC-005, TC-023, TC-109, TC-308, TC-310, TC-318, TC-331, TC-332, TC-416, TC-418, TC-431, TC-432, TC-433, TC-434, TC-502, TC-507, TC-508, TC-510, TC-511, TC-515, TC-517, TC-518, TC-520, TC-521, TC-523, TC-524, TC-525, TC-527, TC-528, TC-531, TC-532, TC-534, TC-535, TC-435, TC-529, TC-533, TC-536, TC-537
- E2E: TC-505
