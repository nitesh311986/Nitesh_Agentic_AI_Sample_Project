# EventHub — Test Scenarios

Generated: 2026-12-25
Scope: Entire application (authentication, events, booking, booking management, admin, sandbox isolation)

Numbering: TC-001–099 Happy Path, 100–199 Business Rules, 200–299 Security, 300–399 Negative, 400–499 Edge Cases, 500–599 UI State. IDs are stable: `docs/test-strategy.md` and `tests/` refer to them.

Rule numbers refer to `.claude/skills/eventhub-domain/business-rules.md`; flow numbers refer to `user-flows.md` in the same folder.

## Summary

| Category | Total | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Happy Path | 24 | 13 | 8 | 3 | 0 |
| Business Rules | 27 | 16 | 9 | 2 | 0 |
| Security | 26 | 20 | 6 | 0 | 0 |
| Negative / Error | 33 | 4 | 17 | 11 | 1 |
| Edge Cases | 36 | 5 | 10 | 18 | 3 |
| UI State | 38 | 4 | 10 | 20 | 4 |
| **Total** | **184** | **62** | **60** | **54** | **8** |

## Scenarios expected to fail or needing a decision

**Expected Results** describe the intended behaviour. Where the code or the documentation differs, the scenario says so after a ⚠. "Current behaviour" comes from reading the code, "(from code)" marks timing or cache behaviour worth confirming in a browser, and "Likely" marks behaviour that depends on the database or framework and has not been run.

TC-124, 125, 202, 225, 309, 321, 325, 326 and 419 were also confirmed by running the Express app against a stubbed database.

| ID | Priority | Scenario |
|---|---|---|
| TC-116 | P0 | Seat count drops immediately after booking |
| TC-122 | P1 | Changing an event's price does not change past bookings |
| TC-123 | P0 | Changing total seats updates availability |
| TC-124 | P0 | A rejected booking must not delete an existing booking |
| TC-125 | P0 | One user's bookings must not reduce seats for others |
| TC-202 | P0 | Cross-user booking cancellation is refused via API |
| TC-218 | P0 | Previous user's data is not shown after switching accounts |
| TC-225 | P1 | Password strength is enforced by the API |
| TC-309 | P0 | Login with a wrong password |
| TC-312 | P0 | Register with an existing email |
| TC-318 | P2 | Create event with an invalid image URL |
| TC-321 | P2 | Phone must contain digits |
| TC-324 | P2 | Non-numeric ids are client errors |
| TC-325 | P2 | Malformed JSON is a client error |
| TC-326 | P2 | Non-string password is a client error |
| TC-330 | P1 | A temporary server failure does not log the user out |
| TC-331 | P2 | Clear all bookings fails on the server |
| TC-415 | P1 | Prices with cents are displayed exactly |
| TC-418 | P2 | Name padded with spaces |
| TC-419 | P2 | Customer email is stored as entered |
| TC-421 | P2 | Text longer than the column limit |
| TC-422 | P3 | Numbers above the database limits |
| TC-423 | P2 | Pagination parameter boundaries |
| TC-424 | P1 | Simultaneous bookings for the last seat |
| TC-425 | P2 | Simultaneous bookings at the 9-booking limit |
| TC-427 | P1 | Booking an event whose date has passed |
| TC-429 | P3 | Title starting with an emoji |
| TC-432 | P2 | Event in a city missing from the filter list |
| TC-433 | P2 | Remove an event's image |
| TC-434 | P2 | Image URL without https |
| TC-515 | P2 | Bookings page sandbox banner |
| TC-522 | P1 | Direct link to a later events page |
| TC-523 | P2 | Browser Back keeps filter inputs in sync |
| TC-527 | P2 | Cancelled booking is not shown from cache |
| TC-528 | P2 | Seats refresh after clearing all bookings |
| TC-533 | P3 | Escape while a cancellation is in progress |
| TC-535 | P2 | Navbar state |

---

## Happy Path

### TC-001: View bookings list with existing bookings
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in; user has at least one confirmed booking
**Steps**:
1. Navigate to `/bookings`
2. Observe the list of booking cards rendered
**Expected Results**: Each booking card displays booking reference, event name, quantity, total price, and "View Details" link
**Business Rule**: Flow 4 — Manage Bookings
**Suggested Layer**: E2E

---

### TC-002: View single booking detail page
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in; user has at least one confirmed booking
**Steps**:
1. Navigate to `/bookings`
2. Click "View Details" on any booking card
3. Observe the booking detail page at `/bookings/:id`
**Expected Results**: Page shows event details (title, date, venue, city, category), customer details (name, email, phone), payment summary (quantity, price per ticket, total paid), booking reference in breadcrumb and header, booking ID, and "Check eligibility for refund?" link
**Business Rule**: Booking model fields; Flow 4
**Suggested Layer**: E2E

---

### TC-003: Cancel a single booking from the detail page
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in; user has at least one confirmed booking
**Steps**:
1. Navigate to `/bookings/:id`
2. Click "Cancel Booking" button
3. Confirm in the dialog by clicking "Yes, cancel it"
4. Observe redirect and bookings list
**Expected Results**: Success toast "Booking cancelled successfully" appears; user is redirected to `/bookings`; cancelled booking no longer appears in the list
**Business Rule**: Booking cancellation deletes the record; seats released for dynamic events
**Suggested Layer**: E2E

---

### TC-004: Clear all bookings from the bookings list page
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in; user has at least one booking
**Steps**:
1. Navigate to `/bookings`
2. Click "Clear all bookings" link
3. Confirm the browser confirm dialog
4. Observe the page after clearing
**Expected Results**: All bookings are removed; page shows empty state "No bookings yet" with "Browse Events" button
**Business Rule**: `DELETE /api/bookings` clears all user bookings; `clearAllBookings` service method
**Suggested Layer**: E2E

---

### TC-005: Navigate back to bookings list from detail page
**Category**: Happy Path
**Priority**: P2
**Preconditions**: User is on a booking detail page
**Steps**:
1. Click "← Back to My Bookings" button at bottom of detail page
**Expected Results**: User is navigated to `/bookings`
**Business Rule**: UI navigation flow
**Suggested Layer**: E2E

---

### TC-006: Navigate to bookings via "View My Bookings" after completing a booking
**Category**: Happy Path
**Priority**: P1
**Preconditions**: User just completed a booking (confirmation card shown)
**Steps**:
1. After booking confirmation, click "View My Bookings" link
2. Observe the bookings page
**Expected Results**: User lands on `/bookings` and the newly created booking appears in the list
**Business Rule**: Flow 3 → Flow 4 navigation
**Suggested Layer**: E2E

---

### TC-007: Lookup booking by reference via API
**Category**: Happy Path
**Priority**: P1
**Preconditions**: User is authenticated; user has a booking with known `bookingRef`
**Steps**:
1. Send `GET /api/bookings/ref/:ref` with valid JWT and own booking ref
**Expected Results**: 200 response with full booking data including nested event
**Business Rule**: `GET /api/bookings/ref/:ref` endpoint
**Suggested Layer**: API

---

### TC-008: Register a new account
**Category**: Happy Path
**Priority**: P0
**Preconditions**: Email not yet registered
**Steps**:
1. Navigate to `/register`
2. Enter a unique email, a password meeting all 4 rules, and the same confirm password
3. Click "Create Account"
**Expected Results**: Account created (201); JWT stored in `localStorage.eventhub_token`; user lands on `/` with their email in the navbar
**Business Rule**: Flow 1; `authService.register`
**Suggested Layer**: E2E

---

### TC-009: Log in with valid credentials
**Category**: Happy Path
**Priority**: P0
**Preconditions**: Account exists
**Steps**:
1. Navigate to `/login`
2. Enter valid email and password
3. Click "Sign In"
**Expected Results**: JWT stored; redirected to `/`; navbar shows the user's email
**Business Rule**: Flow 1; `authService.login`
**Suggested Layer**: E2E

---

### TC-010: Log out
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in
**Steps**:
1. Click "Logout" in the navbar
2. Navigate to `/bookings`
**Expected Results**: `eventhub_token` removed; redirected to `/login`; protected page redirects back to `/login`
**Business Rule**: `useAuth.logout`; `AuthGuard`
**Suggested Layer**: E2E

---

### TC-011: Session survives a page reload
**Category**: Happy Path
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Reload the page on `/bookings`
**Expected Results**: User stays logged in on `/bookings`; `GET /api/auth/me` returns 200
**Business Rule**: `AuthProvider` revalidates the stored token on mount
**Suggested Layer**: E2E

---

### TC-012: Browse the events list
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in; database seeded
**Steps**:
1. Navigate to `/events`
**Expected Results**: All static events plus the user's own events are listed; each card shows title, category, date, venue, city, price, seats and "Book Now"
**Business Rule**: Flow 2; Rule 2
**Suggested Layer**: E2E

---

### TC-013: Search events by title, description or venue
**Category**: Happy Path
**Priority**: P1
**Preconditions**: User is logged in; events exist with distinct titles, descriptions and venues
**Steps**:
1. Type a word found only in one title and wait for results
2. Repeat with a word found only in a description
3. Repeat with a word found only in a venue
**Expected Results**: Each search returns only matching events; URL contains `?search=`
**Business Rule**: Flow 2; `eventRepository.findAll` search clause
**Suggested Layer**: API / E2E

---

### TC-014: Filter events by category
**Category**: Happy Path
**Priority**: P1
**Preconditions**: Events exist in at least 2 categories
**Steps**:
1. Select a category in the dropdown
**Expected Results**: Only events of that category are listed; URL contains `?category=`
**Business Rule**: Flow 2
**Suggested Layer**: E2E / API

---

### TC-015: Filter events by city
**Category**: Happy Path
**Priority**: P1
**Preconditions**: Events exist in at least 2 listed cities
**Steps**:
1. Select a city in the dropdown
**Expected Results**: Only events in that city are listed; URL contains `?city=`
**Business Rule**: Flow 2
**Suggested Layer**: E2E / API

