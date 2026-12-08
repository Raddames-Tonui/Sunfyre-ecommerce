# Storefront: what changed

The storefront now signs people in the same way sunfyre-web does, and shows every time in the shopper's own
time zone. The prototype login (browser-only accounts, a refresh call the backend no longer has) is gone.

## Headline

- One call at start: `GET /platform/me/context`. No refresh call. The backend renews tokens in the
  middleware, so the browser never asks for a new token.
- A signed-out visitor makes one call too: `GET /platform/login-context` (app settings and a captcha).
- Sign in and MFA verify return the whole context, so nothing is asked after them.
- A shopper sees THEIR time. Staff systems default to the company time; client systems do the opposite.

## How sign in works now

Where to read it: `src/auth/`.

- `sessionStore.ts` holds who is signed in. It lives outside React, so StrictMode, two components, or a
  route guard asking at the same moment can never cause a second request.
- `guards.ts` runs before a route opens: `requireAuth` for account pages, `requireGuest` for login pages.
- A tri-state hint in localStorage (`sf_session_hint`) lets a signed-out visitor skip the context call.
  It is only a shortcut. The server is always the truth.
- Server unreachable is not the same as signed out. Nobody is signed out because of a network error, and
  local orders are never wiped by one. The storefront keeps browsing and shows a banner. Account pages
  show a retry panel.
- A 401 anywhere ends the session locally and the login page says why ("session expired").
- Idle logout (`IdleGuard`): the idle time comes from the server (`app.idle_logout_minutes`), is shared
  between tabs, warns 60 seconds before, and pings `POST /auth/keepalive` while the shopper is active.
- Other tabs: signing in or out in one tab updates the others (`crossTab.ts`, BroadcastChannel).
- Gates: a session that must change its password (`PASSWORD_CHANGE`) or enrol MFA (`MFA_ENROLL`) is sent
  to the right page, on first load and in the middle of a session (`GateGuard`, plus the 403 codes
  `PASSWORD_CHANGE_REQUIRED` and `MFA_ENROLLMENT_REQUIRED`).
- New page `/auth/mfa-enroll` (QR code and backup codes). Before, the prototype signed the person out.
- Sign out never leaves a half signed-in state: a network failure keeps the session and says so; any
  other answer signs out locally.
- `X-App-Id: STOREFRONT` is sent on every request, so the server knows which surface is asking.

## The time zone rule (client systems)

Where to read it: `src/auth/userZone.ts` (pure functions, covered by tests) and `src/time/`.

Display zone, first match wins:

1. the zone the shopper chose on purpose (source USER)
2. the zone of the device they are using
3. a zone the server saved earlier (a device that cannot tell its zone)
4. the company zone (`app.company_time_zone`)
5. UTC

Also:

- The device zone is sent to the server as an automatic zone (`PUT /platform/me/timezone` with
  `source: "AUTO"`), so emails and receipts agree with what was shown. It is only sent when: signed in,
  not gated, customer surface, the device gives a real region id (not "UTC" or "Etc/..."), the shopper
  has not chosen a zone, and the server does not already hold it.
- Automatic detection never overwrites a chosen zone. If the server says `changed: false`, the context is
  reloaded and the screen shows what the server holds.
- "Follow my device" (`{ reset: true }`) returns to rule 2.
- A calendar day string ("2026-12-25") is never shifted by a zone.
- The server clock is used for "now" (`server_time`), so a wrong device clock does not break "2 hours ago"
  or the time an order is stamped with.
- 12 hour / 24 hour follows the saved preference (`time_format`), otherwise the device locale.
- All formatting goes through `src/time/format.ts` (`useFormatters()` in components). The old
  `formatDate` in `lib/utils.ts` is removed.

## Account pages

- Profile: zone picker with a plain explanation of which rule is in effect, time format, password row,
  two-step verification row (`src/components/account/`).
- Orders and rewards: the order date and the points expiry date use the formatters. The login page shows
  a lockout time ("try again after 14:05") in the shopper's zone.
- Checkout: an order is stamped with the server clock, and the year in its order number is the year in the
  shopper's zone, so it matches the date shown on their orders.
- The storefront shows few timestamps today. Anything added later should use `useFormatters()` or the
  functions in `src/time/format.ts`, never `toLocaleString` or `new Date().getFullYear()` directly.

## Local shopping data

Wishlist, orders, saved addresses and the title still live in this browser (the ecommerce plugin has no
endpoints for them yet). They moved to `src/store/commerceStore.ts` and are tied to the signed-in account
(`ownerId`), so one person's orders are never shown to another. The wishlist belongs to the browser and
survives sign in and sign out, as before.

## Removed

- `store/authStore.ts` (browser-only accounts with plaintext passwords) and `lib/guards.ts`.
- Mock auth in `lib/api.ts`.
- The `/auth/refresh` boot call.
- Old keys `heathrow_users` and `heathrow-auth` are deleted from the browser once (`auth/legacy.ts`).

## Needs your attention

1. Run `npm install`. One new dependency: `qrcode.react` (for the MFA enrolment page).
2. `src/routeTree.gen.ts` was edited by hand to add `/auth/mfa-enroll`. It regenerates when you run
   `npm run dev`.
3. Name, email and phone are read-only on the profile page, with a "contact us" link. I found no backend
   endpoint that lets a customer edit them. Tell me the endpoint and it is a small change.
4. Time format uses `PATCH /platform/me/preferences` (the way sunfyre-web does it). I could not confirm
   that the customer surface is allowed to call it.
5. The answer shape of `PUT /platform/me/timezone` is assumed. Only `changed` is read, and every field is
   optional.
6. Backend suggestions, both optional:
   - With no usable product licence, the context gives `active: null` and no `active_error`. The client
     explains it from `license_status`, but an `active_error` would be cleaner.
   - After a company time zone edit, call `AuthCaches.invalidateAll()` so shoppers on the company zone
     pick it up at once.
7. Your zip had no `vite.config.*` or `index.html`, so I did not add any. `VITE_API_PROXY_TARGET` in
   `.env` is read by your Vite config, which I did not touch.

## What was verified, and what was not

Verified here:

- 44 behaviour tests pass. They run the real source files with the libraries replaced by small stand-ins
  (session boot, sign in, MFA, gates, idle, cross tab, zone rules, DST, store ownership).
- A mutation check: breaking three rules on purpose made 6 tests fail, and restoring them made 44 pass.
- TypeScript strict check against stand-in library types: no new errors compared with your original. The 2
  remaining errors (`CategoryPage.tsx`, `SearchPage.tsx`, two different `Product` types) were already in the
  original and are untouched.

Not verified (no network in my workspace):

- `npm install`, `vite build`, a run in a real browser, and a live backend. Please run
  `npm install && npm run dev` and sign in once against the backend before relying on it.
