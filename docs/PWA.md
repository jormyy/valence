# Using Valence as a PWA

Valence can be installed like a native app. Install prompts only appear over **HTTPS** (or `localhost`) — a plain-HTTP deployment won't offer them.

## Installing

**Desktop (Chrome / Edge / Brave)**
1. Open the site.
2. Click the install icon at the right end of the address bar (a monitor with a down-arrow), or menu → "Install Valence…".
3. The app opens in its own window with its own dock/taskbar icon.

**Android (Chrome)**
1. Open the site.
2. Tap ⋮ → "Add to Home screen" → "Install".

**iPhone / iPad (Safari)**
1. Open the site.
2. Tap the Share button → "Add to Home Screen".
   (iOS doesn't show an automatic prompt; this manual step is the only way.)

## What you get

- Standalone window — no browser chrome, dark theme-colored title bar.
- **Offline behavior**: the last-loaded games and scores still display with no
  connection; pages never visited show a "You're offline" screen with a Retry
  button. Streams themselves require a connection.
- Game data is always fetched fresh from the network when online — the cache
  is only a fallback.
- Streams, player documents, and media segments always require a network connection.

## Cache behavior

| Request | Strategy | Offline result |
|---|---|---|
| Page navigation | Network first | The last page or `offline.html` loads. |
| `/api/games` | Network first | A matching cached response loads. |
| Hashed build assets | Cache first | A previously loaded asset loads. |
| Icons and fonts | Cache first | A previously loaded file loads. |
| Streams and media | Network only | Playback stops without a connection. |

The game cache keeps at most six responses.

The service worker ignores cross-origin requests.

Reconnection restores network-first schedule refreshes and live playback.

## Updating

The service worker (`public/sw.js`) calls `skipWaiting` after installation.

It calls `clients.claim` after activation.

Hashed build assets receive new URLs on each build.

Users receive new application code on the next page load.

Change `VERSION` when the cache strategy changes.

Activation deletes caches from older versions.

Only production builds register the worker.

This PWA requires no Vercel configuration change.

## Developing

- The service worker registers **only in production builds**
  (`npm run build && npm run start`). `npm run dev` never registers it, so
  development is never affected by stale caches.
- If a stale worker ever bothers you locally: DevTools → Application →
  Service Workers → Unregister, and Clear storage.

## Files

| File | Role |
|---|---|
| `app/manifest.ts` | Web app manifest (name, icons, colors, display mode) |
| `public/sw.js` | Service worker — caching strategies and offline fallback |
| `public/offline.html` | Offline fallback page |
| `components/ServiceWorkerRegistration.tsx` | Registers the worker in production |
| `public/icon-*.png`, `apple-touch-icon.png` | Installable app icons |
