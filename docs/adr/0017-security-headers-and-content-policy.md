# 0017. Browser security headers, with the content policy report-only first

- Status: proposed
- Date: 2026-12-31
- Deciders: owner (to agree); frontend
- Relates to: 0001 (calendar popup), 0003 and 0012 (same-origin paths to vendors), 0011 (service worker), 0016 (Daily in our page)

## Context and problem statement

The app sent one security header, `Referrer-Policy`. Any site could put our pages in a
frame, and nothing limited what an injected script could load or where it could send
data. That matters most on `/sessions/{id}/call`, which holds a meeting token in memory
(ADR 0016 accepts that risk). A content security policy (CSP) limits both, but one wrong
line in it can stop a call or a video, and we can't see every vendor's behaviour from
our own code.

## Decision drivers

- A real call must never break because of a header.
- Real violations have to be visible before anything is blocked.
- Reports hold whole addresses (session ids, invite codes, a sign-in `?code=`, Daily's
  `?t=`). None of that may be stored.
- No new unlimited way for a stranger to spend our Sentry or PostHog quota.
- Pages already render per request, because the root layout reads request headers. A
  nonce costs no caching we had.

## Considered options

For the policy:

1. **A nonce per page load with `'strict-dynamic'`**, built in `src/proxy.ts`.
2. **A fixed list of script hosts with `'unsafe-inline'`** in `next.config.ts`. Simple,
   but it stops almost no injected script.