---

### TC-016: View event details
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in
**Steps**:
1. Click an event title on `/events`
**Expected Results**: `/events/:id` shows title, category, date, time, venue, city, seats, price, description and the booking form
**Business Rule**: Flow 3
**Suggested Layer**: E2E

---

### TC-017: Book an event end to end
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in; event has seats
**Steps**:
1. Click "Book Now" on a card
2. Set quantity to 2
3. Fill name, email and phone
4. Click "Confirm Booking"
**Expected Results**: "Booking Confirmed!" card shows ref, customer, tickets = 2 and total = price × 2; booking appears on `/bookings`
**Business Rule**: Flow 3; Rule 1
**Suggested Layer**: E2E

---

### TC-018: Create an event from the admin page
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User is logged in with fewer than 6 own events
**Steps**:
1. Navigate to `/admin/events`
2. Fill all required fields with a future date
3. Click "+ Add Event"
**Expected Results**: "Event created!" toast; form resets; event appears in the table and on `/events` with `availableSeats = totalSeats`
**Business Rule**: Flow 5; `eventService.createEvent`
**Suggested Layer**: E2E

---

### TC-019: Edit an own event
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User owns an event
**Steps**:
1. Click "Edit" on its row
2. Change title and price
3. Click "Update Event"
**Expected Results**: Form is prefilled with current values; "Event updated!" toast; form returns to "New Event"; table shows the new values
**Business Rule**: Flow 5; `eventService.updateEvent`
**Suggested Layer**: E2E

---

### TC-020: Delete an own event
**Category**: Happy Path
**Priority**: P0
**Preconditions**: User owns an event
**Steps**:
1. Click "Delete" on its row
2. Confirm with "Delete event"
**Expected Results**: "Event deleted" toast; row disappears; `/events/:id` shows "Event not found"
**Business Rule**: Flow 5; `eventService.deleteEvent`
**Suggested Layer**: E2E

---

### TC-021: Cancel a booking from the bookings list card
**Category**: Happy Path
**Priority**: P1
**Preconditions**: User has a booking
**Steps**:
1. On `/bookings` click "Cancel Booking" on a card
2. Confirm "Yes, cancel it"
**Expected Results**: Success toast; card disappears; user stays on `/bookings`
**Business Rule**: `BookingCard.handleCancel`
**Suggested Layer**: E2E

---

### TC-022: View and cancel a booking from the admin bookings page
**Category**: Happy Path
**Priority**: P1
**Preconditions**: User has a booking
**Steps**:
1. Navigate to `/admin/bookings`
2. Click "View" and check the modal
3. Close it, click "Cancel" and confirm
**Expected Results**: Modal shows event, customer and payment details; after cancelling, "Booking cancelled" toast and the row disappears
**Business Rule**: `AdminBookingsPage`
**Suggested Layer**: E2E

---

### TC-023: Home page navigation and featured events
**Category**: Happy Path
**Priority**: P2
**Preconditions**: User is logged in
**Steps**:
1. Open `/`
2. Click "Browse Events →"
**Expected Results**: At most 6 event cards are shown, static events first; the link opens `/events`
**Business Rule**: `HomePage` (`limit: 6`); order `isStatic desc`
**Suggested Layer**: E2E

---

### TC-024: Health and config endpoints respond without a token
**Category**: Happy Path
**Priority**: P2
**Preconditions**: Backend running
**Steps**:
1. Send `GET /api/health`
2. Send `GET /api/config`
**Expected Results**: Both 200; health has `status`, `timestamp`, `dbStatus`; config has boolean `showExploreLinks`
**Business Rule**: `app.js`
**Suggested Layer**: API

---

## Business Rules

### TC-100: FIFO pruning — 10th booking replaces oldest booking from a different event
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User has exactly 9 bookings (all for different events); user has JWT token
**Steps**:
1. Note the oldest booking ID
2. Create a new booking (10th) for a different event via `POST /api/bookings`
3. Retrieve all user bookings
**Expected Results**: Total booking count remains 9; the oldest booking is deleted; the new booking is present
**Business Rule**: Max 9 bookings per user; FIFO pruning prefers deleting from a different event
**Suggested Layer**: API

---

### TC-101: FIFO pruning — same-event fallback permanently burns a seat
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User has exactly 9 bookings all for the SAME event; enough seats remain
**Steps**:
1. Create a 10th booking for the same event
2. Retrieve the event's available seats
**Expected Results**: Oldest booking is deleted; new booking is created; `availableSeats` decremented by the new booking's quantity (seat permanently burned via `decrementSeats`)
**Business Rule**: `sameEventFallback` path in `bookingService.createBooking`
**Suggested Layer**: API

---

### TC-102: Booking reference first character matches event title first character
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User is logged in; event with known title exists (e.g., seeded "World Tech Summit")
**Steps**:
1. Book the event
2. Read the `bookingRef` from the confirmation card or API response
**Expected Results**: `bookingRef` starts with the uppercase first character of the event title (e.g., "W-XXXXXX" for "World Tech Summit")
**Business Rule**: `randomRef` function: prefix = `eventTitle[0].toUpperCase()`; Rule 7
**Suggested Layer**: E2E / API

---

### TC-103: Refund eligibility — single ticket booking is eligible
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User has a booking with quantity = 1
**Steps**:
1. Navigate to `/bookings/:id` for the single-ticket booking
2. Click "Check eligibility for refund?"
3. Wait for spinner to disappear (4 seconds)
4. Read the refund result
**Expected Results**: `#refund-result` shows green "Eligible for refund. Single-ticket bookings qualify for a full refund."
**Business Rule**: Rule 8 — quantity === 1 → eligible
**Suggested Layer**: E2E

---

### TC-104: Refund eligibility — multi-ticket booking is NOT eligible
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User has a booking with quantity > 1 (e.g., 3 tickets)
**Steps**:
1. Navigate to `/bookings/:id` for the multi-ticket booking
2. Click "Check eligibility for refund?"
3. Wait for spinner to disappear (4 seconds)
4. Read the refund result
**Expected Results**: `#refund-result` shows red "Not eligible for refund. Group bookings (3 tickets) are non-refundable." with correct quantity displayed
**Business Rule**: Rule 8 — quantity > 1 → not eligible
**Suggested Layer**: E2E

---

### TC-105: Refund eligibility spinner shows for approximately 4 seconds
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User is on a booking detail page
**Steps**:
1. Click "Check eligibility for refund?"
2. Immediately check for spinner
3. Observe when spinner disappears and result appears
**Expected Results**: `#refund-spinner` is visible immediately after clicking; spinner disappears and `#refund-result` appears after ~4 seconds
**Business Rule**: Rule 8 — `setTimeout(..., 4000)` in `RefundEligibility` component
**Suggested Layer**: E2E / Component

---

### TC-106: Total price is calculated as price × quantity
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User books an event with known price
**Steps**:
1. Book an event (e.g., price $1499, quantity 3)
2. View the booking detail page
**Expected Results**: "Total Paid" shows $4,497 (1499 × 3); `totalPrice` in API response equals `event.price × quantity`
**Business Rule**: Rule 9 — `totalPrice = event.price × quantity`
**Suggested Layer**: E2E / API

---

### TC-107: Bookings page shows max 10 bookings per page (pagination)
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User has more than 10 bookings visible in DB (unlikely with limit 9, but relevant for API pagination param)
**Steps**:
1. Send `GET /api/bookings?page=1&limit=10`
**Expected Results**: Response includes `pagination.limit = 10`, `pagination.totalPages`, and `data` array with at most 10 items
**Business Rule**: Rule 4 — max 9 bookings per user; API default limit = 10
**Suggested Layer**: API

---

### TC-108: Cancelling a booking releases seat count for dynamic events (computed)
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User has a dynamic (user-created) event with a booking
**Steps**:
1. Note the current available seats for the event (computed: totalSeats - booked quantities)
2. Cancel the booking for that event
3. Re-fetch the event detail
**Expected Results**: Available seats increase by the cancelled booking's quantity
**Business Rule**: Rule 6 — dynamic events compute seats as `totalSeats - sum(user's booking quantities)`; cancellation removes the booking record
**Suggested Layer**: API / E2E

---

### TC-109: Bookings list shows "Clear all bookings" button whenever bookings exist
**Category**: Business Rule
**Priority**: P2
**Preconditions**: User has at least one booking
**Steps**:
1. Navigate to `/bookings`
2. Look for "Clear all bookings" link
**Expected Results**: "Clear all bookings" link is visible in the top-right of the page header
**Business Rule**: Flow 4 — the button is rendered unconditionally (see TC-529 for the empty case)
**Suggested Layer**: E2E / Component

---

### TC-110: Creating a 7th event replaces the oldest own event
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User owns exactly 6 events; note the oldest
**Steps**:
1. Create a 7th event
2. List the user's own events
**Expected Results**: Exactly 6 own events remain; the oldest is gone; the new one is present; static events untouched
**Business Rule**: Rule 3; `MAX_USER_DYNAMIC_EVENTS`
**Suggested Layer**: API

---

### TC-111: Static events do not count toward the 6-event limit
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User owns 5 events; static events exist
**Steps**:
1. Create a 6th event
**Expected Results**: All 6 own events exist; nothing was pruned
**Business Rule**: Rule 3; `countUserDynamic`
**Suggested Layer**: API

---

### TC-112: Pruning an event also deletes its bookings
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User owns 6 events; the oldest has a booking
**Steps**:
1. Create a 7th event
2. Fetch the booking of the pruned event
**Expected Results**: Booking returns 404 and is absent from `/bookings`
**Business Rule**: Rule 3; `onDelete: Cascade` on `Booking.event`
**Suggested Layer**: API

---

### TC-113: Deleting an event cascades to its bookings
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User owns an event with 2 bookings
**Steps**:
1. Delete the event
2. List bookings
**Expected Results**: Both bookings are gone; other bookings unaffected
**Business Rule**: Flow 5; schema cascade
**Suggested Layer**: API

