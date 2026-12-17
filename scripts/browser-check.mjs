import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { chromium } from "playwright";

const base = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim().replace(/^\/+|\/+$/g, "");
const prefix = base ? `/${base}` : "";
const port = 4173;
const origin = `http://127.0.0.1:${port}`;
const route = (path = "/") => `${prefix}${path}`;
const server = spawn(process.execPath, ["scripts/preview.mjs"], { env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
let browser;

const countries = {
  US: { country: "United States", capital: "Washington, D.C.", timeZone: "America/New_York", hasChannels: true, channelCount: 2 },
  UK: { country: "United Kingdom", capital: "London", timeZone: "Europe/London", hasChannels: true, channelCount: 1 },
};
const channels = [
  { nanoid: "fixture-one", name: "Example TV", country: "us", languages: ["eng"], sources: { streams: [] }, isGeoBlocked: false },
  { nanoid: "fixture-two", name: "Second TV", country: "us", languages: ["spa"], sources: { streams: [] }, isGeoBlocked: false },
];
const languages = { eng: { name: "English" }, spa: { name: "Spanish" } };

try {
  for (let attempt = 0; attempt < 40; attempt++) {
    try { const response = await fetch(`${origin}${route()}`); if (response.ok) break; } catch {}
    if (attempt === 39) throw new Error("Static preview did not start");
    await setTimeout(250);
  }

  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? (existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined);
  browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  const requests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://data.famelack.com/**", async (requestRoute) => {
    const url = new URL(requestRoute.request().url());
    requests.push(url.pathname);
    const data = url.pathname.endsWith("countries_metadata.json") ? countries : url.pathname.endsWith("languages_metadata.json") ? languages : url.pathname.endsWith("/us.json") || url.pathname.endsWith("/all.json") ? channels : url.pathname.endsWith("/uk.json") ? [channels[0]] : [];
    await requestRoute.fulfill({ json: data, headers: { "access-control-allow-origin": "*" } });
  });

  await page.goto(`${origin}${route()}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "United States", exact: true }).waitFor();
  assert.equal(await page.locator(".global-header").evaluate((element) => element.getBoundingClientRect().height), 56);
  assert.equal(await page.locator(".sidebar").evaluate((element) => element.getBoundingClientRect().width), 336);
  assert.equal(await page.locator("canvas").isVisible(), true);

  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "About", exact: true }).waitFor();
  assert.equal(await page.locator(".drawer-overlay").isVisible(), true);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("textbox", { name: "Search countries" }).fill("United");
  await page.getByRole("button", { name: "United Kingdom", exact: true }).waitFor();
  await page.getByRole("button", { name: "United States", exact: true }).click();
  await page.getByRole("button", { name: "Example TV ENG" }).waitFor();
  assert.ok(page.url().endsWith(`${route("/tv/us/")}`));
  assert.equal(await page.locator(".sidebar-header").isVisible(), true);

  await page.getByRole("button", { name: "Example TV ENG" }).click();
  await page.getByTitle("Close player").waitFor();
  assert.equal(await page.locator(".main-content .player").isVisible(), true);
  assert.equal(await page.locator(".sidebar .player").count(), 0);
  await page.locator(".player-actions").getByRole("button", { name: "Add to Favorites" }).click();
  await page.getByRole("status").getByText("Added to favorites").waitFor();
  await page.getByTitle("Close player").click();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await page.getByRole("button", { name: "Example TV ENG" }).waitFor();
  assert.ok(page.url().endsWith(`${route("/tv/favorites/")}`));
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Example TV ENG" }).waitFor();

  await page.getByRole("button", { name: "Mode: TV" }).click();
  await page.getByRole("button", { name: "Radio", exact: true }).click();
  await page.getByRole("button", { name: "Mode: Radio" }).waitFor();
  assert.ok(page.url().endsWith(`${route("/radio/")}`));
  await page.getByRole("button", { name: "United States", exact: true }).click();
  await page.getByRole("button", { name: "Example TV ENG" }).click();
  await page.locator(".radio-dock").waitFor();
  assert.equal(await page.locator(".radio-dock").isVisible(), true);
  assert.equal(await page.locator(".radio-player .player-screen").isVisible(), false);
  await page.getByRole("button", { name: "Mode: Radio" }).click();
  await page.getByRole("button", { name: "Webcam", exact: true }).click();
  await page.getByRole("button", { name: "Mode: Webcam" }).waitFor();
  assert.ok(page.url().endsWith(`${route("/webcams/")}`));

  await page.goto(`${origin}${route("/tv/us/fixture-one/")}`, { waitUntil: "networkidle" });
  await page.getByTitle("Close player").waitFor();
  assert.ok(page.url().includes("channel=fixture-one"));

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mobile.route("https://data.famelack.com/**", (requestRoute) => requestRoute.fulfill({ json: requestRoute.request().url().endsWith("countries_metadata.json") ? countries : languages, headers: { "access-control-allow-origin": "*" } }));
  await mobile.goto(`${origin}${route()}`, { waitUntil: "networkidle" });
  await mobile.getByRole("button", { name: "Expand directory" }).click();
  await mobile.getByRole("button", { name: "United States", exact: true }).waitFor();
  await mobile.waitForFunction(() => { const top = document.querySelector(".sidebar").getBoundingClientRect().top; return top > 400 && top < 480; });
  assert.ok(await mobile.locator(".sidebar").evaluate((element) => element.getBoundingClientRect().top > 400 && element.getBoundingClientRect().top < 480));
  await mobile.getByRole("button", { name: "Collapse directory" }).click();
  await mobile.waitForFunction(() => Math.round(document.querySelector(".sidebar").getBoundingClientRect().top) === 763);
  assert.equal(await mobile.locator(".sidebar").evaluate((element) => Math.round(element.getBoundingClientRect().top)), 763);
  assert.ok(requests.includes("/tv/countries_metadata.json"));
  assert.ok(requests.includes("/tv/countries/us.json"));
  assert.ok(requests.includes("/radio/countries_metadata.json"));
  assert.ok(requests.includes("/webcams/countries_metadata.json"));
  assert.deepEqual(errors, []);
  console.log("Browser checks passed: desktop, search, favorites, modes, player, deep links, mobile and direct catalog requests.");
} finally {
  await browser?.close();
  server.kill();
}
