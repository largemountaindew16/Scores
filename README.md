# Scores

A live scores PWA for the Premier League, FA Cup, Carabao Cup, Champions League, NBA and NFL.
React + TypeScript + Tailwind CSS on the front end, a small dependency-free Node server in front of the data provider.

## Quick start

Requires Node 18.17 or newer.

```bash
npm install
npm run build
npm start            # http://localhost:3000
```

No API keys, accounts or paid subscriptions are needed.

## Install on Android

1. Deploy it somewhere with HTTPS (see below). Chrome only offers installation over HTTPS (or on localhost).
2. Open the site in Chrome on your phone.
3. Tap ⋮ → **Add to Home screen** → **Install** (or use **Settings → Install Scores** inside the app when Chrome offers it).

It then opens full screen from its own icon, with no browser UI.

## Deploy

Any host that runs a long-lived Node process works. The server keeps its cache in memory, so serverless platforms (Vercel/Netlify functions) are not a good fit as-is.

**Render** (free tier works): New → Web Service → connect the repo.
Build command `npm install && npm run build`, start command `npm start`. Render provides HTTPS automatically.

**Railway / Fly.io / a VPS**: same build and start commands, or use the included `Dockerfile`:

```bash
docker build -t scores . && docker run -p 3000:3000 scores
```

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port to listen on (most hosts set this for you) |
| `HOST` | `0.0.0.0` | Interface to bind |
| `UPSTREAM_TIMEOUT_MS` | `8000` | How long to wait for ESPN before falling back to cached data |
| `ESPN_FIXTURES_DIR` | unset | **Testing only.** Serves saved JSON instead of live data; the app shows a "Test data" badge. Never set this in production. |

## Data provider

**Chosen: ESPN's public site API** (`site.api.espn.com`).

| | ESPN public API | API-Football (api-sports.io) | SportsDataIO |
|---|---|---|---|
| Covers all 6 competitions | Yes | Football only | Yes, but sold per sport |
| Key / cost | None | Key; free tier is ~100 requests/day | Paid plans aimed at businesses |
| Live polling every 15–30s | Yes | Needs a paid tier | Yes, on paid plans |
| Line-ups, events, box scores, standings, logos | Yes | Yes (football) | Yes |
| Official / documented | **No** | Yes | Yes |

Why ESPN: it is the only option that covers every competition in one place, updates live, and costs nothing. A personal app polling every 20 seconds would exhaust API-Football's free tier within an hour.

The trade-offs you are accepting:
- It is undocumented and unofficial. ESPN can change or withdraw it without notice, and there is no uptime guarantee.
- ESPN's terms of use restrict commercial use. This is fine for a personal app; for a public or commercial product, switch to a licensed provider.
- Expected goals (xG) is generally not supplied for these competitions, so the app does not show it (it appears automatically if ESPN ever includes it).

Check providers' current pricing before switching; plans change. Each sport's parsing lives in its own adapter (`server/adapters/football.ts`, `basketball.ts`, `nfl.ts`), so replacing the provider means rewriting those adapters and `server/routes.ts` without touching the UI.

### Endpoints used

| Data | ESPN URL |
|---|---|
| Fixtures, results, live scores | `/apis/site/v2/sports/{sport}/{league}/scoreboard?dates=YYYYMMDD` |
| Match details (events, stats, line-ups, box scores) | `/apis/site/v2/sports/{sport}/{league}/summary?event={id}` |
| Standings | `/apis/v2/sports/{sport}/{league}/standings` (NFL adds `?level=3` for divisions) |
| Teams (for Favourites) | `/apis/site/v2/sports/{sport}/{league}/teams` |

League paths: `soccer/eng.1`, `soccer/eng.fa`, `soccer/eng.league_cup`, `soccer/uefa.champions`, `basketball/nba`, `football/nfl`.

## How live data and caching work

- **Server cache** (`server/cache.ts`): one upstream request per key per time window, shared by every user, with concurrent requests de-duplicated. Scoreboards: 15 s while a game is live, 30 s near kick-off, 5 min otherwise, 3 h for finished days. Match details: 15 s live, 30 min after full time. Standings: 10 min. Teams: 24 h.
- **Stale fallback**: if ESPN fails, the server returns the last good copy (up to 24 h old) marked as stale, and the app says so with the time of that data.
- **Client polling** (`src/lib/poll.ts`): every 20 s while anything on screen is live, every minute near kick-off, every 5 min otherwise. Polling stops while the app is in the background and catches up when you return.
- **UK dates**: ESPN's dates are US-based, so each UK day is built from two ESPN days and filtered by UK date. A 7:30pm Eastern NBA tip-off appears on the next UK day at 00:30.
- **Offline**: the service worker serves the app shell and the last scores it saw, clearly marked as offline with their real timestamp. The live badge is hidden while offline.

## Project layout

```
shared/           Types and competition config used by both server and client
server/           Node HTTP server, cache, ESPN client, one adapter per sport
src/              React app
  components/     Match row, logos, tables, controls, states
  screens/        Scores, Standings, Favourites, Settings, detail/ (per-sport tabs)
  lib/            Polling, preferences store, formatting
public/           index.html, manifest, service worker, icons
scripts/          build.mjs (esbuild + Tailwind), icons.mjs
test/             Fixture generator and Playwright screen test
```

## Testing

`npm run typecheck` type-checks everything.

To exercise the UI without a network (every state: live, half time, full time, postponed, overtime, empty days, provider errors):

```bash
npm run test:fixtures      # generates test/fixtures, builds, serves on :3000 with the "Test data" badge
```

The fixtures are hand-written in ESPN's response shape. They test the interface, not the real feed.

**Before relying on it, check it against live data once**: open a day with Premier League, NBA and NFL games, then open one match of each sport and look at every tab. If ESPN has renamed a field, that section will be missing or empty rather than wrong; the fix belongs in the matching adapter.

Optional visual test (needs `npm i -D playwright-core` and a Chrome/Chromium path):

```bash
CHROME=/path/to/chrome node test/screens.mjs      # screenshots to /tmp/shots
```
