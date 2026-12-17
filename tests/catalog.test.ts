import assert from "node:assert/strict";
import test from "node:test";
import { FALLBACK_COUNTRIES, catalogChannels, catalogSnapshotUrl, catalogUrl, categoryKey, countryCode, flag, getMode, getRoute, matchesChannel, matchesCountry, modeDirectory, normalizeChannel, normalizeCountries, normalizeLanguages, sitePath, stripBasePath } from "../lib/catalog.ts";

test("maps modes and routes to their public collections", () => {
  assert.equal(getMode(), "tv");
  assert.equal(getMode("radio"), "radio");
  assert.equal(getMode("webcams"), "webcam");
  assert.equal(getRoute("webcam"), "/webcams");
  assert.equal(modeDirectory("webcam"), "webcams");
  assert.equal(categoryKey("Top News"), "top-news");
});

test("filters countries by their names and exact two-letter codes", () => {
  const unitedStates = FALLBACK_COUNTRIES.find((country) => country.code === "US")!;
  assert.ok(unitedStates);
  assert.equal(matchesCountry(unitedStates, "united"), true);
  assert.equal(matchesCountry(unitedStates, "us"), true);
  assert.equal(matchesCountry(unitedStates, "zz"), false);
  assert.equal(flag("US"), "🇺🇸");
  assert.equal(flag("UK"), "🇬🇧");
  assert.equal(countryCode("uk"), "GB");
});

test("normalizes public channel entries without accepting invalid streams", () => {
  const channel = normalizeChannel({ nanoid: "id", name: "Example", country: "us", languages: ["eng", 8], sources: { streams: ["https://example.test/live.m3u8", "javascript:alert(1)", 3], youtube: ["https://www.youtube-nocookie.com/embed/example"] }, isGeoBlocked: true });
  assert.deepEqual(channel, { id: "id", name: "Example", country: "US", languages: ["eng"], streams: ["https://example.test/live.m3u8"], youtube: ["https://www.youtube-nocookie.com/embed/example"], geoBlocked: true, categories: [] });
  assert.equal(normalizeChannel({ name: "Missing ID" }), null);
  assert.equal(matchesChannel(channel!, "example", "eng"), true);
  assert.equal(matchesChannel(channel!, "example", "spa"), false);
});

test("only exposes countries with working directory entries", () => {
  const countries = normalizeCountries({ US: { country: "United States", hasChannels: true, channelCount: 3, timeZone: "America/New_York" }, UK: { country: "United Kingdom", hasChannels: true }, ZZ: { country: "Unavailable", hasChannels: false }, AA: { country: "Malformed" } });
  assert.equal(countries.length, 2);
  const us = countries.find((country) => country.code === "US")!;
  const uk = countries.find((country) => country.code === "UK")!;
  assert.equal(us.count, 3);
  assert.deepEqual(us.coordinates, [-98, 38]);
  assert.deepEqual(uk.coordinates, [-2.5, 54]);
  assert.deepEqual(normalizeCountries(null), []);
});

test("reads public language names without retaining malformed data", () => {
  assert.deepEqual(normalizeLanguages({ eng: { name: "English" }, fra: { name: "French" }, badcode: { name: "Bad" }, spa: { name: 1 } }), { eng: "English", fra: "French" });
});

test("builds direct public catalog URLs for static hosting", () => {
  assert.equal(catalogUrl("tv"), "https://data.famelack.com/tv/countries_metadata.json");
  assert.equal(catalogUrl("radio", "US"), "https://data.famelack.com/radio/countries/us.json");
  assert.equal(catalogUrl("webcam", undefined, "city"), "https://data.famelack.com/webcams/categories/city.json");
  assert.equal(catalogUrl("radio", undefined, "70s"), "https://data.famelack.com/radio/categories/70s.json");
  assert.throws(() => catalogUrl("tv", "../"), /Invalid country/);
});

test("handles project Pages base paths without affecting root deployments", () => {
  assert.equal(sitePath("/", "/famelack"), "/famelack/");
  assert.equal(sitePath("/radio", "/famelack/"), "/famelack/radio/");
  assert.equal(sitePath("/tv", "/"), "/tv/");
  assert.equal(stripBasePath("/famelack/tv/countries/us/", "/famelack"), "/tv/countries/us/");
  assert.equal(stripBasePath("/radio", "/famelack"), "/radio");
});

test("builds same-origin snapshot paths and filters country and category memberships", () => {
  assert.equal(catalogSnapshotUrl("tv", "index"), "/catalog/tv/index.json");
  assert.equal(catalogSnapshotUrl("webcam", "channels"), "/catalog/webcams/channels.json");
  const index = { countries: {}, languages: {}, categories: { news: ["2"] } };
  const entries = [{ nanoid: "1", country: "us" }, { nanoid: "2", country: "uk" }];
  assert.deepEqual(catalogChannels(entries, index, "US"), [entries[0]]);
  assert.deepEqual(catalogChannels(entries, index, undefined, "news"), [entries[1]]);
  assert.deepEqual(catalogChannels(entries, index, undefined, "all-stations"), entries);
  assert.throws(() => catalogChannels(entries, index, undefined, "missing"), /not available/);
});