---

### TC-114: Static events cannot be edited
**Category**: Business Rule
**Priority**: P0
**Preconditions**: Static event id known
**Steps**:
1. Send a valid `PUT /api/events/:id`
**Expected Results**: 403 "Cannot modify a static event"; event unchanged
**Business Rule**: Rule 3
**Suggested Layer**: API

---

### TC-115: Static events cannot be deleted
**Category**: Business Rule
**Priority**: P0
**Preconditions**: Static event id known
**Steps**:
1. Send `DELETE /api/events/:id`
**Expected Results**: 403 "Cannot delete a static event"; event still listed
**Business Rule**: Rule 3
**Suggested Layer**: API

---

### TC-116: Seat count drops immediately after booking
**Category**: Business Rule
**Priority**: P0
**Preconditions**: Event has N seats
**Steps**:
1. Book quantity 3
2. Without reloading, open `/events` and then the event detail page
**Expected Results**: Both pages show N − 3 seats. ⚠ Current behaviour: the detail page can show N for up to 30s, because booking invalidates `events` but not the `event` query
**Business Rule**: Rule 6 "reduces immediately"; `useCreateBooking`; 30s `staleTime`
**Suggested Layer**: E2E

---

### TC-117: Seat availability is per user
**Category**: Business Rule
**Priority**: P0
**Preconditions**: Users A and B exist; static event has N seats
**Steps**:
1. User A books 2 tickets
2. User B fetches the event
**Expected Results**: User A sees N − 2; User B still sees N
**Business Rule**: Rule 6; `withPersonalSeats`
**Suggested Layer**: API

---

### TC-118: Cancelling a static-event booking restores the seats
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User has a booking of quantity 2 for a static event
**Steps**:
1. Note the seats
2. Cancel the booking
3. Fetch the event
**Expected Results**: Available seats rise by 2
**Business Rule**: Rule 4; seats computed on read
**Suggested Layer**: API

---

### TC-119: The same user can book the same event repeatedly
**Category**: Business Rule
**Priority**: P1
**Preconditions**: Event has enough seats
**Steps**:
1. Book the event twice
**Expected Results**: Two bookings with different refs; seats reduced by the sum of quantities
**Business Rule**: Rule 6
**Suggested Layer**: API

---

### TC-120: Booking reference format
**Category**: Business Rule
**Priority**: P0
**Preconditions**: Event with seats exists
**Steps**:
1. Create a booking via API
**Expected Results**: `bookingRef` matches `^[A-Z]-[A-Z0-9]{6}$` for a title starting with a letter
**Business Rule**: Rule 7; `randomRef`
**Suggested Layer**: API / Unit

---

### TC-121: Total price is computed by the server
**Category**: Business Rule
**Priority**: P0
**Preconditions**: Event price is known
**Steps**:
1. Send `POST /api/bookings` with `totalPrice: 0` in the body
**Expected Results**: 201 and `totalPrice = price × quantity`; the submitted value is ignored
**Business Rule**: Rule 9; `bookingService.createBooking`
**Suggested Layer**: API

---

### TC-122: Changing an event's price does not change past bookings
**Category**: Business Rule
**Priority**: P1
**Preconditions**: User owns an event at $100 and booked 2 tickets
**Steps**:
1. Change the price to $150
2. Open the booking detail page
**Expected Results**: "Total Paid" stays $200 and the price per ticket is consistent with it. ⚠ Current behaviour: "Price per ticket" shows the new $150 next to a $200 total for 2 tickets
**Business Rule**: Rule 9; page reads the live `booking.event.price`
**Suggested Layer**: API / Component

---

### TC-123: Changing total seats updates availability
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User owns an event with 10 seats and no bookings
**Steps**:
1. Update `totalSeats` to 20
2. Fetch the event
**Expected Results**: `availableSeats` is 20. ⚠ Current behaviour: it stays 10; reducing seats to 5 gives "10 / 5 seats" and allows overbooking
**Business Rule**: Rule 6 (`totalSeats − booked`); `updateEvent` never writes `availableSeats`
**Suggested Layer**: API

---

### TC-124: A rejected booking must not delete an existing booking
**Category**: Business Rule
**Priority**: P0
**Preconditions**: User has 9 bookings
**Steps**:
1. Send `POST /api/bookings` for a non-existent event, or for more seats than available
2. List bookings
**Expected Results**: 404 or 400, and all 9 bookings remain. ⚠ Current behaviour: 8 remain, because the oldest is deleted before the event and seat checks
**Business Rule**: Rule 4 (prune only to make room); order of operations in `createBooking`
**Suggested Layer**: API

---

### TC-125: One user's bookings must not reduce seats for others
**Category**: Business Rule
**Priority**: P0
**Preconditions**: Users A and B; User A has 9 bookings, all for one static event
**Steps**:
1. User A books the same event again
2. User B fetches the event
**Expected Results**: User B's seat count is unchanged. ⚠ Current behaviour: it drops, because the same-event fallback decrements the shared static row
**Business Rule**: Rule 2 sandbox isolation; `sameEventFallback`
**Suggested Layer**: API

---

### TC-126: Events are listed static first, then newest
**Category**: Business Rule
**Priority**: P2
**Preconditions**: User owns at least 2 events
**Steps**:
1. Send `GET /api/events`
**Expected Results**: Static events come first; own events follow, newest first
**Business Rule**: `eventRepository.findAll` ordering
**Suggested Layer**: API

---

## Security

### TC-200: Cross-user booking access returns "Access Denied" (UI)
**Category**: Security
**Priority**: P0
**Preconditions**: Two test accounts exist (rahulshetty1@gmail.com and rahulshetty1@yahoo.com); User A has a booking
**Steps**:
1. Log in as User A, create a booking, note the booking ID
2. Log out (clear localStorage JWT)
3. Log in as User B
4. Navigate to `/bookings/:userA_booking_id`
**Expected Results**: Page shows "Access Denied" title and "You are not authorized to view this booking." description
**Business Rule**: Rule 2 — cross-user access returns 403; frontend renders "Access Denied" on 403 response
**Suggested Layer**: E2E

---

### TC-201: Cross-user booking access returns 403 via API
**Category**: Security
**Priority**: P0
**Preconditions**: User A has a booking; User B has a valid JWT
**Steps**:
1. Send `GET /api/bookings/:userA_booking_id` with User B's JWT
**Expected Results**: HTTP 403; response body contains "You are not authorized to view this booking"
**Business Rule**: `bookingService.getBookingById` — `booking.userId !== userId` → ForbiddenError
**Suggested Layer**: API

---

### TC-202: Cross-user booking cancellation is refused via API
**Category**: Security
**Priority**: P0
**Preconditions**: User A has a booking; User B has a valid JWT
**Steps**:
1. Send `DELETE /api/bookings/:userA_booking_id` with User B's JWT
**Expected Results**: HTTP 404 "Booking with id X not found"; booking is NOT deleted from the database. ⚠ The API reference documents 403 for cross-user access, but the lookup is already scoped to the user, so the 403 branch is never reached
**Business Rule**: Rule 2; `bookingService.cancelBooking` uses `bookingRepository.findById(id, userId)`
**Suggested Layer**: API

---

### TC-203: Unauthenticated access to bookings list returns 401
**Category**: Security
**Priority**: P0
**Preconditions**: No valid JWT
**Steps**:
1. Send `GET /api/bookings` without Authorization header
**Expected Results**: HTTP 401; "Unauthorized" error message
**Business Rule**: Auth middleware on all `/api/bookings` routes
**Suggested Layer**: API

---

### TC-204: Unauthenticated access to booking detail returns 401
**Category**: Security
**Priority**: P0
**Preconditions**: No valid JWT
**Steps**:
1. Send `GET /api/bookings/:id` without Authorization header
**Expected Results**: HTTP 401; "Unauthorized" error message
**Business Rule**: Auth middleware
**Suggested Layer**: API

---

### TC-205: Unauthenticated DELETE /api/bookings returns 401
**Category**: Security
**Priority**: P0
**Preconditions**: No valid JWT
**Steps**:
1. Send `DELETE /api/bookings` without Authorization header
**Expected Results**: HTTP 401
**Business Rule**: Auth middleware; `clearAllBookings` requires authenticated user
**Suggested Layer**: API

---

### TC-206: Cross-user booking lookup by ref returns 403
**Category**: Security
**Priority**: P1
**Preconditions**: User A has a booking with known ref; User B has a valid JWT
**Steps**:
1. Send `GET /api/bookings/ref/:userA_ref` with User B's JWT
**Expected Results**: HTTP 403; "You do not own this booking"
**Business Rule**: `bookingService.getBookingByRef` — ownership check
**Suggested Layer**: API

---

### TC-207: Unauthenticated access to every events endpoint
**Category**: Security
**Priority**: P0
**Preconditions**: No token
**Steps**:
1. Send GET list, GET by id, POST, PUT and DELETE to `/api/events` without a token
**Expected Results**: Each returns 401 "Unauthorized"
**Business Rule**: `router.use(authMiddleware)` in `eventRoutes`
**Suggested Layer**: API

---

### TC-208: Unauthenticated booking creation and single cancel
**Category**: Security
**Priority**: P0
**Preconditions**: No token
**Steps**:
1. Send `POST /api/bookings`
2. Send `DELETE /api/bookings/:id`
**Expected Results**: Both return 401; nothing is created or deleted
**Business Rule**: `router.use(authMiddleware)` in `bookingRoutes`
**Suggested Layer**: API

---

### TC-209: Tampered, malformed or expired token is rejected
**Category**: Security
**Priority**: P0
**Preconditions**: A valid token to modify; an expired token
**Steps**:
1. Call `GET /api/auth/me` with a changed signature
2. With an expired token
3. With the `Bearer ` prefix missing
**Expected Results**: 401 each time: "Invalid or expired token" for the first two, "Unauthorized" for the last
**Business Rule**: `authMiddleware`; 7-day expiry
**Suggested Layer**: API

