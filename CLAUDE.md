# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev                   # start dev server at localhost:3000
npm run build                 # production build
npm run start                 # serve production build
npm run validate:streams      # verify stream ordering and health contracts
npm run validate:performance  # verify progressive and player contracts
npm run validate:budgets      # verify client, HTML, and server boundaries
npx tsc --noEmit              # type check
```

### Player origin

Local development uses `player.localhost` automatically.

Production can use a separate player origin when both values already exist:

```bash
VALENCE_APP_ORIGIN=https://valence.example
VALENCE_PLAYER_ORIGIN=https://player.valence.example
```

Both values must be present and must name different origins.

Without them, production uses the application origin inside the rewritten player frame.

This branch requires no Vercel dashboard or `vercel.json` change.

See `docs/MEDIA.md` for the final media design and source support.

## Architecture

**Valence** is a live sports schedule and stream aggregator. The league registry defines its current sport and schedule coverage.

### Data flow

- **App shell** — the root route renders without schedule data. The client requests games after the shell becomes interactive.
- **Game data** — `/api/games` fetches configured ESPN schedules in parallel. NDJSON responses send each safe partial schedule before counts finish.
- **Stream links** — providers in `lib/streams/` run independently. NDJSON responses send cumulative candidates whenever one provider finishes.
- **Health** — HTTP checks rank known endpoints. Wrapper sources stay unclassified until the browser proves decoded audio and advancing video.
- **Playback** — provider documents run on the player origin. Rewritten JW and Clappr players use allowlisted media proxies and a 12-second failover watchdog.
- **PWA** — the production service worker caches the shell, recent game data, and hashed assets. Streams still require a network connection.
- **Media support** — `docs/MEDIA.md` records supported, external, and blocked source families.

- **Stats** — fetched per-game from ESPN's summary API on demand when viewing the Stats tab.

### API routes

- `GET /api/games?date=YYYYMMDD` — returns games and source counts. NDJSON clients receive progressive schedule updates.
- `POST /api/streams` — returns ranked sources. NDJSON clients receive each provider's cumulative results.
- `GET /api/stats/{gameId}` — returns stat leaders for a specific game
- `GET /api/player-frame?u={streamUrl}` — redirects to the configured or fallback player origin
- `GET|POST /api/embed?u={streamUrl}` — rewrites allowlisted provider documents
- `GET /api/media?u={mediaUrl}` — proxies allowlisted playlists and media

### Key files

- `lib/registry-data.ts` — declares leagues and ESPN schedule paths
- `lib/registry.ts` — exposes league, sport, and stream-category metadata
- `lib/espn.ts` — fetches and normalizes configured ESPN schedules
- `lib/streams/` — fetches stream links and bulk availability counts from stream providers
- `lib/types.ts` — shared types (`Game`, `Stream`, `League`, ESPN response types)
- `lib/embed-shim.ts` — rewrites provider access, blocks escapes, and reports decoded media
- `lib/embed-bootstrap.ts` — starts supported JW and Clappr resolver paths
- `lib/stream-failover.ts` — selects the next viable source
- `lib/game.ts` — `scoreView()` helper for score display logic
- `lib/scope.ts` — `applyScope()` and `statusCounts()` filtering helpers
- `lib/hooks.ts` — `useGameStreams()` client hook
- `components/App.tsx` — main client shell (state, polling, filtering, layout)
- `components/GameCard.tsx` — individual game card in the feed
- `components/GameFeed.tsx` — game grid grouped by league
- `components/WatchPanel.tsx` — right panel with iframe player, stream tabs, scorebox
- `components/Sidebar.tsx` — left rail sport/league navigation with live counts
- `components/TopBar.tsx` — header with brand, search, date nav, live count
- `components/StatsPanel.tsx` — player stat leaders panel
- `components/RelatedGames.tsx` — "also live" section inside WatchPanel
- `components/LiveTicker.tsx` — horizontal live games ticker bar
- `components/ServiceWorkerRegistration.tsx` — registers the production service worker
- `public/sw.js` — caches the offline shell, game data, and static assets
- `components/icons.tsx` — SVG icon components
