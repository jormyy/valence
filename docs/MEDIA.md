# Media architecture

This document records the verified media design and source state from August 23, 2026.

## Request flow

1. Valence loads a static application shell.
2. `/api/games` streams schedule updates as NDJSON.
3. `/api/streams` runs each provider in parallel.
4. The first provider result reaches the client without waiting for slower providers.
5. Health checks rank direct endpoints and keep browser-only wrappers unclassified.
6. `/api/player-frame` validates the selected URL before player creation.
7. `/api/embed` rewrites the approved provider document.
8. `/api/media` proxies only approved media hosts and paths.
9. The browser reports `media-ready` after time advances and decoded audio exists.
10. Valence shows `PLAYING` only after that browser proof.

The provider order is EmbedSportex, Streamed, SportSrc, then PPV.

URL deduplication keeps the first provider when two providers return the same URL.

## Player safety

Local runs place provider documents on `player.localhost`.

Production can use separate application and player origins when both variables exist.

```bash
VALENCE_APP_ORIGIN=https://valence.example
VALENCE_PLAYER_ORIGIN=https://player.valence.example
```

Both values must name different origins.

Without these values, production keeps the rewritten player frame on the application origin.

The player frame blocks provider links, forms, popup calls, and top-level navigation.

The media proxy accepts only declared hosts and path prefixes.

The design does not create an open proxy.

## Source support

Provider state changes over time. This table records the last verified state.

| Source family | State | Verified path or boundary |
|---|---|---|
| EmbedSportex `ppv` | Supported | Esportex data resolves to EmbedIndia and approved HLS segments. |
| Streamed | Supported | Streamed resolves through Embed.st and Strmd HLS. |
| SportSrc | Supported | StreamAPI resolves through the approved Embed.st pipeline. |
| PPV provider | External | The provider returned no URLs and repeated TLS SNI failures. |
| EmbedSportex `ehd` | External | Three live listings contained no current EHD entry. |
| EmbedSportex `so` | Blocked | The current player depends on a rotating script and popup endpoint. |
| EmbedSportex `st` | Blocked | The current page includes an unapproved player and advertising chain. |
| EmbedSportex `au` | Blocked | The source returns encrypted DASH and key material. |
| EmbedSportex `tv4tennis` | Blocked | The source returns encrypted DASH and key material. |

Valence omits blocked families before player creation.

Valence does not bypass DRM, authentication, geo-controls, or paywalls.

## Instant playback

Provider requests run independently.

One slow provider cannot hold the first safe candidate.

The client starts the first viable source as soon as discovery returns it.

Muted autoplay starts media without an extra reload.

The player shows `Turn on sound` when one user gesture can enable audio.

HTTP reachability can show `CHECKED`, but it cannot show `PLAYING`.

A 12-second watchdog marks a silent candidate down and starts the next source.

Manual source changes clear old playback proof.

A stopped live Clappr player reloads only its player frame.

Desktop can select a live stream automatically after schedule counts settle.

Mobile waits for manual selection to avoid unwanted playback and data use.

## Runtime caches and updates

Schedule snapshots and provider listings use process-local 60-second caches.

Provider detail responses also use bounded 60-second caches.

Concurrent callers share one upstream request.

The final caller cancels unused upstream work.

Online health results last 60 seconds.

Offline health results last 15 seconds.

Aborted health checks never enter the cache.

The client refreshes today's schedule every 30 seconds.

Partial failures keep the last complete schedule and retry with backoff.

API responses use `no-store`; the PWA cache supplies its own offline fallback.

See [PWA.md](./PWA.md) for browser cache and update behavior.

## Deployment constraint

This branch requires no Vercel configuration change.

Do not add dashboard settings, domains, headers, rewrites, functions, or deployment steps for this work.

Do not change `vercel.json` for this media architecture.

The optional two-origin variables support future hardening when that infrastructure already exists.

## Physical iPhone limit

Desktop WebKit verifies native HLS, decoded media, source switching, pause, and resume.

It does not verify sound from a physical iPhone speaker.

An iPhone still requires a valid tap before Valence can enable audible playback.

Device volume, output routing, installed-PWA audio, interruption recovery, and speaker output remain unverified on physical hardware.