---

### TC-210: Token signed with the repository's fallback secret is rejected
**Category**: Security
**Priority**: P0
**Preconditions**: Deployed or staging environment you are authorised to test
**Steps**:
1. Sign a token with the default secret in `config/env.js`
2. Call `GET /api/auth/me`
**Expected Results**: 401. A 200 means `JWT_SECRET` is not set and anyone can impersonate any user
**Business Rule**: `JWT_SECRET` fallback in `env.js`
**Suggested Layer**: API

---

### TC-211: Protected pages redirect to login
**Category**: Security
**Priority**: P0
**Preconditions**: No token in localStorage
**Steps**:
1. Open `/`, `/events`, `/events/1`, `/bookings`, `/bookings/1`, `/admin/events` and `/admin/bookings` in turn
**Expected Results**: Each redirects to `/login` without showing protected content
**Business Rule**: `AuthGuard`
**Suggested Layer**: E2E

---

### TC-212: Expired session redirects to login
**Category**: Security
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Replace the stored token with an invalid one
2. Navigate to `/bookings`
**Expected Results**: Token is removed and the user lands on `/login`
**Business Rule**: 401 interceptor in `client.js`
**Suggested Layer**: E2E

---

### TC-213: Another user's event is not visible
**Category**: Security
**Priority**: P0
**Preconditions**: User A owns an event
**Steps**:
1. As User B, list events
2. Send `GET /api/events/:userA_event`
3. Open the page in the UI
**Expected Results**: Event absent from the list; API returns 404; UI shows "Event not found"
**Business Rule**: Rule 2; ownership filter in `eventRepository`
**Suggested Layer**: API

---

### TC-214: Another user's event cannot be edited or deleted
**Category**: Security
**Priority**: P0
**Preconditions**: User A owns an event
**Steps**:
1. As User B, send a valid PUT
2. Send DELETE
**Expected Results**: 404 for both (existence is not revealed); event unchanged
**Business Rule**: Rule 2; `eventRepository.findById(id, userId)`
**Suggested Layer**: API

---

### TC-215: Another user's event cannot be booked
**Category**: Security
**Priority**: P0
**Preconditions**: User A owns an event
**Steps**:
1. As User B, `POST /api/bookings` with that event id
**Expected Results**: 404 "Event with id X not found"; no booking created
**Business Rule**: Rule 2; `createBooking` event lookup
**Suggested Layer**: API

---

### TC-216: Clear all affects only the current user
**Category**: Security
**Priority**: P0
**Preconditions**: Users A and B both have bookings
**Steps**:
1. As User A, send `DELETE /api/bookings`
2. As User B, list bookings
**Expected Results**: User A has none; User B's are unchanged
**Business Rule**: Rule 2; `deleteAllForUser`
**Suggested Layer**: API

---

### TC-217: Bookings list contains only own bookings
**Category**: Security
**Priority**: P0
**Preconditions**: Users A and B both have bookings for the same static event
**Steps**:
1. As User B, send `GET /api/bookings` and `GET /api/bookings?eventId=<id>`
**Expected Results**: Only User B's bookings are returned
**Business Rule**: Rule 2; `where = { userId }`
**Suggested Layer**: API

---

### TC-218: Previous user's data is not shown after switching accounts
**Category**: Security
**Priority**: P0
**Preconditions**: User A has bookings; same browser tab
**Steps**:
1. As User A, open `/bookings` and one booking detail
2. Click "Logout"
3. Log in as User B within 30s without reloading
4. Open "My Bookings" via the navbar
**Expected Results**: User B sees only their own bookings. ⚠ Current behaviour (from code): User A's cached list can be shown, because logout does not clear the React Query cache
**Business Rule**: Rule 2; `QueryClient` lives above the auth change; `staleTime: 30_000`
**Suggested Layer**: E2E

---

### TC-219: Protected fields cannot be set when creating an event
**Category**: Security
**Priority**: P0
**Preconditions**: User is authenticated
**Steps**:
1. `POST /api/events` with extra `isStatic: true`, `userId: 999`, `availableSeats: 1`
**Expected Results**: 201 with `isStatic = false`, own `userId`, and `availableSeats = totalSeats`
**Business Rule**: Payload whitelist in `createEvent`
**Suggested Layer**: API

---

### TC-220: Protected fields cannot be set when creating a booking
**Category**: Security
**Priority**: P0
**Preconditions**: User is authenticated
**Steps**:
1. `POST /api/bookings` with extra `userId`, `status` and `bookingRef`
**Expected Results**: 201 with own `userId`, status "confirmed" and a generated ref
**Business Rule**: Explicit field list in `createBooking`
**Suggested Layer**: API

---

### TC-221: Script content is displayed as text
**Category**: Security
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Create an event titled `<img src=x onerror=alert(1)>`
2. Book it with a customer name containing `<script>`
3. View the events, event detail, booking detail and admin pages
**Expected Results**: Text appears literally on every page; no script runs
**Business Rule**: React output escaping of user-entered fields
**Suggested Layer**: E2E

---

### TC-222: SQL metacharacters in search are harmless
**Category**: Security
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send `GET /api/events?search=' OR 1=1 --`
**Expected Results**: 200 with an empty list (no matching text); no error and no other users' events
**Business Rule**: Prisma parameterised queries
**Suggested Layer**: API

---

### TC-223: Passwords are never returned
**Category**: Security
**Priority**: P0
**Preconditions**: None
**Steps**:
1. Inspect the register, login and `/me` responses
**Expected Results**: No `password` field or hash in any response
**Business Rule**: `authService` response shape
**Suggested Layer**: API

---

### TC-224: Login failure does not reveal whether the email exists
**Category**: Security
**Priority**: P1
**Preconditions**: One registered and one unknown email
**Steps**:
1. Log in with the registered email and a wrong password
2. Log in with the unknown email
**Expected Results**: Same status and message "Invalid email or password" for both
**Business Rule**: `authService.login`
**Suggested Layer**: API

---

### TC-225: Password strength is enforced by the API
**Category**: Security
**Priority**: P1
**Preconditions**: None
**Steps**:
1. `POST /api/auth/register` with password `aaaaaa`
**Expected Results**: 400, matching the UI's rules. ⚠ Current behaviour: 201; the API only checks length ≥ 6 while the UI needs 8+ with uppercase, number and symbol
**Business Rule**: UI `PASSWORD_RULES` vs `validateAuth`
**Suggested Layer**: API

---

## Negative / Error

### TC-300: Navigate to non-existent booking ID shows "Booking not found"
**Category**: Negative
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Navigate to `/bookings/99999` (ID that does not exist)
**Expected Results**: Page shows "Booking not found" and "This booking doesn't exist or may have been cancelled." with "View My Bookings" button
**Business Rule**: `bookingService.getBookingById` throws NotFoundError → API returns 404; frontend renders not-found empty state
**Suggested Layer**: E2E

---

### TC-301: GET /api/bookings/:id with non-existent ID returns 404
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send `GET /api/bookings/99999` with valid JWT
**Expected Results**: HTTP 404; error message "Booking with id 99999 not found"
**Business Rule**: `bookingService.getBookingById` — NotFoundError
**Suggested Layer**: API

---

### TC-302: Create booking with insufficient seats returns 400
**Category**: Negative
**Priority**: P0
**Preconditions**: User is authenticated; event has 0 personal available seats (all booked by this user)
**Steps**:
1. Send `POST /api/bookings` with `quantity: 1` for a fully-booked event
**Expected Results**: HTTP 400; "Only 0 seat(s) available, but 1 requested"
**Business Rule**: `bookingService.createBooking` — `InsufficientSeatsError` when `personalAvailable < quantity`
**Suggested Layer**: API

---

### TC-303: Create booking for non-existent event returns 404
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send `POST /api/bookings` with `eventId: 99999`
**Expected Results**: HTTP 404; "Event with id 99999 not found"
**Business Rule**: `bookingService.createBooking` — event lookup fails → NotFoundError
**Suggested Layer**: API

---

### TC-304: Create booking with missing required fields returns 400
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send `POST /api/bookings` with missing `customerName`, `customerEmail`, or `customerPhone`
**Expected Results**: HTTP 400; validation error message listing missing fields
**Business Rule**: Input validators on the bookings route
**Suggested Layer**: API

---

### TC-305: Create booking with quantity = 0 or negative returns 400
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send `POST /api/bookings` with `quantity: 0`
2. Send `POST /api/bookings` with `quantity: -1`
**Expected Results**: HTTP 400; validation error for both cases
**Business Rule**: quantity must be 1–10 per booking model
**Suggested Layer**: API

---

### TC-306: Create booking with quantity > 10 returns 400
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send `POST /api/bookings` with `quantity: 11`
**Expected Results**: HTTP 400; validation error
**Business Rule**: quantity must be 1–10
**Suggested Layer**: API

---

### TC-307: Cancel a booking that has already been cancelled returns 404
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated; a booking exists
**Steps**:
1. Delete the booking via `DELETE /api/bookings/:id`
2. Attempt to delete the same booking again
**Expected Results**: HTTP 404; "Booking with id X not found"
**Business Rule**: `cancelBooking` uses `bookingRepository.findById` — not found after deletion
**Suggested Layer**: API

---

### TC-308: Bookings page shows error state when server is unreachable
**Category**: Negative
**Priority**: P2
**Preconditions**: Backend server is down or returns 500
**Steps**:
1. Navigate to `/bookings` with backend unavailable
**Expected Results**: Error empty state renders: "Couldn't load bookings", "Failed to connect to the server. Please try again.", and a "Retry" button
**Business Rule**: `isError` branch in `BookingsContent` component
**Suggested Layer**: Component / E2E

---