3. **Hashes (Next's experimental SRI)**. Its gain is static pages, and we have none.

For the reports:

1. **Our own route that writes a cleaned line to the server log.**
2. **Sentry's security endpoint, straight from the browser.** The browser sends the whole
   address, query included, before any code of ours runs.
3. **Our own route, which also passes each different report on to Sentry, with a small
   limit.** Anyone can post to it, but ADR 0012 already accepts `/api/monitoring` as an
   open path to Sentry, and that one has no limit of ours.
4. **A listener in the page, through `reportError`.** No open route, but it misses
   whatever happens before our code runs, and everything when our code is what got blocked.

## Decision

For the policy, option 1. For the reports, option 3: the log line of option 1 as well, because
a day of logs (Vercel Pro) can't show the week that PR 7 needs.

**Enforced on every route**, from `next.config.ts` (`SECURITY_HEADERS` in
`src/lib/securityHeaders.ts`), so paths the proxy skips have them too:

- `X-Frame-Options: DENY`: no site may frame the app. Nothing of ours does: the call page
  frames Daily, Help turns Mux embeds into our own player, and Preview as user is the page
  itself. Not an enforced `frame-ancestors 'none'` policy beside it: staging had one on
  1 January 2027, and none of Next's own scripts got the nonce. It worked in a local
  production build, and broke there too once the request carried that policy beside ours.
- `X-Content-Type-Options: nosniff`.
- `Permissions-Policy`: what the call uses is lent to ourselves and Daily only, and what we
  never use is off. The list matches the `allow` that daily-js 0.96.0 sets on its iframe.

**Report-only on every page the proxy runs on** (`contentPolicyHeaders`): the full policy
with a new nonce per request. Next reads the nonce from the policy on the request (sent
under the enforced name, which it reads first) and puts it on its own scripts; the root
layout reads `x-nonce` for our one inline script. The proxied API and `/ingest` never get
either.

- Hosts come from the config that already names them (`SUPABASE_URL`) or from the vendor's
  own folder (`lib/vendor/daily/hosts`, `lib/vendor/mux/hosts`). PostHog and Sentry go
  through our own paths, so neither is named.
- `Permissions-Policy` also names our exact Daily domain (`DAILY_ROOM_ORIGIN`), because
  Chrome before 108 has no wildcards there. It skips what it can't read and keeps the rest of
  the list, so the exact address still works.
- Daily and Mux are wildcards on their own domains, as their guides ask. The backend picks
  Daily's room address, daily-js falls back to two other domains, and Mux picks a CDN host
  for each clip.
- `next dev` adds `'unsafe-eval'`, which React needs there. Production never has it.

**Reports** go to `POST /api/csp-report`. It takes the two report content types only, reads
64 kB at most, and writes at most 60 lines a minute per server. Each line is built from
named fields: our page as its route template, another site as its origin. The code sample,
referrer and policy are never kept.

Each different report (directive, what was blocked, page template, disposition) also goes to
Sentry through the error seam (`reportCspReports` in `lib/vendor/errors`), when Sentry is on:
level info, and a fingerprint of those four fields, so repeats are one issue. One server sends
the same report once an hour and ten different ones at most. It is sent after the response, and
a failed send is dropped.

**Where to read them:** in Sentry, search issues for `csp_directive:*` (the other tags are
`csp_blocked`, `csp_page` and `csp_disposition`; filter by environment). For the script and
line, or the last day in full, search the Vercel logs for `csp_report`.

No `Cross-Origin-Opener-Policy`: the calendar connection polls and closes a popup that
visits Google (ADR 0001), and an opener policy would cut that link.

## Consequences

Good:

- No other site can frame our pages, from the first deploy.
- Only ourselves and Daily can ask for the camera or microphone.
- What the policy would break shows up as a Sentry issue and a log line, not as a broken call.

Bad, accepted:

- **Nothing in the content policy protects anyone yet.** It only reports until PR 7.
- **Inline styles stay allowed** (`style-src 'unsafe-inline'`). Pages carry hundreds of
  `style=""` attributes, which can't have a nonce, and the Mux player writes its own
  `<style>`. Injected CSS could still change how a page looks.
- **`'strict-dynamic'` trusts what our scripts load.** The Mux player fetches Google's Cast
  script in Chrome, and the policy allows it without naming the host.
- **Wildcards on Daily and Mux** allow any customer's address on those domains.
- **`Permissions-Policy` works in Chromium only**, and its wildcards need Chrome 108 or
  later. Older ones depend on `DAILY_ROOM_ORIGIN` being right. It follows the Daily account
  behind the backend's `DAILY_API_KEY`: if that changes and the constant doesn't, Chrome 88 to
  107 refuses the camera in the call and nothing else notices. Staging is a separate Daily
  account (backend go-live runbook), so those old versions can't be tested there unless its
  domain is added. If Daily falls back to its other two domains, they have only the wildcard.
- **Sentry's count is not how often it happened.** It is at most one an hour per server. What
  matters is that the issue exists, where, and when it was last seen.
- **Nothing reaches Sentry where it is off.** Check it is on in production before counting the
  week.
- **Anyone can post a false report**, and ten false ones fill a server's hour, leaving real ones
  to the log. Both say what was claimed, not what happened.
- **A page whose address has a dot in it** (always a 404) gets the enforced headers but no
  content policy, because the proxy skips those paths.
- **An article image on another host will be flagged.** Help accepts any https image and has
  none today in the articles we sampled.

Cost: one function call for each report (Vercel Pro: $0.60 a million, plus a few
milliseconds of CPU), and Chrome groups several into one. A page that follows the policy
sends none. Sentry: normally a handful of events. A server flooded with false reports all month
would send about 7,000, a seventh of the Team plan's 50,000; more servers, more of that. Info
events start as low priority. There is no sampling, because a rare failure on the call page
is the one we most need. If one source turns noisy, send the report directives on a share
of page loads in `contentPolicyHeaders`.

## What PR 7 (enforcing it) needs

1. The staging checks in PR 6's list done, a real Daily call first.
2. At least a week of production reports read in Sentry, with each one fixed, allowed with a reason,
   or explained (a browser extension).
3. `frame-ancestors 'none'` added to the proxy's policy. Never as a second policy from
   `next.config.ts` (see the decision above); paths the proxy skips keep `X-Frame-Options`.
4. A check on the deployed site, not only a local build, that every script has the nonce.
5. A way back that needs no code change, such as an environment value that returns to
   report-only.
6. Reporting kept on, so a new vendor host is seen at once.

## Sources

- Next.js 16.3.6, `node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`
- Daily: https://docs.daily.co/guides/privacy-and-security/content-security-policy
- Mux: https://www.mux.com/docs/core/content-security-policy
- PostHog: https://posthog.com/docs/advanced/content-security-policy
- Sentry: https://docs.sentry.io/platforms/javascript/guides/nextjs/security-policy-reporting/
- Supabase has no CSP page we could find; its hosts come from our own use of it.
- Permissions Policy, ignored list items: https://www.w3.org/TR/permissions-policy-1/ (5.2, 9.2),
  and Chromium's `feature_policy_parser.cc` (88) and `permissions_policy_parser.cc` (100, 108)
- Wildcards from Chrome 108: https://developer.chrome.com/blog/chrome-108-beta
- Sentry: https://docs.sentry.io/pricing/ and https://docs.sentry.io/product/issues/issue-priority/
- MDN on `report-uri`, `Permissions-Policy` and `frame-ancestors`.
