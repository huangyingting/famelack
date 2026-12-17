import assert from "node:assert/strict";
import test from "node:test";
import { directoryCatalog, directoryIndex, directoryLanguages } from "../lib/directory.ts";

test("uses bundled metadata and channels before attempting a public request", async () => {
  const calls: string[] = [];
  const entries = [{ nanoid: "1", name: "First", country: "us" }, { nanoid: "2", name: "Second", country: "uk" }];
  const request: typeof fetch = async (input) => {
    const path = String(input);
    calls.push(path);
    if (path.endsWith("/index.json")) return Response.json({ countries: { US: {} }, languages: { eng: { name: "English" } }, categories: { news: ["2"] } });
    if (path.endsWith("/channels.json")) return Response.json(entries);
    throw new Error("Unexpected external request");
  };
  assert.deepEqual((await directoryIndex("tv", request)).countries, { US: {} });
  assert.deepEqual(await directoryLanguages("tv", request), { eng: { name: "English" } });
  assert.deepEqual(await directoryCatalog("tv", "US", undefined, request), [entries[0]]);
  assert.deepEqual(await directoryCatalog("tv", undefined, "news", request), [entries[1]]);
  assert.deepEqual(await directoryCatalog("tv", undefined, "all", request), entries);
  assert.deepEqual(calls, ["/catalog/tv/index.json", "/catalog/tv/channels.json"]);
});

test("falls back to the public catalog only when a bundled resource is missing", async () => {
  const calls: string[] = [];
  const request: typeof fetch = async (input) => {
    const path = String(input);
    calls.push(path);
    if (path.startsWith("/catalog/")) return new Response("", { status: 404 });
    if (path.endsWith("/countries_metadata.json")) return Response.json({ US: { hasChannels: true } });
    if (path.endsWith("/countries/us.json")) return Response.json([{ nanoid: "fallback" }]);
    throw new Error(`Unexpected request: ${path}`);
  };
  assert.deepEqual(await directoryCatalog("webcam", undefined, undefined, request), { US: { hasChannels: true } });
  assert.deepEqual(await directoryCatalog("webcam", "US", undefined, request), [{ nanoid: "fallback" }]);
  assert.deepEqual(calls, ["/catalog/webcams/index.json", "https://data.famelack.com/webcams/countries_metadata.json", "/catalog/webcams/channels.json", "https://data.famelack.com/webcams/countries/us.json"]);
});