### TC-309: Login with a wrong password
**Category**: Negative
**Priority**: P0
**Preconditions**: Account exists (not a demo account)
**Steps**:
1. Enter the email with a wrong password
2. Submit
**Expected Results**: User stays on `/login`; toast "Invalid email or password"; no token stored. ⚠ API returns 400; the API reference documents 401
**Business Rule**: `authService.login`
**Suggested Layer**: E2E / API

---

### TC-310: Failed login with a demo email shows the sample-credentials warning
**Category**: Negative
**Priority**: P2
**Preconditions**: None
**Steps**:
1. Log in as `rahulshetty1@gmail.com` with a wrong password
**Expected Results**: Inline warning about sample test credentials with a "Sign up now" link; no error toast
**Business Rule**: `DEMO_EMAILS` in `login/page.tsx`
**Suggested Layer**: E2E / Component

---

### TC-311: Login form validation
**Category**: Negative
**Priority**: P1
**Preconditions**: None
**Steps**:
1. Submit empty
2. Submit an invalid email
3. Submit a 5-character password
**Expected Results**: "Enter a valid email" and/or "Password must be at least 6 characters"; no API call
**Business Rule**: `LoginPage.validate`
**Suggested Layer**: Component

---

### TC-312: Register with an existing email
**Category**: Negative
**Priority**: P0
**Preconditions**: Email already registered
**Steps**:
1. Submit the form with that email
**Expected Results**: Toast "Email already registered"; user stays on `/register`. ⚠ API returns 400; the API reference documents 409
**Business Rule**: `authService.register`
**Suggested Layer**: API / E2E

---

### TC-313: Register form validation
**Category**: Negative
**Priority**: P1
**Preconditions**: None
**Steps**:
1. Submit a password missing each rule in turn
2. Submit mismatching passwords
**Expected Results**: "Password does not meet the requirements below" or "Passwords do not match"; no API call
**Business Rule**: `RegisterPage.validate`
**Suggested Layer**: Component

---

### TC-314: Auth API rejects invalid input
**Category**: Negative
**Priority**: P1
**Preconditions**: None
**Steps**:
1. `POST /api/auth/register` with a missing email, a malformed email, and a 5-character password
**Expected Results**: 400 "Validation failed" with `details` naming the field
**Business Rule**: `validateAuth`
**Suggested Layer**: API

---

### TC-315: Create event with missing required fields
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. `POST /api/events` omitting title, category, venue, city, eventDate, price and totalSeats in turn
**Expected Results**: 400 with `details` naming the missing field
**Business Rule**: `validateCreateEvent`
**Suggested Layer**: API

---

### TC-316: Create event with a past date
**Category**: Negative
**Priority**: P0
**Preconditions**: User is authenticated
**Steps**:
1. `POST /api/events` with yesterday's date
2. Repeat in the UI
**Expected Results**: API 400 "Event date must be in the future"; UI shows "Must be a future date"
**Business Rule**: `eventValidator`; `EventForm.validate`
**Suggested Layer**: API / Component

---

### TC-317: Create event with invalid numbers
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send `price: -1`
2. Send `price: "abc"`
3. Send `totalSeats: 0`
4. Send `totalSeats: 1.5`
**Expected Results**: 400 for each
**Business Rule**: `eventValidator` price ≥ 0, seats integer ≥ 1
**Suggested Layer**: API

---

### TC-318: Create event with an invalid image URL
**Category**: Negative
**Priority**: P2
**Preconditions**: User is logged in
**Steps**:
1. Enter `not a url` as the image URL and submit
**Expected Results**: Submission is refused and the user is told which field is wrong. ⚠ Current behaviour: only a generic "Validation failed" toast; the form does not check or label the field
**Business Rule**: `imageUrl` `isURL`; `client.js` drops `details`
**Suggested Layer**: Component / API

---

### TC-319: Booking form validation
**Category**: Negative
**Priority**: P1
**Preconditions**: User is on an event with seats
**Steps**:
1. Submit empty
2. Submit a 1-character name
3. Submit an invalid email
4. Submit a 9-digit phone
**Expected Results**: Inline errors for each field; no API call
**Business Rule**: `BookingForm.validate`
**Suggested Layer**: Component

---

### TC-320: Booking API rejects invalid customer data
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send a 1-character name
2. Send an invalid email
3. Send a 9-character phone
4. Send a phone with letters
**Expected Results**: 400 with `details` naming the field
**Business Rule**: `validateCreateBooking`
**Suggested Layer**: API

---

### TC-321: Phone must contain digits
**Category**: Negative
**Priority**: P2
**Preconditions**: User is authenticated
**Steps**:
1. `POST /api/bookings` with `customerPhone: "----------"`
**Expected Results**: 400. ⚠ Current behaviour: 201; the API counts characters, not digits
**Business Rule**: "Min 10 digits" in the Booking model; `bookingValidator`
**Suggested Layer**: API

---

### TC-322: Update or delete a non-existent event
**Category**: Negative
**Priority**: P1
**Preconditions**: User is authenticated
**Steps**:
1. Send a valid PUT and a DELETE to `/api/events/99999999`
**Expected Results**: 404 "Event with id 99999999 not found" for both
**Business Rule**: `eventService`
**Suggested Layer**: API

---

### TC-323: Partial event update
**Category**: Negative
**Priority**: P2
**Preconditions**: User owns an event
**Steps**:
1. `PUT /api/events/:id` with only `{ "title": "New" }`
**Expected Results**: 400 listing the missing fields; PUT needs the full body
**Business Rule**: `validateCreateEvent` is reused on PUT
**Suggested Layer**: API

---

### TC-324: Non-numeric ids are client errors
**Category**: Negative
**Priority**: P2
**Preconditions**: User is authenticated
**Steps**:
1. Send `GET /api/events/abc`
2. Send `GET /api/bookings/abc`
**Expected Results**: 400 or 404. ⚠ Likely current behaviour: 500, because `Number("abc")` is passed to Prisma
**Business Rule**: Repositories; `errorHandler` fallback
**Suggested Layer**: API

---

### TC-325: Malformed JSON is a client error
**Category**: Negative
**Priority**: P2
**Preconditions**: User is authenticated
**Steps**:
1. `POST /api/bookings` with body `{bad`
**Expected Results**: 400. ⚠ Current behaviour: 500; `errorHandler` ignores the parser's status
**Business Rule**: `errorHandler`
**Suggested Layer**: API

---

### TC-326: Non-string password is a client error
**Category**: Negative
**Priority**: P2
**Preconditions**: None
**Steps**:
1. `POST /api/auth/register` with `password: 1234567` (number)
**Expected Results**: 400. ⚠ Current behaviour: 500 "Illegal arguments: number, number"
**Business Rule**: `validateAuth` checks no types
**Suggested Layer**: API

---

### TC-327: Unknown API route
**Category**: Negative
**Priority**: P3
**Preconditions**: None
**Steps**:
1. Send `GET /api/unknown`
**Expected Results**: 404 "Route GET /api/unknown not found"
**Business Rule**: 404 handler in `app.js`
**Suggested Layer**: API

---

### TC-328: Look up a non-existent booking reference
**Category**: Negative
**Priority**: P2
**Preconditions**: User is authenticated
**Steps**:
1. `GET /api/bookings/ref/Z-000000`
**Expected Results**: 404 `Booking with reference "Z-000000" not found`
**Business Rule**: `getBookingByRef`
**Suggested Layer**: API

---

### TC-329: Event page for a non-existent id
**Category**: Negative
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Navigate to `/events/99999999`
**Expected Results**: "Event not found" with a "Browse Events" button
**Business Rule**: `EventDetailPage`
**Suggested Layer**: E2E / Component

---

### TC-330: A temporary server failure does not log the user out
**Category**: Negative
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Make `GET /api/auth/me` fail with 500 or a network error
2. Reload the page
**Expected Results**: User keeps their session or sees a retryable error. ⚠ Current behaviour: the token is deleted and the user is sent to `/login`
**Business Rule**: `AuthProvider` catch removes the token on any error
**Suggested Layer**: Component / E2E

---

### TC-331: Clear all bookings fails on the server
**Category**: Negative
**Priority**: P2
**Preconditions**: User has bookings; `DELETE /api/bookings` returns 500
**Steps**:
1. Click "Clear all bookings" and accept
**Expected Results**: Button is enabled again and an error is shown. ⚠ Current behaviour: no message; the error is unhandled
**Business Rule**: `handleClearAll` has no `catch`
**Suggested Layer**: Component

---

### TC-332: Failed event delete is rolled back
**Category**: Negative
**Priority**: P2
**Preconditions**: User owns an event; DELETE is mocked to return 500
**Steps**:
1. Delete the event and confirm
**Expected Results**: Row disappears, then returns; error toast shown
**Business Rule**: Optimistic delete rollback in `AdminEventsPage`
**Suggested Layer**: Component

---

## Edge Cases

