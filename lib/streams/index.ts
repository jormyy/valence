import type { Game, GameWithStreams, Stream } from "../types";
import { normalizeDate, todayInPT, dayNumber } from "../datetime";
import type {
  Provider,
  StreamCountMap,
  StreamDiscoveryOptions,
  StreamLookup,
  StreamProviderOptions,
} from "./types";
import { PROVIDERS } from "./providers";
import { rankStreamsByHealth } from "./health";

// Runs a provider call, swallowing failures so one bad backend never breaks the rest.
async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

function labelStreams(streams: readonly Stream[]): Stream[] {
  return streams.map((stream, index) => ({
    ...stream,
    label: `${stream.quality} ${index + 1}`,
  }));
}

function collectProviderStreams(
  providers: readonly Provider[],
  groups: readonly (readonly Stream[] | undefined)[],
): Stream[] {
  const out: Stream[] = [];
  const seen = new Set<string>();
  for (let providerIndex = 0; providerIndex < groups.length; providerIndex += 1) {
    const group = groups[providerIndex] ?? [];
    const provider = providers[providerIndex];
    for (const item of group) {
      if (!item.url || seen.has(item.url)) continue;
      seen.add(item.url);
      out.push({ ...item, provider: provider.name });
    }
  }
  return labelStreams(out);
}

export async function discoverProviderStreams(
  providers: readonly Provider[],
  game: StreamLookup,
  options?: StreamDiscoveryOptions,
): Promise<Stream[]> {
  const groups = new Array<Stream[] | undefined>(providers.length);
  let lastUrls = "";
  await Promise.all(providers.map(async (provider, index) => {
    groups[index] = await safe(() => provider.getStreams(game, options), []);
    if (!options?.onProgress) return;

    const streams = collectProviderStreams(providers, groups);
    const urls = streams.map((stream) => stream.url).join("\n");
    if (streams.length === 0 || urls === lastUrls) return;
    lastUrls = urls;
    try {
      options.onProgress(streams);
    } catch {
      // A disconnected progressive response must not stop provider discovery.
    }
  }));

  return collectProviderStreams(providers, groups);
}

export async function discoverStreams(
  game: StreamLookup,
  options?: StreamDiscoveryOptions,
): Promise<Stream[]> {
  return discoverProviderStreams(PROVIDERS, game, options);
}

export async function rankDiscoveredStreams(
  streams: readonly Stream[],
  options?: StreamProviderOptions,
): Promise<Stream[]> {
  return labelStreams(await rankStreamsByHealth([...streams], options));
}

export async function getStreams(game: StreamLookup, options?: StreamProviderOptions): Promise<Stream[]> {
  return rankDiscoveredStreams(await discoverStreams(game, options), options);
}

// Summed availability across providers — a rough "how many sources" badge for the feed.
// Counts may overlap (we can't dedup without fetching embed URLs), which is fine for a badge.
function zeroCounts(games: readonly StreamLookup[]): StreamCountMap {
  return new Map(games.map((g) => [g.id, 0]));
}

// Shared read-only fallback for a failed provider — the merge below starts from a
// zero baseline and defaults missing ids to 0, so a failed provider contributes
// nothing. Avoids allocating a full zeroCounts map per provider on every call.
const EMPTY_COUNTS: StreamCountMap = new Map();

export async function getStreamCounts(
  games: readonly StreamLookup[],
  options?: StreamProviderOptions,
): Promise<StreamCountMap> {
  if (games.length === 0) return zeroCounts(games);

  const providerCounts = await Promise.all(
    PROVIDERS.map((p) => safe(() => p.getCounts(games, options), EMPTY_COUNTS)),
  );
  const totals = zeroCounts(games);
  for (const counts of providerCounts) {
    for (const [id, n] of counts) {
      totals.set(id, (totals.get(id) ?? 0) + n);
    }
  }
  return totals;
}

// The UI only exposes yesterday/today/tomorrow. The providers often list nearby
// upcoming events too, but not arbitrary historical schedules.
function shouldFetchStreamCounts(dateStr?: string): boolean {
  const normalized = normalizeDate(dateStr);
  if (!normalized) return false;
  return Math.abs(dayNumber(normalized) - dayNumber(todayInPT())) <= 1;
}

// Kick off providers' game-independent listing fetches so they overlap with the ESPN
// scoreboard fan-out instead of running after it. Gated by the same window as
// attachStreamCounts so we never warm a cache the counts pass won't use. Purely
// additive: the counts themselves are still computed in attachStreamCounts.
export function prefetchStreamCounts(dateStr?: string, options?: StreamProviderOptions): Promise<unknown> {
  if (!shouldFetchStreamCounts(dateStr)) return Promise.resolve();
  return Promise.all(PROVIDERS.map((p) => p.prefetch?.(options)?.catch(() => undefined)));
}

export async function attachStreamCounts(
  games: Game[],
  dateStr?: string,
  options?: StreamProviderOptions,
): Promise<GameWithStreams[]> {
  const counts = shouldFetchStreamCounts(dateStr) ? await getStreamCounts(games, options) : zeroCounts(games);
  return games.map((g) => ({ ...g, streamCount: counts.get(g.id) ?? 0 }));
}
