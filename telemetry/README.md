# Private game statistics

GitHub Pages sends consenting browser snapshots to a dedicated Cloudflare Worker. It serves a Russian dashboard under `/stats/`. The static page on GitHub forwards to this separate origin before asking for a read-only key. Only the Worker reads D1. It returns aggregate reports. The key is a Worker secret and is never embedded in the game, static files or URLs. The dashboard keeps it in session storage until sign-out or the end of the tab session.

## Measurement

- A visitor is a distinct consenting browser. The random identifier rotates after 60 days or a withdrawal. Visits, campaigns and every ALOG restore are counted separately. Training and Arcade chapter intros do not start sessions. A checkpoint retry in Arcade stays in the same game.
- A browser can use both modes and arrive from different sources. It counts once per grouping. Link Facebook posts with `?utm_source=facebook`. The client also recognizes common Facebook referrers and the presence of a Facebook click ID. The value of the ID never leaves the page through telemetry.
- Cumulative snapshots carry increasing revisions. They are sent on entry, at most every five seconds for screen changes, every 45 seconds of active play and on pause, victory or exit. Timing excludes hidden tabs and pauses. Counts belong to the UTC day of the first snapshot for that session. A non-winning last room is treated as an exit after the game ends or 30 minutes of inactivity. Resuming the session can change the result.
- Day-one retention uses the earliest play seen in the 60-day window, limited to participants for whom the next UTC day has fully elapsed. Reports show the last 1, 7 or 30 UTC dates inclusive.
- A game report is a best-effort, untrusted measurement. Blocked requests, privacy settings, shared devices and closed tabs affect counts. The public collector validates small payloads and requires the Pages origin. Browser origin checks are not proof of a genuine player.

## Maintenance

Use a recent Node.js with built-in SQLite and Wrangler. Copy `telemetry/wrangler.example.jsonc` to the ignored `telemetry/wrangler.jsonc` and set the ID of the dedicated database. Supply the intended Cloudflare account through Wrangler. Run the following from the project root.

```sh
node tests/hooks.mjs
node tests/collector.mjs
node tests/analytics.mjs
node telemetry/pack.mjs
wrangler d1 execute DB -c telemetry/wrangler.jsonc --remote --file telemetry/schema.sql
wrangler deploy -c telemetry/wrangler.jsonc
```

For initial setup or key rotation, set the dedicated read key with `wrangler secret put REPORT_KEY -c telemetry/wrangler.jsonc`. Without the secret, report access is denied. Only the static dashboard directory is uploaded as Worker assets. Update the Worker URL in `telemetry.js` and `stats/data.js` together if moving the deployment. Change the allowed origin in the Worker and client together for a new publisher.