### TC-400: Exactly 9 bookings — adding a 10th prunes oldest from a DIFFERENT event (preferred)
**Category**: Edge Case
**Priority**: P0
**Preconditions**: User has exactly 9 bookings across multiple events
**Steps**:
1. Note the ID of the oldest booking (different event from the new booking's event)
2. Create a new (10th) booking for Event X
3. Check the bookings list
**Expected Results**: Count stays at 9; oldest booking (different event) is gone; new booking is present
**Business Rule**: `findOldestUserBookingExcludingEvent` preferential pruning in `bookingService.createBooking`
**Suggested Layer**: API

---

### TC-401: Exactly 9 bookings all from same event — 10th triggers same-event fallback and burns seat
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User has 9 bookings all for Event X
**Steps**:
1. Create a new booking for Event X (10th)
2. Re-fetch Event X's available seats
**Expected Results**: Oldest booking removed; new booking created; `availableSeats` is permanently decremented by the new quantity (seat burned via `eventRepository.decrementSeats`)
**Business Rule**: `sameEventFallback = true` → `decrementSeats` called in `bookingService.createBooking`
**Suggested Layer**: API

---

### TC-402: Booking with quantity = 1 (minimum) — full happy path
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User is logged in; event has available seats
**Steps**:
1. Navigate to event detail page
2. Leave quantity at 1 (default minimum)
3. Fill customer form and confirm booking
**Expected Results**: Booking created with `quantity: 1`; `totalPrice = price × 1`; booking ref generated
**Business Rule**: quantity boundary: 1 is minimum
**Suggested Layer**: E2E

---

### TC-403: Booking with quantity = 10 (maximum)
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User is logged in; event has >= 10 available seats
**Steps**:
1. Navigate to event detail; click "+" 9 times to reach quantity 10
2. Fill form and confirm booking
**Expected Results**: Booking created with `quantity: 10`; `totalPrice = price × 10`; increment button disabled at 10
**Business Rule**: quantity boundary: 10 is maximum; UI should prevent going above 10
**Suggested Layer**: E2E

---

### TC-404: Refund eligibility boundary — quantity = 2 is NOT eligible (just above threshold)
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User has a booking with quantity = 2
**Steps**:
1. Navigate to booking detail
2. Click "Check eligibility for refund?"
3. Wait 4 seconds
**Expected Results**: Result shows "Not eligible for refund. Group bookings (2 tickets) are non-refundable."
**Business Rule**: Rule 8 — threshold is quantity === 1; quantity = 2 is the first ineligible value
**Suggested Layer**: E2E

---

### TC-405: Booking reference uniqueness — collision retry mechanism
**Category**: Edge Case
**Priority**: P2
**Preconditions**: Many bookings exist with the same event title prefix (stress scenario)
**Steps**:
1. Create many bookings for events starting with the same letter
2. Verify each `bookingRef` is unique in DB
**Expected Results**: All booking references are unique; no duplicates; fallback timestamp-based ref used after 10 failed attempts
**Business Rule**: `generateUniqueRef` — up to 10 retries, then timestamp fallback
**Suggested Layer**: Unit

---

### TC-406: Clear all bookings when only one booking exists
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User has exactly 1 booking
**Steps**:
1. Navigate to `/bookings`
2. Click "Clear all bookings" and confirm
**Expected Results**: Booking is deleted; page shows empty state; `DELETE /api/bookings` returns message "1 booking(s) cleared"
**Business Rule**: `clearAllBookings` — `deleteAllForUser` returns count of deleted records
**Suggested Layer**: E2E / API

---

### TC-407: Pagination on bookings list (API) — page 2 with partial results
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User has more than the default page limit of bookings visible in API
**Steps**:
1. Send `GET /api/bookings?page=2&limit=5`
**Expected Results**: Returns page 2 results; `pagination.page = 2`; `data` array contains at most 5 items
**Business Rule**: Pagination behavior in `bookingService.getBookings`
**Suggested Layer**: API

---

### TC-408: Event title starting with a number — booking ref prefix is uppercase of that character
**Category**: Edge Case
**Priority**: P2
**Preconditions**: An event exists whose title starts with a digit (e.g., "100 Days Festival")
**Steps**:
1. Book the event
2. Check the `bookingRef`
**Expected Results**: `bookingRef` starts with "1-XXXXXX" (digit is used as-is, `toUpperCase()` has no effect on digits)
**Business Rule**: `randomRef` — `prefix = (eventTitle?.[0] ?? 'E').toUpperCase()`
**Suggested Layer**: API / Unit

---

### TC-409: Book exactly the last remaining seats
**Category**: Edge Case
**Priority**: P0
**Preconditions**: Event with 3 seats and no bookings
**Steps**:
1. Book 3 tickets
2. View the event
**Expected Results**: Booking succeeds; event shows "SOLD OUT"
**Business Rule**: `personalAvailable < quantity` boundary
**Suggested Layer**: API / E2E

---

### TC-410: Book one more than the remaining seats
**Category**: Edge Case
**Priority**: P0
**Preconditions**: Event with 3 seats
**Steps**:
1. `POST /api/bookings` with quantity 4
**Expected Results**: 400 "Only 3 seat(s) available, but 4 requested"
**Business Rule**: `InsufficientSeatsError`
**Suggested Layer**: API

---

### TC-411: Quantity picker is capped by remaining seats
**Category**: Edge Case
**Priority**: P1
**Preconditions**: Event with 3 seats
**Steps**:
1. Click "+" until it stops
**Expected Results**: Stops at 3; "+" disabled; "(max 3)" shown
**Business Rule**: `maxQty = min(10, availableSeats)`
**Suggested Layer**: Component / E2E

---

### TC-412: The 9th booking does not prune
**Category**: Edge Case
**Priority**: P0
**Preconditions**: User has 8 bookings
**Steps**:
1. Create a 9th
**Expected Results**: All 9 exist, including the oldest
**Business Rule**: Rule 4 boundary
**Suggested Layer**: API

---

### TC-413: The 6th event does not prune
**Category**: Edge Case
**Priority**: P0
**Preconditions**: User owns 5 events
**Steps**:
1. Create a 6th
**Expected Results**: All 6 exist, including the oldest
**Business Rule**: Rule 3 boundary
**Suggested Layer**: API

---

### TC-414: Free event
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is logged in
**Steps**:
1. Create an event with price 0
2. Book 2 tickets
**Expected Results**: Event accepted; price and total show $0; `totalPrice = 0`
**Business Rule**: `price ≥ 0`
**Suggested Layer**: API / E2E

---

### TC-415: Prices with cents are displayed exactly
**Category**: Edge Case
**Priority**: P1
**Preconditions**: User owns an event priced $49.99
**Steps**:
1. View the event
2. Book 3 tickets
**Expected Results**: UI shows $49.99 and $149.97. ⚠ Current behaviour: rounded to $50 and $150; the API value is correct
**Business Rule**: Rule 9; `maximumFractionDigits: 0`; form allows `step="0.01"`
**Suggested Layer**: Component

---

### TC-416: Password length boundaries
**Category**: Edge Case
**Priority**: P2
**Preconditions**: None
**Steps**:
1. Register in the UI with 7 and then 8 characters meeting the other rules
2. Log in with 5 and then 6 characters
**Expected Results**: 7 rejected, 8 accepted; 5 blocked by the form, 6 sent to the API
**Business Rule**: `PASSWORD_RULES`; `LoginPage.validate`
**Suggested Layer**: Component

---

### TC-417: Name and phone length boundaries
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is authenticated
**Steps**:
1. Book with a 1- and a 2-character name
2. Book with a 9- and a 10-digit phone
**Expected Results**: Shorter values rejected, longer ones accepted
**Business Rule**: `bookingValidator`
**Suggested Layer**: API

---

### TC-418: Name padded with spaces
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is on the booking form
**Steps**:
1. Enter a space followed by "A" as the name and submit
**Expected Results**: Inline "Name must be at least 2 chars". ⚠ Current behaviour: passes the form, then the API rejects it with a generic "Validation failed" toast
**Business Rule**: UI checks untrimmed length; API trims first
**Suggested Layer**: Component

---

### TC-419: Customer email is stored as entered
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is authenticated
**Steps**:
1. Book with `Foo.Bar+x@gmail.com`
2. Read the booking
**Expected Results**: The email is shown as entered. ⚠ Current behaviour: stored as `foobar@gmail.com`
**Business Rule**: `normalizeEmail()` in `bookingValidator`
**Suggested Layer**: API

---

### TC-420: Email uniqueness ignores case
**Category**: Edge Case
**Priority**: P2
**Preconditions**: `user@example.com` is registered
**Steps**:
1. Register `USER@example.com`
**Expected Results**: Rejected as already registered (relies on the README's case-insensitive database collation)
**Business Rule**: Unique email; `utf8mb4_unicode_ci`
**Suggested Layer**: API

---

### TC-421: Text longer than the column limit
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is authenticated
**Steps**:
1. Create an event with a 192-character title
2. Create one with a valid image URL over 191 characters
**Expected Results**: 400 naming the field. ⚠ Likely current behaviour: 500; the columns are VARCHAR(191) and no validator limits length
**Business Rule**: `migration.sql`; `eventValidator`
**Suggested Layer**: API

---

### TC-422: Numbers above the database limits
**Category**: Edge Case
**Priority**: P3
**Preconditions**: User is authenticated
**Steps**:
1. Create an event with `price: 100000000`
2. Create one with `totalSeats: 3000000000`
**Expected Results**: 400. ⚠ Likely current behaviour: 500
**Business Rule**: `DECIMAL(10,2)`; `INT`
**Suggested Layer**: API

---

### TC-423: Pagination parameter boundaries
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is authenticated
**Steps**:
1. Send `GET /api/events` with `page=0`, `page=-1`, `limit=0`, `limit=-1`, `limit=abc` and `page=9999`
**Expected Results**: 0 and non-numeric fall back to page 1 or limit 10; page 9999 gives an empty list; negatives are refused or defaulted. ⚠ Likely current behaviour: `page=-1` gives 500 and `limit=-1` is passed to Prisma
**Business Rule**: `Number(x) || default` in the services
**Suggested Layer**: API

---

### TC-424: Simultaneous bookings for the last seat
**Category**: Edge Case
**Priority**: P1
**Preconditions**: Event with 1 seat
**Steps**:
1. Send 2 identical `POST /api/bookings` requests in parallel
**Expected Results**: One 201 and one 400. ⚠ Likely current behaviour: both can succeed; the check and insert are not in a transaction
**Business Rule**: Seat check in `createBooking`
**Suggested Layer**: API

---

### TC-425: Simultaneous bookings at the 9-booking limit
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User has 8 bookings
**Steps**:
1. Send 3 booking requests in parallel
2. List bookings
**Expected Results**: At most 9 bookings. ⚠ Likely current behaviour: the limit can be exceeded
**Business Rule**: Rule 4; count and insert are not atomic
**Suggested Layer**: API

---

### TC-426: Double-click on "Confirm Booking"
**Category**: Edge Case
**Priority**: P1
**Preconditions**: Booking form is filled in
**Steps**:
1. Double-click the button on a slow network
**Expected Results**: Only one booking is created; the button is in its loading state
**Business Rule**: `loading={isPending}` on the button
**Suggested Layer**: E2E

---

### TC-427: Booking an event whose date has passed
**Category**: Edge Case
**Priority**: P1
**Preconditions**: A past event exists (the seeded 2026 events, once their dates pass)
**Steps**:
1. Open the event and book it
**Expected Results**: Needs a product decision: no rule covers this. ⚠ Current behaviour: the booking succeeds
**Business Rule**: `createBooking` has no date check; event creation requires a future date
**Suggested Layer**: API

---

### TC-428: Lowercase title gives an uppercase ref prefix
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User owns an event titled "jazz night"
**Steps**:
1. Book it
**Expected Results**: `bookingRef` starts with `J-`
**Business Rule**: Rule 7; `toUpperCase()`
**Suggested Layer**: Unit

---

### TC-429: Title starting with an emoji
**Category**: Edge Case
**Priority**: P3
**Preconditions**: User owns an event titled "🎉 Party"
**Steps**:
1. Book it
2. Open the booking and look it up by ref
**Expected Results**: Ref starts with a readable character and lookup works. ⚠ Likely current behaviour: prefix is half of the emoji's character pair
**Business Rule**: Rule 7; `eventTitle[0]` splits surrogate pairs
**Suggested Layer**: Unit

---

### TC-430: Combined search, category and city filters
**Category**: Edge Case
**Priority**: P1
**Preconditions**: Events exist that match one, two and all filters
**Steps**:
1. Apply all three filters
**Expected Results**: Only events matching all three; other users' events never appear
**Business Rule**: `where.AND` with the ownership clause
**Suggested Layer**: API

---

### TC-431: Search containing special characters
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is logged in
**Steps**:
1. Search for `R&B #1`
2. Reload the page
**Expected Results**: Text is encoded in the URL and restored in the search box
**Business Rule**: `URLSearchParams` in `EventFilters`
**Suggested Layer**: Component / E2E

---

### TC-432: Event in a city missing from the filter list
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User creates an event in "Kolkata" (the city field is free text)
**Steps**:
1. Open the city filter on `/events`
**Expected Results**: The user can filter by that city. ⚠ Current behaviour: it is not in the fixed list; the seeded "Los Angeles" event has the same problem
**Business Rule**: `CITIES` in `EventFilters` vs free-text city
**Suggested Layer**: Component

---

### TC-433: Remove an event's image
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User owns an event with an image
**Steps**:
1. Edit it, clear the image URL and save
2. View the event
**Expected Results**: Image is removed and the placeholder shown. ⚠ Current behaviour: the old image stays, because an empty value is not sent
**Business Rule**: `imageUrl: … || undefined` in `EventForm`
**Suggested Layer**: E2E / Component

---

### TC-434: Image URL without https
**Category**: Edge Case
**Priority**: P2
**Preconditions**: User is logged in
**Steps**:
1. Create an event with image `http://example.com/a.jpg`
2. Repeat with `example.com/a.jpg`
3. Open `/events`
**Expected Results**: The URL is refused, or the page still renders. ⚠ Likely current behaviour: the API accepts both; in dev the events page throws, in production the image is broken
**Business Rule**: `isURL` defaults vs https-only `remotePatterns` in `next.config.js`
**Suggested Layer**: API / E2E

---

### TC-435: Delete the event currently being edited
**Category**: Edge Case
**Priority**: P3
**Preconditions**: User owns an event
**Steps**:
1. Click "Edit" on it
2. Delete the same event
3. Click "Update Event"
**Expected Results**: Form resets on delete, or a clear "not found" message appears
**Business Rule**: `selectedEvent` is not cleared on delete; the API returns 404
**Suggested Layer**: Component

---

## UI State

### TC-500: Bookings list shows skeleton loading state while fetching
**Category**: UI State
**Priority**: P1
**Preconditions**: User navigates to `/bookings` (slow network or first load)
**Steps**:
1. Navigate to `/bookings` with throttled network
2. Observe the page before data loads
**Expected Results**: 5 `BookingCardSkeleton` placeholders are shown while `isLoading = true`; no real booking data yet
**Business Rule**: `isLoading` branch in `BookingsContent`
**Suggested Layer**: Component / E2E

---

### TC-501: Bookings list shows empty state when user has no bookings
**Category**: UI State
**Priority**: P1
**Preconditions**: User is logged in with zero bookings
**Steps**:
1. Navigate to `/bookings`
**Expected Results**: Empty state renders with "No bookings yet", "You haven't booked any events yet..." description, and "Browse Events" button linking to `/events`
**Business Rule**: `bookings.length === 0` branch in `BookingsContent`
**Suggested Layer**: E2E / Component

---

### TC-502: Booking detail page shows loading spinner while fetching
**Category**: UI State
**Priority**: P2
**Preconditions**: User navigates to `/bookings/:id` on slow network
**Steps**:
1. Navigate to `/bookings/:id` with throttled network
2. Observe the page before data loads
**Expected Results**: Full-screen spinner (`Spinner size="lg"`) is visible while `isLoading = true`
**Business Rule**: `isLoading` branch in `BookingDetailPage`
**Suggested Layer**: Component

---

### TC-503: Cancel booking confirmation dialog appears before deletion
**Category**: UI State
**Priority**: P0
**Preconditions**: User is on a booking detail page
**Steps**:
1. Click "Cancel Booking" button
2. Observe dialog
**Expected Results**: `ConfirmDialog` appears with title "Cancel this booking?", description mentioning the booking ref and seat count, "Yes, cancel it" and close buttons
**Business Rule**: Two-step confirmation prevents accidental cancellations
**Suggested Layer**: E2E / Component

---

### TC-504: Cancel booking dialog close without confirming does NOT cancel
**Category**: UI State
**Priority**: P1
**Preconditions**: User is on a booking detail page
**Steps**:
1. Click "Cancel Booking"
2. Click "Cancel" on the dialog (not "Yes, cancel it")
3. Observe booking status
**Expected Results**: Dialog closes; booking remains in the list; no API call made
**Business Rule**: `onClose` sets `confirm = false`; `handleCancel` only runs on confirm
**Suggested Layer**: E2E

---

### TC-505: Booking detail breadcrumb displays the booking reference
**Category**: UI State
**Priority**: P2
**Preconditions**: User navigates to a valid booking detail page
**Steps**:
1. Navigate to `/bookings/:id`
2. Observe the breadcrumb nav at the top
**Expected Results**: Breadcrumb shows "My Bookings / {bookingRef}" where bookingRef is in monospace font
**Business Rule**: Breadcrumb uses `booking.bookingRef`
**Suggested Layer**: E2E

---

### TC-506: Cancel booking success — toast and redirect
**Category**: UI State
**Priority**: P0
**Preconditions**: User confirms booking cancellation
**Steps**:
1. Confirm cancellation in the dialog
2. Observe page transition and notifications
**Expected Results**: Success toast "Booking cancelled successfully" appears; user is redirected to `/bookings`
**Business Rule**: `onSuccess` callback in `handleCancel`
**Suggested Layer**: E2E

---

### TC-507: "Clear all bookings" button shows "Clearing..." while in progress
**Category**: UI State
**Priority**: P2
**Preconditions**: User has bookings; network is slow
**Steps**:
1. Click "Clear all bookings" and confirm dialog
2. Observe the button state while request is in flight
**Expected Results**: Button text changes to "Clearing…" and is disabled (`disabled:opacity-50`) during the API call
**Business Rule**: `clearing` state variable in `BookingsContent`
**Suggested Layer**: Component / E2E

---

### TC-508: Refund eligibility — "Check eligibility" button hidden after result shown
**Category**: UI State
**Priority**: P2
**Preconditions**: User is on a booking detail page in idle refund state
**Steps**:
1. Click "Check eligibility for refund?"
2. Wait for result to appear
**Expected Results**: After status transitions from "idle" → "checking" → "eligible/ineligible", the initial button is no longer visible; spinner replaces it during check; result card replaces spinner after 4 seconds
**Business Rule**: `RefundEligibility` component status state machine: idle → checking → eligible/ineligible
**Suggested Layer**: E2E / Component

---

### TC-509: Booking detail shows "Access Denied" state for 403 errors
**Category**: UI State
**Priority**: P0
**Preconditions**: Another user's booking ID is known
**Steps**:
1. Log in as User B
2. Navigate to `/bookings/:userA_booking_id`
3. Observe the rendered state
**Expected Results**: `EmptyState` with title "Access Denied" and description "You are not authorized to view this booking." renders (not "Booking not found")
**Business Rule**: Frontend checks `error.status === 403` to differentiate Access Denied vs Not Found
**Suggested Layer**: E2E

---

### TC-510: Bookings page pagination UI renders when total exceeds page size
**Category**: UI State
**Priority**: P2
**Preconditions**: API returns `pagination.totalPages > 1`
**Steps**:
1. Navigate to `/bookings` with enough bookings to trigger multi-page response
2. Observe pagination controls
**Expected Results**: `Pagination` component renders with correct `currentPage` and `totalPages`; clicking next page updates URL `?page=N` and loads next page of bookings
**Business Rule**: Pagination in `BookingsContent` driven by `pagination` from API response
**Suggested Layer**: E2E / Component

---

### TC-511: Events list loading state
**Category**: UI State
**Priority**: P2
**Preconditions**: Slow network
**Steps**:
1. Open `/events`
**Expected Results**: 12 skeleton cards until data arrives
**Business Rule**: `isLoading` in `EventsContent`
**Suggested Layer**: Component

---

### TC-512: Events list empty state
**Category**: UI State
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Search for text that matches nothing
**Expected Results**: "No events found" with the hint about adjusting filters
**Business Rule**: `events.length === 0`
**Suggested Layer**: Component / E2E

---

### TC-513: Events list error state and retry
**Category**: UI State
**Priority**: P1
**Preconditions**: `GET /api/events` is mocked to fail, then succeed
**Steps**:
1. Open `/events`
2. Click "Retry"
**Expected Results**: "Couldn't load events" shown, then the list after retry
**Business Rule**: `isError` in `EventsContent`
**Suggested Layer**: Component

---

### TC-514: Sandbox banner appears with more than 5 events
**Category**: UI State
**Priority**: P1
**Preconditions**: Accounts where `/events` shows 5 and 6 events
**Steps**:
1. Open `/events` with each
**Expected Results**: No banner with 5; banner with 6, mentioning 9 bookings and 6 custom events
**Business Rule**: Rule 5; `events.length > 5`
**Suggested Layer**: Component / E2E

---

### TC-515: Bookings page sandbox banner
**Category**: UI State
**Priority**: P2
**Preconditions**: User is close to 9 bookings
**Steps**:
1. Open `/bookings`
**Expected Results**: A limit warning appears. ⚠ Current behaviour: no such banner exists; confirm whether the rule or the page is wrong
**Business Rule**: Rule 5 (bookings page)
**Suggested Layer**: Component

---

### TC-516: Sold-out event display
**Category**: UI State
**Priority**: P0
**Preconditions**: User has booked all seats of an event
**Steps**:
1. View its card
2. Open its detail page by URL
**Expected Results**: Card shows "SOLD OUT" and a disabled "Sold Out" button; detail shows "SOLD OUT" and a disabled submit button
**Business Rule**: `soldOut` in `EventCard` and `BookingForm`
**Suggested Layer**: E2E / Component

---

### TC-517: Low-seat indicator
**Category**: UI State
**Priority**: P2
**Preconditions**: Events with 11, 10 and 1 seats
**Steps**:
1. View their cards
**Expected Results**: "11 seats available"; "10 seats left!"; "1 seat left!"
**Business Rule**: `SeatsIndicator`, threshold ≤ 10
**Suggested Layer**: Component

---

### TC-518: "Featured" label only on static events
**Category**: UI State
**Priority**: P2
**Preconditions**: One static and one own event
**Steps**:
1. View both cards and detail pages
**Expected Results**: Only the static event shows "Featured"; its detail page also shows the practice notice
**Business Rule**: `event.isStatic`
**Suggested Layer**: Component

---

### TC-519: Static events are read-only in the admin table
**Category**: UI State
**Priority**: P1
**Preconditions**: User is logged in
**Steps**:
1. Open `/admin/events`
**Expected Results**: Static rows show "Read-only" with no Edit or Delete; own rows show both
**Business Rule**: Rule 3; `AdminEventsPage`
**Suggested Layer**: E2E / Component

---

### TC-520: Clear filters button
**Category**: UI State
**Priority**: P2
**Preconditions**: User is on `/events`
**Steps**:
1. Check the button with no filters
2. Set search, category and city
3. Click "Clear filters"
**Expected Results**: Hidden without filters; clicking empties all inputs and the URL query and restores the list
**Business Rule**: `hasFilters`, `clearAll`
**Suggested Layer**: Component / E2E

---

### TC-521: Search is debounced
**Category**: UI State
**Priority**: P2
**Preconditions**: User is on `/events`
**Steps**:
1. Type a 6-letter word quickly
**Expected Results**: One events request with the final text about 300ms after typing stops
**Business Rule**: `useDebounce(search, 300)`
**Suggested Layer**: Component

---

### TC-522: Direct link to a later events page
**Category**: UI State
**Priority**: P1
**Preconditions**: API returns at least 2 pages (13+ events, mocked if necessary)
**Steps**:
1. Open `/events?page=2` directly
2. Then open an event from page 2 and press Back
**Expected Results**: Page 2 is shown both times. ⚠ Current behaviour (from code): resets to page 1, because the filter component removes `page` when it mounts
**Business Rule**: Mount effect in `EventFilters`; page size 12
**Suggested Layer**: E2E / Component

---

### TC-523: Browser Back keeps filter inputs in sync
**Category**: UI State
**Priority**: P2
**Preconditions**: User is on `/events`
**Steps**:
1. Select "Concert", then "Sports"
2. Press Back
**Expected Results**: List and dropdown both show "Concert". ⚠ Current behaviour (from code): the list changes but the dropdown stays on "Sports"
**Business Rule**: `EventFilters` reads the URL only on first render
**Suggested Layer**: E2E

---

### TC-524: Live password checklist
**Category**: UI State
**Priority**: P2
**Preconditions**: User is on `/register`
**Steps**:
1. Type characters that satisfy the 4 rules one at a time
**Expected Results**: Each rule turns green when met and grey when no longer met
**Business Rule**: `PASSWORD_RULES`
**Suggested Layer**: Component

---

### TC-525: Auth buttons show progress
**Category**: UI State
**Priority**: P2
**Preconditions**: Slow network
**Steps**:
1. Submit the login form
2. Submit the register form
**Expected Results**: "Signing in…" and "Creating account…"; button disabled until the response arrives
**Business Rule**: `loading` state
**Suggested Layer**: Component

---

### TC-526: Price summary follows quantity
**Category**: UI State
**Priority**: P1
**Preconditions**: User is on an event priced $100
**Steps**:
1. Click "+" twice, then "−" once
**Expected Results**: Total shows $100, $200, $300, then $200; "−" is disabled at 1
**Business Rule**: Rule 9; `BookingForm`
**Suggested Layer**: Component

---

### TC-527: Cancelled booking is not shown from cache
**Category**: UI State
**Priority**: P2
**Preconditions**: User has a booking
**Steps**:
1. Cancel it from its detail page
2. Press Back within 30s
**Expected Results**: "Booking not found". ⚠ Current behaviour (from code): the cached booking is shown as confirmed; the `booking` query is not invalidated
**Business Rule**: `useCancelBooking` invalidations
**Suggested Layer**: E2E

---

### TC-528: Seats refresh after clearing all bookings
**Category**: UI State
**Priority**: P2
**Preconditions**: User has a booking of 2 for an event; `/events` viewed in the last 30s
**Steps**:
1. Clear all bookings
2. Go to `/events` via the navbar
**Expected Results**: Seats include the 2 released tickets. ⚠ Current behaviour (from code): old count for up to 30s; clear-all refreshes only the bookings list
**Business Rule**: Rule 4 "immediately frees seats"; `handleClearAll`
**Suggested Layer**: E2E

---

### TC-529: "Clear all bookings" when there are none
**Category**: UI State
**Priority**: P3
**Preconditions**: User has no bookings
**Steps**:
1. Open `/bookings`
2. Click "Clear all bookings" and accept
**Expected Results**: Button is shown even when the list is empty; the empty state remains and no error appears
**Business Rule**: Button is rendered unconditionally in `BookingsContent`
**Suggested Layer**: Component

---

### TC-530: Dismissing the clear-all prompt
**Category**: UI State
**Priority**: P1
**Preconditions**: User has bookings
**Steps**:
1. Click "Clear all bookings" and dismiss the browser prompt
**Expected Results**: No request sent; bookings remain
**Business Rule**: `if (!confirm(…)) return`
**Suggested Layer**: E2E

---

### TC-531: Admin bookings status filter
**Category**: UI State
**Priority**: P2
**Preconditions**: User has a booking
**Steps**:
1. On `/admin/bookings` choose "Confirmed", then "Cancelled"
**Expected Results**: "Confirmed" lists the booking; "Cancelled" always shows "No bookings found", since cancelling deletes the record
**Business Rule**: `STATUS_OPTIONS`; status is always "confirmed"
**Suggested Layer**: Component / API

---

### TC-532: Dialogs close by Escape, backdrop and X
**Category**: UI State
**Priority**: P2
**Preconditions**: User has a booking
**Steps**:
1. Open the cancel dialog and close it each way
**Expected Results**: Dialog closes each time; nothing is cancelled; page scroll is restored
**Business Rule**: `Modal`
**Suggested Layer**: Component

---

### TC-533: Escape while a cancellation is in progress
**Category**: UI State
**Priority**: P3
**Preconditions**: Slow network
**Steps**:
1. Confirm a cancellation
2. Press Escape before it finishes
**Expected Results**: Key is ignored with no console error. ⚠ Current behaviour (from code): throws, because `onClose` is undefined while loading
**Business Rule**: `ConfirmDialog` passes `undefined`; `Modal` calls `onClose()`
**Suggested Layer**: Component

---

### TC-534: Cancel edit
**Category**: UI State
**Priority**: P2
**Preconditions**: User owns an event
**Steps**:
1. Click "Edit", change the title, click "Cancel edit"
**Expected Results**: Form is empty and titled "New Event"; the event is unchanged
**Business Rule**: `clearEdit`
**Suggested Layer**: Component

---

### TC-535: Navbar state
**Category**: UI State
**Priority**: P2
**Preconditions**: User is logged in
**Steps**:
1. Visit each section
2. Open the Admin menu and click outside it
3. Open the menu at mobile width
**Expected Results**: Only the current section is highlighted; Admin menu closes; mobile menu closes after choosing a link. ⚠ Current behaviour: on mobile "Home" is highlighted on every page
**Business Rule**: `Navbar`; mobile uses `startsWith('/')`
**Suggested Layer**: Component

---

### TC-536: Explore links follow the feature flag
**Category**: UI State
**Priority**: P3
**Preconditions**: Backend with `SHOW_EXPLORE_LINKS` true, then false
**Steps**:
1. Open `/login` with each setting
**Expected Results**: Links appear only when true. `/register` always shows them
**Business Rule**: `/api/config`; `LoginPage`, `RegisterPage`
**Suggested Layer**: Component

---

### TC-537: Success toast disappears
**Category**: UI State
**Priority**: P3
**Preconditions**: User is logged in
**Steps**:
1. Create an event and watch the toast
2. Repeat and click its × button
**Expected Results**: Toast disappears after about 4.5s, or at once when dismissed
**Business Rule**: `ToastItem` timeout
**Suggested Layer**: Component
