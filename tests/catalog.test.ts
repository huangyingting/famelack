import assert from "node:assert/strict";
import test from "node:test";
import { FALLBACK_COUNTRIES, categoryKey, flag, getMode, getRoute, matchesChannel, matchesCountry, modeDirectory, normalizeChannel, normalizeCountries } from "../lib/catalog.ts";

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
});

test("normalizes public channel entries without accepting invalid streams", () => {
  const channel = normalizeChannel({ nanoid: "id", name: "Example", country: "us", languages: ["eng", 8], sources: { streams: ["https://example.test/live.m3u8", "javascript:alert(1)", 3], youtube: ["https://www.youtube-nocookie.com/embed/example"] }, isGeoBlocked: true });
  assert.deepEqual(channel, { id: "id", name: "Example", country: "US", languages: ["eng"], streams: ["https://example.test/live.m3u8"], youtube: ["https://www.youtube-nocookie.com/embed/example"], geoBlocked: true, categories: [] });
  assert.equal(normalizeChannel({ name: "Missing ID" }), null);
  assert.equal(matchesChannel(channel!, "example", "eng"), true);
  assert.equal(matchesChannel(channel!, "example", "spa"), false);
});

test("only exposes countries with working directory entries", () => {
  const countries = normalizeCountries({ US: { country: "United States", hasChannels: true, channelCount: 3, timeZone: "America/New_York" }, ZZ: { country: "Unavailable", hasChannels: false }, AA: { country: "Malformed" } });
  assert.equal(countries.length, 1);
  assert.equal(countries[0].code, "US");
  assert.equal(countries[0].count, 3);
  assert.deepEqual(countries[0].coordinates, [-98, 38]);
  assert.deepEqual(normalizeCountries(null), []);
});
