# Strava API: Multi-User, Webhook-Driven App Constraints

Research for [issue #2](https://github.com/LiamCurran95/strava-runs/issues/2) (child of [issue #1](https://github.com/LiamCurran95/strava-runs/issues/1)), to unblock [issue #3](https://github.com/LiamCurran95/strava-runs/issues/3).

## Architecture context

The target app is a Next.js (Vercel) + Postgres web app where any visitor logs in with their own Strava account via OAuth, sees only their own runs on a map, and receives near-real-time updates via a single Strava webhook subscription (no polling). This means the app must: manage one OAuth grant + refresh-token pair per athlete, operate under one shared per-application rate limit, run exactly one webhook subscription for the whole app that fans events out to the correct athlete by ID, and respect Strava's rule that one athlete's data must never be shown to another athlete.

---

## 1. Rate limits

Strava enforces rate limits **per application**, not per athlete — all athletes authorized to a given `client_id` share the same pool of overall and read-specific quotas. Limits reset "at natural 15-minute intervals corresponding to 0, 15, 30 and 45 minutes after the hour," and daily limits reset at midnight UTC (Source: https://developers.strava.com/docs/rate-limits/).

Current documented tiers:

- **Single Player Mode** (default for all new apps, athlete capacity 1): 200 requests/15min & 2,000 requests/day overall; 100 requests/15min & 1,000 requests/day read-specific (Source: https://developers.strava.com/docs/rate-limits/).
- **Standard Tier, athlete capacity 10** (self-service upgrade from the API settings dashboard): 400 requests/15min & 4,000 requests/day overall; 200 requests/15min & 2,000 requests/day read-specific (Source: https://developers.strava.com/docs/rate-limits/; corroborated by https://developers.strava.com/docs/getting-started/).
- Requests violating any limit return **HTTP 429 Too Many Requests** with a JSON error body (Source: https://developers.strava.com/docs/rate-limits/; also referenced generically at https://developers.strava.com/docs/).

Rate limit status is reported on every response via headers `X-RateLimit-Limit` / `X-RateLimit-Usage` (overall) and `X-ReadRateLimit-Limit` / `X-ReadRateLimit-Usage` (read-only), each containing two comma-separated values for the 15-minute and daily windows (Source: https://developers.strava.com/docs/rate-limits/). Current usage/limits are also shown on the API application settings page (Source: https://developers.strava.com/docs/getting-started/).

**Requesting higher limits**: Strava documents a 4-step process — (1) demonstrate you are approaching capacity via the settings dashboard (the docs note apps with fewer than ~100 users are usually flagged as inefficient rather than genuinely capacity-constrained), (2) review the API Agreement (https://www.strava.com/legal/api), (3) comply with the Brand Guidelines (https://developers.strava.com/guidelines/), and (4) submit a "Developer Program form" including screenshots of where Strava data appears in the app and the connect/authorize button. The docs explicitly state "increased access is not a guarantee" (Source: https://developers.strava.com/docs/rate-limits/). Beyond the self-service 10-athlete Standard Tier, review can raise the cap; community sources (not developers.strava.com, so treat as corroboration only) describe a 999-athlete Standard Tier ceiling after 7-10 business day review, and a separate "Extended Access" tier for 10,000+ athletes (Source for corroboration only, not primary: https://communityhub.strava.com/developers-api-7/request-to-increase-athlete-capacity-for-api-application-12912 and https://communityhub.strava.com/developers-knowledge-base-14/strava-api-faq-12906 — **could not find the exact 999 / 10,000 numbers stated verbatim on a developers.strava.com page**, only the general "submit for review" language; see Open Questions).

For a webhook-driven map app this means the rate-limit cost that matters is API calls made in response to webhook events (fetching activity detail) plus any initial backfill/sync calls, all drawn from one shared 15-min/daily pool regardless of how many athletes have connected.

---

## 2. Multi-user / app review requirements

Yes — every newly created Strava API application starts in **"Single Player Mode,"** capacity 1, meaning "only your own Strava account can authenticate with the app," intended for building/testing against your own data (Source: https://developers.strava.com/docs/getting-started/).

To allow other athletes to connect, a developer can **self-upgrade** directly from the API Settings Dashboard (https://www.strava.com/settings/api) to a Standard Tier with **athlete capacity 10** — no Strava-side review needed for this step (Source: https://developers.strava.com/docs/getting-started/; rate figures corroborated at https://developers.strava.com/docs/rate-limits/).

**Once the app reaches 10 connected athletes** and needs to grow further, Strava requires the developer to **"submit your app for review"** via the same 4-step process described in Section 1 above (demonstrate demand, review API Agreement, comply with Brand Guidelines, submit the Developer Program form with screenshots of where Strava data appears and the connect button) (Source: https://developers.strava.com/docs/getting-started/ and https://developers.strava.com/docs/rate-limits/). The docs state approval is discretionary ("increased access is not a guarantee").

No explicit privacy-policy-URL or app-icon field is documented as a mandatory input in the API application settings; the documented settings fields are Category, Club association, Client ID, Client Secret, Access Token, Refresh Token, Rate Limits, and Authorization Callback Domain (Source: https://developers.strava.com/docs/getting-started/). The API Agreement and Brand Guidelines are linked from that same settings/getting-started flow (Source: https://developers.strava.com/docs/getting-started/, https://www.strava.com/legal/api, https://developers.strava.com/guidelines/).

**Practical implication**: for this project, if more than 10 unique Strava accounts ever try to log in, the app owner must go through Strava's review/request process before the 11th athlete can authorize — this is a concrete gating fact for issue #3 (auth/session design should surface a friendly "capacity reached" state and/or plan the review submission early, well before expecting >10 real users).

---

## 3. Webhook subscription mechanics for multi-tenant apps

Confirmed: **exactly one subscription per application**, not per athlete/user: "Each application may only have one subscription, but that single subscription will allow the application to receive webhook events for all supported changes to data owned by athletes that have authorized that application" (Source: https://developers.strava.com/docs/webhooks/).

**Subscription management** — all at `https://www.strava.com/api/v3/push_subscriptions`:
- **Create**: `POST https://www.strava.com/api/v3/push_subscriptions` (params include `client_id`, `client_secret`, `callback_url`, `verify_token`).
- **View**: `GET https://www.strava.com/api/v3/push_subscriptions`
- **Delete**: `DELETE` to the subscription-specific path (subscription ID in path).
(Source: https://developers.strava.com/docs/webhooks/)

**Callback validation handshake**: when you create a subscription, Strava's servers send a `GET` request to your `callback_url` with three query params:
- `hub.mode` — always `"subscribe"`
- `hub.challenge` — a random string your endpoint must echo back to prove it's alive
- `hub.verify_token` — must equal the `verify_token` value you supplied when creating the subscription

Your endpoint must respond **within 2 seconds** with HTTP 200 and a JSON body of the form `{"hub.challenge":"<the echoed value>"}` (Source: https://developers.strava.com/docs/webhooks/).

**Event payload fields** (all events, whether about an activity or an athlete):
- `object_type` — string, `"activity"` or `"athlete"`
- `object_id` — long integer (activity ID, or athlete ID when object_type is athlete)
- `aspect_type` — string, `"create"`, `"update"`, or `"delete"`
- `updates` — hash of changed fields (e.g. `{"title": "Messy"}` for a renamed activity)
- `owner_id` — long integer, the athlete ID whose data changed — **this is the field your app uses to route the event to the right stored user/session**
- `subscription_id` — integer, the app's single subscription's ID
- `event_time` — long integer (Unix timestamp)
(Source: https://developers.strava.com/docs/webhooks/)

Example JSON payload from the docs:
```json
{
    "aspect_type": "update",
    "event_time": 1516126040,
    "object_id": 1360128428,
    "object_type": "activity",
    "owner_id": 134815,
    "subscription_id": 120475,
    "updates": {
        "title": "Messy"
    }
}
```
(Source: https://developers.strava.com/docs/webhooks/)

**Documented event triggers** include: activity created (new run appears — this is the event the map app should react to by fetching `GET /activities/{id}` and inserting it), activity updated (e.g. title/type/privacy changed), activity deleted, athlete profile update, and **athlete deauthorization** — sent as `object_type: "athlete"`, `aspect_type: "update"`, with `updates` always containing `{"authorized": "false"}` when an athlete revokes the app's access (Source: https://developers.strava.com/docs/webhooks/).

**Design implication**: the webhook handler must look up which local user record corresponds to `owner_id` (i.e. store Strava athlete ID as the join key at OAuth time), then use `object_type`/`aspect_type` to decide whether to fetch-and-insert (create), fetch-and-update or drop (update — check the `updates` hash for a `private`/`authorized` flag before re-fetching), or delete locally (delete or athlete deauthorization).

---

## 4. OAuth token refresh

**Access token lifetime**: access tokens expire **six hours (21,600 seconds)** after creation (Source: https://developers.strava.com/docs/authentication/).

**OAuth flow**:
- Authorize (web): `GET https://www.strava.com/oauth/authorize` with `client_id`, `redirect_uri`, `response_type=code`, `scope` (Source: https://developers.strava.com/docs/authentication/).
- Token exchange (initial code-for-token): `POST https://www.strava.com/api/v3/oauth/token` with `client_id`, `client_secret`, `code`, `grant_type=authorization_code` (Source: https://developers.strava.com/docs/authentication/).
- Token refresh: same endpoint, `POST https://www.strava.com/api/v3/oauth/token`, with `grant_type=refresh_token` (Source: https://developers.strava.com/docs/authentication/).

**Refresh token rotation**: a (possibly new) refresh token is returned with every successful token request; the docs instruct applications to "always use the most recent refresh token" — i.e. treat refresh tokens as rotating and always persist the latest one returned, discarding the old one (Source: https://developers.strava.com/docs/authentication/). No fixed expiration is documented for refresh tokens themselves; they become invalid once superseded by a newer one or upon deauthorization/revocation.

**Deauthorization / revocation**:
- Revocation endpoint: `POST https://www.strava.com/oauth/revoke` (the older `POST https://www.strava.com/oauth/deauthorize` is marked deprecated, with the revoke endpoint recommended, effective June 1, 2026) (Source: https://developers.strava.com/docs/authentication/).
- Revoke request uses HTTP Basic Auth of `client_id:client_secret` and a `token` parameter (access or refresh token); returns HTTP 200 with empty body; invalidates all access and refresh tokens for that grant and removes the app from the athlete's "My Apps" settings page (Source: https://developers.strava.com/docs/authentication/).
- When an athlete instead revokes access **from their own Strava settings** (rather than your app calling revoke), your app is notified via the webhook event described in Section 3: `object_type: "athlete"`, `aspect_type: "update"`, `updates: {"authorized": "false"}` (Source: https://developers.strava.com/docs/webhooks/). This is the mechanism the app must use to detect and clean up (delete stored tokens / mark the user disconnected) when a user revokes access outside of the app's own UI.

**Gotchas for storing many per-athlete refresh tokens**: the docs do not give explicit multi-tenant storage guidance beyond "always use the most recent refresh token" (Source: https://developers.strava.com/docs/authentication/) — for this app, that means every stored refresh token must be overwritten on each refresh (not just inserted), and a failed refresh (e.g. because the athlete revoked access) should be treated as equivalent to receiving the athlete-deauthorization webhook event.

---

## 5. Other constraints materially affecting this architecture

**OAuth scopes** (exact strings) (Source: https://developers.strava.com/docs/authentication/):
- `read` — public segments, public routes, public profile data, public posts, public events, club feeds, and leaderboards.
- `read_all` — adds private routes, private segments, and private events for the user.
- `profile:read_all` — read all profile info even if visibility is set to Followers or Only You.
- `profile:write` — update weight/FTP, star/unstar segments.
- `activity:read` — read the athlete's activities visible to Everyone and Followers, **excluding** privacy-zone data.
- `activity:read_all` — same as `activity:read` **plus** privacy-zone data and activities visible only to the athlete ("Only You").
- `activity:write` — create manual activities/uploads and edit activities.

For "see your own runs on a map, including private ones," the app needs **`activity:read_all`** at minimum (plain `activity:read` would silently exclude "Only You" activities and privacy-zone-masked routes).

**Consent screen**: requested scopes appear as checked boxes on Strava's authorize screen, but the athlete can uncheck/opt out of individual scopes; the token response's `scope` field reports the space-delimited list actually granted, which the app must check rather than assuming everything requested was approved (Source: https://developers.strava.com/docs/authentication/).

**Branding/attribution**: Strava's Brand Guidelines make the "Powered by Strava" / "Compatible with Strava" logo **optional**, not mandatory ("If you choose to display the 'Powered by Strava' logo..."). However, if the app links back to original Strava data (e.g. "view this run on Strava"), the link text **must** read exactly **"View on Strava"**, and must be styled to be identifiable as a link (bold, underline, or Strava orange `#FC5200`) (Source: https://developers.strava.com/guidelines/). Strava logos must never be used in a way implying the app is developed or sponsored by Strava (Source: https://developers.strava.com/guidelines/). Logo/button assets are provided as downloadable zips linked from the same guidelines page.

**Data-sharing / caching restriction — important architectural constraint**: the API Agreement (https://www.strava.com/legal/api, effective June 1, 2026) states: **"Strava Data provided by a specific user can only be displayed or disclosed in your Developer Application to that user. Strava Data related to other users, even if such data is publicly viewable on the Strava Platform, may not be displayed or disclosed."** (Source: https://www.strava.com/legal/api; independently corroborated via WebSearch snippet of the same page). This directly means: the planned map view **must** be scoped per-logged-in-user only — no combined/leaderboard/all-users map view showing other athletes' runs is permitted under the agreement, even if this app is the one that fetched that data.

**Termination/deletion obligation**: on termination of the agreement (e.g. app suspended or developer stops participating), the developer "must promptly cease using and permanently delete all the Strava API Materials, any links or access to the Strava Platform ... and all Strava Data" (Source: https://www.strava.com/legal/api, Section on effect of termination). This implies the Postgres store of cached activities should be designed to be fully purgeable per the agreement, and is a signal against treating cached activity data as a permanent system of record independent of Strava.

**Trademark use**: use of Strava Marks is permitted only for limited purposes described in the Brand Guidelines, subject to continued compliance with the Agreement (Source: https://www.strava.com/legal/api, Section 8 "Use of Strava Trademarks").

No explicit blanket prohibition on caching/storing activity data long-term was found in the fetched agreement text beyond the termination-deletion clause and the per-user display restriction above; no separate "no caching beyond N days" clause was located.

---

## Open questions / things to verify manually

- **Exact Standard Tier ceiling before "Extended Access"**: developers.strava.com's rate-limits and getting-started pages describe the review step qualitatively ("submit your app for review," "increased access is not a guarantee") but the fetched content did not surface an explicit numeric ceiling (e.g. "999 athletes") or an "Extended Access — 10,000 athletes" tier stated verbatim on a developers.strava.com page. Community Hub threads (not primary source) mention 999 and 10,000 numbers and a 7-10 business day review turnaround — **this should be manually re-verified by loading https://developers.strava.com/docs/rate-limits/ and https://developers.strava.com/docs/getting-started/ directly in a browser** (content may be paginated/dynamic, or the numbers may live in a table that the fetch tool summarized rather than quoted in full) and by checking the live API Settings Dashboard at https://www.strava.com/settings/api, which reportedly displays the developer's current tier and next-tier numbers directly.
- **API Agreement effective date**: fetched content referenced an agreement "updated June 1, 2026" and an OAuth revoke-endpoint change "effective June 1, 2026" — since today's date is 2026-08-01, this should already be in effect, but it's worth reloading https://www.strava.com/legal/api and https://developers.strava.com/docs/authentication/ directly to confirm no newer revision has since superseded these dates.
- **Whether the "no displaying other users' data" clause (Section on Strava Data / Section 2.3) has any carve-out for opt-in shared/group features** (e.g. clubs) — the fetched agreement text only surfaced the blanket restriction; if a future feature wants any multi-athlete comparison view, re-read the full agreement text (not just the fetched summary) for nuance.
- **Full list of "Application Settings Fields"** on strava.com/settings/api (privacy policy URL, icon, etc.) was described via the getting-started doc's summary, not by directly loading the authenticated settings page (which requires login) — worth a manual login-and-look to confirm no privacy-policy-URL field has been added since.
- **Rate limit "Read" vs "Overall" distinction for non-GET (write) calls** — confirmed headers exist (`X-RateLimit-*` vs `X-ReadRateLimit-*`) but the precise definition of which endpoints count only against "overall" vs both should be re-checked against https://developers.strava.com/docs/rate-limits/ directly if the app ever needs to do bulk writes.
