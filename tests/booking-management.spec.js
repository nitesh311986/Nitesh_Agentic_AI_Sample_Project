import { test, expect } from '@playwright/test';

const BASE_URL      = 'https://eventhub.rahulshettyacademy.com';
const USER_EMAIL    = 'rahulshetty1@gmail.com';
const USER_PASSWORD = 'Magiclife1!';

const CUSTOMER = { name: 'Test User', email: 'testuser@example.com', phone: '9876543210' };

// ── Helpers ────────────────────────────────────────────────────────────────────

async function login(page) {
  await page.goto(`${BASE_URL}/login`);
  await page.getByPlaceholder('you@email.com').fill(USER_EMAIL);
  await page.getByLabel('Password').fill(USER_PASSWORD);
  await page.locator('#login-btn').click();
  // Home page loads after login — "Browse Events →" link confirms successful auth
  await expect(page.getByRole('link', { name: /Browse Events/i }).first()).toBeVisible();
}

/**
 * Books the first available (non-sold-out) event on the events page.
 * Returns { bookingRef, eventTitle, eventPrice }; eventPrice is the formatted
 * per-ticket price from the event card, e.g. "$1,499".
 * Precondition: user must be logged in before calling.
 */
async function bookEvent(page) {
  await page.goto(`${BASE_URL}/events`);

  // Sold-out cards share the book-now-btn test id but read "Sold Out", so match on text
  const firstCard = page.getByTestId('event-card').filter({
    has: page.getByTestId('book-now-btn').filter({ hasText: 'Book Now' }),
  }).first();
  await expect(firstCard).toBeVisible();

  // Capture title and price before navigating away
  const eventTitle = (await firstCard.locator('h3').textContent())?.trim() ?? '';
  const eventPrice = (await firstCard.getByText(/^\$[\d,]+$/).textContent())?.trim() ?? '';
  console.log(`Booking event: "${eventTitle}" at ${eventPrice}`);

  await firstCard.getByTestId('book-now-btn').click();
  await expect(page).toHaveURL(/\/events\/\d+/);

  // Fill booking form
  await page.getByLabel('Full Name').fill(CUSTOMER.name);
  await page.locator('#customer-email').fill(CUSTOMER.email);
  await page.getByPlaceholder('+91 98765 43210').fill(CUSTOMER.phone);
  await page.locator('.confirm-booking-btn').click();

  // Wait for confirmation card
  const refEl = page.locator('.booking-ref').first();
  await expect(refEl).toBeVisible();
  const bookingRef = (await refEl.textContent())?.trim() ?? '';
  console.log(`Booking confirmed. Ref: ${bookingRef}`);
  return { bookingRef, eventTitle, eventPrice };
}

/** Booking detail section card (innermost div containing the section heading). */
function detailSection(page, title) {
  return page.locator('div').filter({
    has: page.getByRole('heading', { name: title, exact: true }),
  }).last();
}

/** Label/value row inside a booking detail section (innermost div containing the label). */
function detailRow(page, sectionTitle, label) {
  return detailSection(page, sectionTitle).locator('div').filter({
    has: page.getByText(label, { exact: true }),
  }).last();
}

/**
 * Clears all bookings. Safe to call when already empty.
 */
async function clearBookings(page) {
  await page.goto(`${BASE_URL}/bookings`);
  const alreadyEmpty = await page.getByText('No bookings yet').isVisible().catch(() => false);
  if (alreadyEmpty) return;

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: /clear all bookings/i }).click();
  await expect(page.getByText('No bookings yet')).toBeVisible();
}

// ── Test Suite ─────────────────────────────────────────────────────────────────

