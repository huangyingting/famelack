import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";
import { CATEGORIES, categoryKey, modeDirectory } from "../lib/catalog.ts";

const origin = "https://data.famelack.com";
const target = new URL("../public/catalog/", import.meta.url);

async function get(path) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(`${origin}/${path}`, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt === 2) throw error;
      await setTimeout(750 * (attempt + 1));
    }
  }
}

function channel(entry) {
  if (!entry || typeof entry.nanoid !== "string" || typeof entry.name !== "string" || typeof entry.country !== "string") throw new Error("Invalid channel in public directory");
  const sources = entry.sources && typeof entry.sources === "object" ? entry.sources : {};
  const streams = Array.isArray(sources.streams) ? sources.streams.filter((url) => typeof url === "string" && /^https?:\/\//i.test(url)) : [];
  const youtube = Array.isArray(sources.youtube) ? sources.youtube.filter((url) => typeof url === "string" && /^https?:\/\//i.test(url)) : [];
  return { nanoid: entry.nanoid, name: entry.name, country: entry.country, languages: Array.isArray(entry.languages) ? entry.languages : [], sources: { ...(streams.length ? { streams } : {}), ...(youtube.length ? { youtube } : {}) }, isGeoBlocked: entry.isGeoBlocked === true };
}

function countries(data) {
  return Object.fromEntries(Object.entries(data).filter(([, entry]) => entry?.hasChannels === true).map(([code, entry]) => [code, { country: entry.country, ...(entry.capital ? { capital: entry.capital } : {}), ...(entry.timeZone ? { timeZone: entry.timeZone } : {}), hasChannels: true, channelCount: entry.channelCount }]));
}

function languages(data) {
  return Object.fromEntries(Object.entries(data).filter(([code, entry]) => /^[a-z]{3}$/.test(code) && typeof entry?.name === "string").map(([code, entry]) => [code, { name: entry.name }]));
}

async function build(mode) {
  const directory = modeDirectory(mode);
  const [metadata, all, languageData] = await Promise.all([
    get(`${directory}/countries_metadata.json`),
    get(`${directory}/categories/all.json`),
    mode === "webcam" ? Promise.resolve({}) : get(`${directory}/languages_metadata.json`),
  ]);
  if (!Array.isArray(all) || !all.length) throw new Error(`No channels returned for ${mode}`);
  const entries = new Map(all.map((entry) => { const value = channel(entry); return [value.nanoid, value]; }));
  const categories = {};
  const names = CATEGORIES[mode].slice(1);
  for (let offset = 0; offset < names.length; offset += 4) {
    await Promise.all(names.slice(offset, offset + 4).map(async (name) => {
      const key = categoryKey(name);
      const data = await get(`${directory}/categories/${key}.json`);
      if (!Array.isArray(data)) throw new Error(`Invalid category ${directory}/${key}`);
      categories[key] = data.map((entry) => {
        const value = channel(entry);
        if (!entries.has(value.nanoid)) entries.set(value.nanoid, value);
        return value.nanoid;
      });
    }));
  }
  const destination = new URL(`${directory}/`, target);
  await mkdir(destination, { recursive: true });
  await Promise.all([
    writeFile(new URL("index.json", destination), JSON.stringify({ updatedAt: new Date().toISOString(), countries: countries(metadata), languages: languages(languageData), categories })),
    writeFile(new URL("channels.json", destination), JSON.stringify([...entries.values()])),
  ]);
  console.log(`${directory}: ${entries.size} channels, ${Object.keys(categories).length} categories`);
}

for (const mode of ["tv", "radio", "webcam"]) await build(mode);
