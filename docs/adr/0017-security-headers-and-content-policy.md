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
- No new way for a stranger to spend our Sentry or PostHog quota.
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
3. **Our own route, passing on to Sentry.** Anyone can post to it, so it would be an open
   way to spend the quota. ADR 0012 already lists that risk for `/api/monitoring`.
4. **A listener in the page, through `reportError`.** No open route, but it misses
   whatever happens before our code runs, and everything when our code is what got blocked.

## Decision

Option 1 for both.

**Enforced on every route**, from `next.config.ts` (`SECURITY_HEADERS` in
`src/lib/securityHeaders.ts`), so paths the proxy skips have them too:

- `Content-Security-Policy: frame-ancestors 'none'`. Browsers ignore `frame-ancestors` in
  a report-only policy, so it is a small policy of its own. `X-Frame-Options: DENY` says
  the same to older browsers. Nothing of ours frames the app: the call page frames Daily,
  Help turns Mux embeds into our own player, and Preview as user is the page itself.
- `X-Content-Type-Options: nosniff`.
- `Permissions-Policy`: what the call uses is lent to ourselves and Daily only, and what we
  never use is off. The list matches the `allow` that daily-js 0.96.0 sets on its iframe.

**Report-only on every page the proxy runs on** (`contentPolicyHeaders`): the full policy
with a new nonce per request. Next reads the nonce from the policy on the request and puts
it on its own scripts; the root layout reads `x-nonce` for our one inline script. The
proxied API and `/ingest` never get either.

- Hosts come from the config that already names them (`SUPABASE_URL`) or from the vendor's
  own folder (`lib/vendor/daily/hosts`, `lib/vendor/mux/hosts`). PostHog and Sentry go
  through our own paths, so neither is named.
- Daily and Mux are wildcards on their own domains, as their guides ask. The backend picks
  Daily's room address, daily-js falls back to two other domains, and Mux picks a CDN host
  for each clip.
- `next dev` adds `'unsafe-eval'`, which React needs there. Production never has it.

**Reports** go to `POST /api/csp-report`. It takes the two report content types only, reads
64 kB at most, and writes at most 60 lines a minute per server. Each line is built from
named fields: our page as its route template, another site as its origin. The code sample,
referrer and policy are never kept. Search the Vercel logs for `csp_report`.

No `Cross-Origin-Opener-Policy`: the calendar connection polls and closes a popup that
visits Google (ADR 0001), and an opener policy would cut that link.

## Consequences

Good:

- No other site can frame our pages, from the first deploy.
- Only ourselves and Daily can ask for the camera or microphone.
- What the policy would break shows up as a log line, not as a broken call.

Bad, accepted:

- **Nothing in the content policy protects anyone yet.** It only reports until PR 7.
- **Inline styles stay allowed** (`style-src 'unsafe-inline'`). Pages carry hundreds of
  `style=""` attributes, which can't have a nonce, and the Mux player writes its own
  `<style>`. Injected CSS could still change how a page looks.
- **`'strict-dynamic'` trusts what our scripts load.** The Mux player fetches Google's Cast
  script in Chrome, and the policy allows it without naming the host.
- **Wildcards on Daily and Mux** allow any customer's address on those domains.
- **`Permissions-Policy` works in Chromium only**, and its wildcards need Chrome 108 or
  later. An older one may refuse the camera inside Daily's frame.
- **The log is short-lived**: a day on Vercel Pro, 30 days with Observability Plus. Someone
  has to read it while the policy is being watched.
- **Anyone can post a false report.** The line says what was claimed, not what happened.
- **A page whose address has a dot in it** (always a 404) gets the enforced headers but no
  content policy, because the proxy skips those paths.
- **An article image on another host will be flagged.** Help accepts any https image and has
  none today in the articles we sampled.

Cost: one function call for each report (Vercel Pro: $0.60 a million, plus a few
milliseconds of CPU), and Chrome groups several into one. A page that follows the policy
sends none. Sentry: nothing. There is no sampling, because a rare failure on the call page
is the one we most need. If one source turns noisy, send the report directives on a share
of page loads in `contentPolicyHeaders`.

## What PR 7 (enforcing it) needs

1. The staging checks in PR 6's list done, a real Daily call first.
2. At least a week of production reports read, with each one fixed, allowed with a reason,
   or explained (a browser extension).
3. `frame-ancestors 'none'` moved into the proxy's policy on pages. Both files would
   otherwise set `Content-Security-Policy` on one response: check that neither replaces the
   other, and that paths the proxy skips keep theirs.
4. The policy sent on the request under the enforced name too. Next reads that one first,
   and the proxy now deletes it.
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
- MDN on `report-uri`, `Permissions-Policy` and `frame-ancestors`.
