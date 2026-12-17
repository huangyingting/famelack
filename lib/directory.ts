import { catalogChannels, catalogSnapshotUrl, catalogUrl, modeDirectory } from "./catalog.ts";
import type { CatalogIndex, Mode } from "./catalog.ts";

type Fetcher = typeof fetch;
const indexes = new Map<Mode, Promise<CatalogIndex>>();
const channelFiles = new Map<Mode, Promise<unknown>>();

async function fetchJson(url: string, request: Fetcher): Promise<unknown> {
  const response = await request(url, { signal: AbortSignal.timeout(8500) });
  if (!response.ok) throw new Error(response.status === 404 ? "Nothing is available here right now." : "Couldn’t load the directory. Please try again.");
  return response.json();
}

function cached<T>(cache: Map<Mode, Promise<T>>, mode: Mode, read: () => Promise<T>): Promise<T> {
  const current = cache.get(mode);
  if (current) return current;
  const pending = read().catch((error: unknown) => { cache.delete(mode); throw error; });
  cache.set(mode, pending);
  return pending;
}

function index(mode: Mode, request: Fetcher): Promise<CatalogIndex> {
  return cached(indexes, mode, async () => {
    const data = await fetchJson(catalogSnapshotUrl(mode, "index"), request);
    if (!data || typeof data !== "object" || !("countries" in data) || !("languages" in data) || !("categories" in data) || !data.categories || typeof data.categories !== "object") throw new Error("The directory index could not be read.");
    const categories = Object.fromEntries(Object.entries(data.categories).filter((entry): entry is [string, string[]] => Array.isArray(entry[1]) && entry[1].every((value) => typeof value === "string")));
    return { countries: data.countries, languages: data.languages, categories };
  });
}

function channels(mode: Mode, request: Fetcher): Promise<unknown> {
  return cached(channelFiles, mode, async () => {
    const data = await fetchJson(catalogSnapshotUrl(mode, "channels"), request);
    if (!Array.isArray(data)) throw new Error("The channel directory could not be read.");
    return data;
  });
}

export async function directoryIndex(mode: Mode, request: Fetcher = fetch): Promise<CatalogIndex> {
  try { return await index(mode, request); }
  catch {
    const [countries, languages] = await Promise.all([
      fetchJson(catalogUrl(mode), request),
      mode === "webcam" ? Promise.resolve({}) : fetchJson(`https://data.famelack.com/${modeDirectory(mode)}/languages_metadata.json`, request).catch(() => ({})),
    ]);
    return { countries, languages, categories: {} };
  }
}

export async function directoryCatalog(mode: Mode, country?: string, category?: string, request: Fetcher = fetch): Promise<unknown> {
  if (!country && !category) return (await directoryIndex(mode, request)).countries;
  if (category && ["all-channels", "all-stations", "all-webcams"].includes(category)) category = "all";
  try {
    if (category && category !== "all") {
      const [entries, snapshot] = await Promise.all([channels(mode, request), index(mode, request)]);
      return catalogChannels(entries, snapshot, country, category);
    }
    return catalogChannels(await channels(mode, request), { countries: {}, languages: {}, categories: {} }, country, category);
  } catch {
    const data = await fetchJson(catalogUrl(mode, country, category), request);
    if (!Array.isArray(data)) throw new Error("This directory could not be read.");
    return data;
  }
}

export async function directoryLanguages(mode: Mode, request: Fetcher = fetch): Promise<unknown> {
  return (await directoryIndex(mode, request)).languages;
}
