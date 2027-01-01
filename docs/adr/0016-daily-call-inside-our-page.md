# 0016. A Daily call runs inside our own page

- Status: Accepted (owner chose Option 1, 2026-12-21)
- Date: 2026-12-21
- Deciders: owner (decision 392, Part 2); frontend; backend (Join session redirect loop)
- Amends: 0009 (Join is an ordinary link to our own entry route), for Daily sessions only

## Context and problem statement

Under ADR 0009 the entry route sends the whole tab to Daily Prebuilt, which is
Daily's own page. On 11 Dec (session 01a222f0) and 20 Dec (01a283dc), Prebuilt
closed within seconds without the person ever joining. Its exit redirect then sent
them back to our page, where they pressed Join again, 35 times on 20 Dec. Daily never
saw them, and we have no client code on Daily's page, so nobody knows why. Decision
392 Part 1 (the server spots entry trouble and offers a move to Google Meet) gets
people into a call. It still doesn't tell us the cause, and every failure costs a
Google Meet move.

## Decision drivers

- Show the person the real reason a call failed (camera or mic refused, room
  expired, connection), in our words, on our page.
- Report each failure to PostHog and Sentry (ADR 0012), so we fix causes instead of
  guessing.
- Keep what ADR 0009 secured: every way of opening Join records the arrival, the
  server's clock decides, and nothing is prefetched.
- The token is exposed as little as possible: never in our URL, storage, analytics or
  a log. daily-js itself puts it in the iframe's `src` (`?t=`, checked in 0.96.0), so
  the call page is never session-replayed and the frame is `data-no-replay`.
- Offer the Meet fallback inside the call when `moved_to_meet_at` appears.

## Considered options

1. **Daily Prebuilt in an iframe on our page** (`Daily.createFrame`, on
   `/sessions/{id}/call`). Daily's UI, our events and our page around it.
2. **Our own call UI on a call object** (`createCallObject`): full control, but a
   whole video UI to build, test and keep working on every device.
3. **Keep the top-level redirect** and rely on Part 1 alone: no new dependency, and
   still no cause.

## Decision

Option 1, for Daily sessions only. Meet, Zoom and custom links keep ADR 0009 and 0013
unchanged.

- Join still links to `/sessions/{id}/enter`, which still sends `/join` (the
  arrival). For a Daily session it 303s to `/sessions/{id}/call`, not to Daily.
- `/call` asks for the room URL and a meeting token with
  `POST /api/v1/sessions/{id}/call-token` (not `/door` or `/join`, which count presses
  toward `entry_trouble`) and passes them straight to `join({ url, token })`. The token
  lives in memory only: never in the URL, a query key, storage, the DOM, analytics,
  Sentry or a log. Each attempt's outcome goes back with `POST .../call-report`
  (joined, join_error or load_failed with our reason code, left), fire and forget.
- The whole flow sits behind `NEXT_PUBLIC_DAILY_EMBED_LIVE` (off by default): with it
  off, `/enter` sends a Daily session to Daily as before and `/call` is not found.
- `@daily-co/daily-js` enters through one seam, `lib/vendor/daily`, loaded by
  dynamic import on `/call` only, so no other page pays for it.
- Events: `error` (ejected, nbf-_, exp-_, no-room, meeting-full, end-of-life,
  not-allowed, connection-error), `load-attempt-failed`, `camera-error` (permissions,
  in use, not found, undefined-mediadevices, constraints, unknown), `joined-meeting`,
  `left-meeting`. `lib/vendor/daily/reasons.ts` maps each to one of our reason codes.
  Each failure shows a plain reason with Try again; the Meet fallback when
  `entry_trouble` is set follows in a later PR. Each is reported with `{ session_id, type }` only.
- `left-meeting` shows a "You left the call" state on `/call` itself, with Rejoin
  call (a fresh token and frame) and I’m done, in the same tab.
- Backend: room and token stay as they are, except that tokens for this flow carry no
  `redirect_on_meeting_exit`. Backend drops it globally only after this ships and old
  clients have aged out.

## Consequences

Good:

- Every failure has a name, on screen and in the reports.
- The person stays on our page: no loop between two sites, and no Prebuilt exit
  redirect.
- The in-call Meet fallback needs no new tab.

Bad, accepted:

- **The meeting token reaches the page.** ADR 0009's "the link never sits in the page"
  no longer holds for Daily. An XSS on `/call` could read a token for that one room,
  limited by `room_name` and a short `exp`. Mitigations: memory only, a page that
  renders no member-written HTML, and scrubbed reports.
- **A new vendor dependency** that is hard to remove. It is weight on `/call`, though
  isolated behind the seam and a dynamic import. Measured on a production build
  (21 Dec 2026): our own JS on `/call` is 310 kB, within the 350 kB budget; Daily
  Prebuilt's iframe adds about 400 kB of its own scripts from `c.daily.co`, so
  review-page reports `/call` over the JS and total budgets. That cost is Daily's,
  not ours. The budget stays as it is. Since 31 Dec 2026 `/call` is in CI's review
  list, with the flag on in that build: `review-page.mjs` answers Daily's domains
  with an empty page, so no room opens and the budget covers our own JS, daily-js
  (about 70 kB, loaded as the call starts) included, and not Prebuilt's.
- **Browser support is unconfirmed** (Daily's supported-browsers page 404'd). Android
  10 Chrome, the installed iPhone app (camera in a standalone web app) and in-app
  WebViews must be tested on real devices before go-live.
- **Not confirmed in the docs:** the iframe's camera and microphone `allow` attributes
  (presumed set by daily-js), `camera-error` event types, and whether
  `redirect_on_meeting_exit` is ignored in an iframe. All three are checked in the
  build. There was no CSP when this was written; ADR 0017 adds one, with Daily's
  `frame-src` hosts and fallback domains.
- A phone that leaves the tab pauses camera and mic, as on Prebuilt today (the
  existing "keep the call on screen" hint stays).
- Two Daily paths exist until backend drops the exit redirect.