test.describe('Booking Management — Critical Happy Paths', () => {

  // TC-001 ───────────────────────────────────────────────────────────────────
  test('TC-001: displays booking card on bookings list page', async ({ page }) => {
    // -- Step 1: Login, clear state, create one booking --
    await login(page);
    await clearBookings(page);
    const { bookingRef, eventTitle, eventPrice } = await bookEvent(page);

    // -- Step 2: Navigate to /bookings --
    await page.goto(`${BASE_URL}/bookings`);

    // -- Step 3: Assert booking card appears with correct data --
    const card = page.getByTestId('booking-card').filter({ hasText: bookingRef });
    await expect(card).toBeVisible();
    await expect(card.getByRole('heading', { name: eventTitle, exact: true })).toBeVisible();
    await expect(card.getByText('confirmed', { exact: true })).toBeVisible();

    // -- Step 4: Assert quantity and total (one ticket, so total equals the event price) --
    await expect(card).toContainText(/\b1 ticket\b/);
    await expect(card.getByText(eventPrice, { exact: true })).toBeVisible();

    // -- Step 5: Assert the card links to the booking detail page --
    await expect(card.getByRole('link', { name: 'View Details' })).toHaveAttribute('href', /\/bookings\/\d+$/);
  });

  // TC-002 + TC-505 ──────────────────────────────────────────────────────────
  test('TC-002: shows all sections on booking detail page', async ({ page }) => {
    // -- Step 1: Login, clear state, create one booking --
    await login(page);
    await clearBookings(page);
    const { bookingRef, eventTitle, eventPrice } = await bookEvent(page);

    // -- Step 2: Navigate to /bookings and click View Details --
    await page.goto(`${BASE_URL}/bookings`);
    const card = page.getByTestId('booking-card').filter({ hasText: bookingRef });
    await card.getByRole('link', { name: 'View Details' }).click();
    await expect(page).toHaveURL(/\/bookings\/\d+$/);
    const bookingId = new URL(page.url()).pathname.split('/').pop();

    // -- Step 3: Verify breadcrumb (TC-505) and header both show the booking ref --
    const breadcrumb = page.getByRole('main').getByRole('navigation');
    await expect(breadcrumb.getByRole('link', { name: 'My Bookings' })).toBeVisible();
    await expect(breadcrumb.getByText(bookingRef, { exact: true })).toBeVisible();
    await expect(page.locator('span.font-mono.font-bold')).toHaveText(bookingRef);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(eventTitle);

    // -- Step 4: Verify event details section (all fields populated) --
    await expect(detailRow(page, 'Event Details', 'Event')).toContainText(eventTitle);
    for (const label of ['Category', 'Date', 'Venue', 'City']) {
      await expect(detailRow(page, 'Event Details', label)).toHaveText(new RegExp(`^${label}\\s*[^\\s—]`));
    }

    // -- Step 5: Verify customer details section --
    await expect(detailRow(page, 'Customer Details', 'Name')).toContainText(CUSTOMER.name);
    await expect(detailRow(page, 'Customer Details', 'Email')).toContainText(CUSTOMER.email);
    await expect(detailRow(page, 'Customer Details', 'Phone')).toContainText(CUSTOMER.phone);

    // -- Step 6: Verify payment summary (one ticket, so total equals the event price) --
    await expect(detailRow(page, 'Payment Summary', 'Tickets')).toHaveText(/^Tickets\s*1$/);
    await expect(detailRow(page, 'Payment Summary', 'Price per ticket').getByText(eventPrice, { exact: true })).toBeVisible();
    await expect(detailRow(page, 'Payment Summary', 'Total Paid').getByText(eventPrice, { exact: true })).toBeVisible();

    // -- Step 7: Verify booking ID and refund eligibility check --
    await expect(detailRow(page, 'Booking Information', 'Booking ID')).toContainText(`#${bookingId}`);
    await expect(page.getByTestId('check-refund-btn')).toBeVisible();
  });

  // TC-006 ───────────────────────────────────────────────────────────────────
  test('TC-006: navigates to bookings list after booking via View My Bookings link', async ({ page }) => {
    // -- Step 1: Login and clear state --
    await login(page);
    await clearBookings(page);

    // -- Step 2: Book the first available event --
    await page.goto(`${BASE_URL}/events`);
    const firstCard = page.getByTestId('event-card').filter({
      has: page.getByTestId('book-now-btn'),
    }).first();
    await expect(firstCard).toBeVisible();
    await firstCard.getByTestId('book-now-btn').click();
    await expect(page).toHaveURL(/\/events\/\d+/);

    await page.getByLabel('Full Name').fill('Test User');
    await page.locator('#customer-email').fill('testuser@example.com');
    await page.getByPlaceholder('+91 98765 43210').fill('9876543210');
    await page.locator('.confirm-booking-btn').click();

    // -- Step 3: Confirm booking ref appears on confirmation card --
    const refEl = page.locator('.booking-ref').first();
    await expect(refEl).toBeVisible();
    const bookingRef = (await refEl.textContent())?.trim() ?? '';
    console.log(`Booking confirmed. Ref: ${bookingRef}`);

    // -- Step 4: Click "View My Bookings" link on confirmation card --
    await page.getByRole('link', { name: 'View My Bookings' }).click();
    await expect(page).toHaveURL(`${BASE_URL}/bookings`);

    // -- Step 5: Assert the new booking appears in the list --
    const bookingCard = page.getByTestId('booking-card').filter({ hasText: bookingRef });
    await expect(bookingCard).toBeVisible();
  });

  // TC-102 ───────────────────────────────────────────────────────────────────
  test('TC-102: booking reference starts with first letter of event title (uppercase)', async ({ page }) => {
    // -- Step 1: Login and clear state --
    await login(page);
    await clearBookings(page);

    // -- Step 2: Book first available event and capture title --
    const { bookingRef, eventTitle } = await bookEvent(page);

    // -- Step 3: Assert ref starts with the event title's first char --
    const expectedPrefix = eventTitle[0].toUpperCase();
    expect(bookingRef).toMatch(new RegExp(`^${expectedPrefix}-[A-Z0-9]{6}$`));
    console.log(`Ref "${bookingRef}" correctly starts with "${expectedPrefix}-" (event: "${eventTitle}")`);
  });

  // TC-003 + TC-506 ──────────────────────────────────────────────────────────
  test('TC-003: cancels booking from detail page — shows toast and redirects', async ({ page }) => {
    // -- Step 1: Login, clear state, create one booking --
    await login(page);
    await clearBookings(page);
    const { bookingRef } = await bookEvent(page);

    // -- Step 2: Navigate to booking detail via View Details --
    await page.goto(`${BASE_URL}/bookings`);
    const card = page.getByTestId('booking-card').filter({ hasText: bookingRef });
    await card.getByRole('link', { name: 'View Details' }).click();
    await expect(page).toHaveURL(/\/bookings\/\d+/);

    // -- Step 3: Click Cancel Booking button on detail page --
    await page.getByRole('button', { name: 'Cancel Booking' }).click();

    // -- Step 4: Assert React confirmation dialog appears --
    await expect(page.getByText('Cancel this booking?')).toBeVisible();
    await expect(page.locator('#confirm-dialog-yes')).toBeVisible();

    // -- Step 5: Confirm cancellation --
    await page.locator('#confirm-dialog-yes').click();

    // -- Step 6: Assert redirect to /bookings and success toast --
    await expect(page).toHaveURL(`${BASE_URL}/bookings`);
    await expect(page.getByText('Booking cancelled successfully')).toBeVisible();

    // -- Step 7: Assert booking is no longer in the list --
    await expect(page.getByText('No bookings yet')).toBeVisible();
  });

  // TC-004 ───────────────────────────────────────────────────────────────────
  test('TC-004: clears all bookings and shows empty state', async ({ page }) => {
    // -- Step 1: Login, clear state, create one booking --
    await login(page);
    await clearBookings(page);
    await bookEvent(page);

    // -- Step 2: Navigate to /bookings and verify booking exists --
    await page.goto(`${BASE_URL}/bookings`);
    await expect(page.getByTestId('booking-card').first()).toBeVisible();

    // -- Step 3: Click "Clear all bookings" and accept browser confirm dialog --
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: /clear all bookings/i }).click();

    // -- Step 4: Assert empty state --
    await expect(page.getByText('No bookings yet')).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: 'Browse Events' })).toBeVisible();
  });

});
