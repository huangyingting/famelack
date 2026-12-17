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
const screenshot = async (page, name) => {
  if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/${name}.png` });
};
const watchFits = async (page, ratio = 16 / 9) => {
  const dimensions = await page.locator(".watch-workspace").evaluate((element) => {
    const rect = (selector) => element.querySelector(selector).getBoundingClientRect();
    const workspace = element.getBoundingClientRect();
    const body = rect(".watch-body");
    const player = rect(".player");
    const header = rect(".player-header");
    const screen = rect(".player-screen");
    const toolbar = rect(".player-toolbar");
    const navigation = rect(".player-navigation");
    const main = document.querySelector(".main");
    const sidebar = document.querySelector(".sidebar");
    const style = getComputedStyle(element);
    const availableWidth = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const availableHeight = element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    return { workspaceHeight: element.clientHeight, workspaceScroll: element.scrollHeight, mainHeight: main.clientHeight, mainScroll: main.scrollHeight, sidebarHeight: sidebar.clientHeight, top: workspace.top, bottom: workspace.bottom, widthGap: availableWidth - player.width, heightGap: availableHeight - player.height, bodyTop: body.top, bodyBottom: body.bottom, playerTop: player.top, playerBottom: player.bottom, headerTop: header.top, headerBottom: header.bottom, screenTop: screen.top, screenBottom: screen.bottom, toolbarTop: toolbar.top, toolbarBottom: toolbar.bottom, navigation: navigation.toJSON(), screenWidth: screen.width, screenHeight: screen.height, controls: (element.querySelector(".radio-dock") ?? element.querySelector(".player-actions")).getBoundingClientRect() };
  });
  assert.equal(dimensions.workspaceScroll, dimensions.workspaceHeight, JSON.stringify(dimensions));
  assert.equal(dimensions.mainScroll, dimensions.mainHeight, JSON.stringify(dimensions));
  assert.ok(dimensions.bodyTop >= dimensions.top && dimensions.bodyBottom <= dimensions.bottom, JSON.stringify(dimensions));
  assert.ok(dimensions.widthGap >= -1 && dimensions.heightGap >= -1 && Math.min(dimensions.widthGap, dimensions.heightGap) <= 2, JSON.stringify(dimensions));
  assert.ok(dimensions.headerTop >= dimensions.playerTop && dimensions.headerBottom <= dimensions.screenTop + 1 && dimensions.toolbarTop >= dimensions.screenBottom - 1 && dimensions.toolbarBottom <= dimensions.playerBottom, JSON.stringify(dimensions));
  assert.ok(dimensions.navigation.top >= dimensions.toolbarTop && dimensions.navigation.bottom <= dimensions.toolbarBottom, JSON.stringify(dimensions));
  assert.ok(dimensions.screenWidth > 100 && dimensions.screenHeight > 65, JSON.stringify(dimensions));
  assert.ok(Math.abs(dimensions.screenWidth / dimensions.screenHeight - ratio) < .03, JSON.stringify(dimensions));
  assert.ok(dimensions.controls.bottom <= dimensions.playerBottom, JSON.stringify(dimensions));
  return dimensions;
};

const countries = {
  US: { country: "United States", capital: "Washington, D.C.", timeZone: "America/New_York", hasChannels: true, channelCount: 2 },
  UK: { country: "United Kingdom", capital: "London", timeZone: "Europe/London", hasChannels: true, channelCount: 1 },
};
const channels = [
  { nanoid: "fixture-one", name: "Example TV", country: "us", languages: ["eng"], sources: { streams: [] }, isGeoBlocked: false },
  { nanoid: "fixture-two", name: "Second TV", country: "us", languages: ["spa"], sources: { streams: [] }, isGeoBlocked: false },
];
const languages = { eng: { name: "English" }, spa: { name: "Spanish" } };
const snapshot = { countries, languages, categories: { news: ["fixture-one"] } };
const staticCatalog = async (requestRoute) => {
  const pathname = new URL(requestRoute.request().url()).pathname;
  await requestRoute.fulfill({ json: pathname.endsWith("/index.json") ? snapshot : channels, headers: { "content-type": "application/json" } });
};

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
    await requestRoute.abort();
  });
  await page.route(/\/catalog\//, staticCatalog);

  await page.goto(`${origin}${route()}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "United States", exact: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator(".global-header").evaluate((element) => element.getBoundingClientRect().height), 76);
  assert.equal(await page.locator(".sidebar").evaluate((element) => element.getBoundingClientRect().width), 360);
  assert.equal(await page.locator("canvas").isVisible(), true);
  assert.ok(await page.locator("body").evaluate((element) => getComputedStyle(element).fontFamily.includes("Manrope")));
  assert.ok(await page.locator("h1").evaluate((element) => getComputedStyle(element).fontFamily.includes("Outfit")));
  assert.equal(await page.locator("body").evaluate((element) => getComputedStyle(element).backgroundColor), "rgb(9, 27, 29)");
  assert.equal(await page.getByRole("group", { name: "Explore modes" }).getByRole("button", { name: "TV", exact: true }).getAttribute("aria-pressed"), "true");
  await screenshot(page, "desktop");

  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "About", exact: true }).waitFor();
  assert.equal(await page.locator(".drawer-overlay").isVisible(), true);
  await page.waitForTimeout(260);
  await screenshot(page, "drawer");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("textbox", { name: "Search countries" }).fill("United");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search", exact: true }).waitFor();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("textbox", { name: "Search countries" }).fill("United");
  await page.getByRole("button", { name: "United Kingdom", exact: true }).waitFor();
  await screenshot(page, "search");
  await page.getByRole("button", { name: "United States", exact: true }).click();
  await page.getByRole("button", { name: "Example TV ENG" }).waitFor();
  assert.ok(page.url().endsWith(`${route("/tv/us/")}`));
  assert.equal(await page.locator(".sidebar-header").isVisible(), true);

  await page.getByRole("button", { name: "Example TV ENG" }).click();
  await page.getByTitle("Close player").waitFor();
  assert.equal(await page.locator(".watch-workspace .player").isVisible(), true);
  assert.equal(await page.locator(".sidebar .player").count(), 0);
  assert.equal(await page.locator("canvas").isVisible(), false);
  assert.ok(await page.locator(".watch-workspace").evaluate((element) => {
    const player = element.querySelector(".player").getBoundingClientRect();
    const header = element.querySelector(".player-header").getBoundingClientRect();
    const sidebar = document.querySelector(".sidebar").getBoundingClientRect();
    return header.top >= player.top && sidebar.left > player.right;
  }));
  assert.deepEqual(await page.evaluate(() => ({ scroll: scrollY, main: document.querySelector(".main").scrollTop, header: document.querySelector(".global-header").getBoundingClientRect().top })), { scroll: 0, main: 0, header: 0 });
  await screenshot(page, "player");
  const largePlayer = await watchFits(page);
  assert.ok(largePlayer.widthGap <= 2 && largePlayer.screenWidth > 1000);
  assert.equal(await page.locator(".player-source").isVisible(), true);
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1024, height: 600 }, { width: 900, height: 500 }, { width: 800, height: 600 }, { width: 1440, height: 450 }, { width: 681, height: 375 }]) {
    await page.setViewportSize(viewport);
    const smallerPlayer = await watchFits(page);
    assert.ok(smallerPlayer.screenHeight < largePlayer.screenHeight);
    if (viewport.width === 1440) assert.ok(smallerPlayer.heightGap <= 2);
    assert.equal(await page.getByRole("button", { name: "Next channel" }).isVisible(), true);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(".player-actions").getByRole("button", { name: "Add to Favorites" }).click();
  await page.getByRole("status").getByText("Added to favorites").waitFor();
  await page.getByRole("button", { name: "Next channel" }).click();
  await page.getByRole("heading", { name: "Second TV" }).waitFor();
  await page.getByRole("button", { name: "Previous channel" }).click();
  await page.getByRole("heading", { name: "Example TV" }).waitFor();
  await page.getByTitle("Close player").click();
  assert.equal(await page.locator("canvas").isVisible(), true);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await page.getByRole("button", { name: "Example TV ENG" }).waitFor();
  assert.ok(page.url().endsWith(`${route("/tv/favorites/")}`));
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Example TV ENG" }).waitFor();

  await page.getByRole("group", { name: "Explore modes" }).getByRole("button", { name: "Radio", exact: true }).click();
  await page.waitForURL(`**${route("/radio/")}`);
  assert.ok(page.url().endsWith(`${route("/radio/")}`));
  assert.equal(await page.getByRole("group", { name: "Explore modes" }).getByRole("button", { name: "Radio", exact: true }).getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: "United States", exact: true }).click();
  await page.getByRole("button", { name: "Example TV ENG" }).click();
  await page.locator(".radio-dock").waitFor();
  assert.equal(await page.locator(".radio-dock").isVisible(), true);
  assert.equal(await page.locator(".radio-player .player-screen").isVisible(), true);
  assert.equal(await page.locator(".radio-art").isVisible(), true);
  assert.equal(await page.locator(".radio-dock").getByRole("button", { name: "Add to Favorites" }).isVisible(), true);
  assert.equal(await page.locator(".radio-dock").getByRole("button", { name: "Share" }).isVisible(), true);
  await watchFits(page, 2.6);
  await screenshot(page, "radio");
  await page.setViewportSize({ width: 1024, height: 600 });
  await watchFits(page, 2.6);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("group", { name: "Explore modes" }).getByRole("button", { name: "Webcam", exact: true }).click();
  await page.waitForURL(`**${route("/webcams/")}`);
  assert.ok(page.url().endsWith(`${route("/webcams/")}`));
  assert.equal(await page.getByRole("group", { name: "Explore modes" }).getByRole("button", { name: "Webcam", exact: true }).getAttribute("aria-pressed"), "true");

  await page.goto(`${origin}${route("/tv/us/fixture-one/")}`, { waitUntil: "networkidle" });
  await page.getByTitle("Close player").waitFor();
  assert.ok(page.url().includes("channel=fixture-one"));

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mobile.route("https://data.famelack.com/**", (requestRoute) => requestRoute.abort());
  await mobile.route(/\/catalog\//, staticCatalog);
  await mobile.goto(`${origin}${route()}`, { waitUntil: "networkidle" });
  await mobile.evaluate(() => document.fonts.ready);
  await screenshot(mobile, "mobile");
  assert.equal(await mobile.locator(".global-header").evaluate((element) => element.getBoundingClientRect().height), 64);
  assert.equal(await mobile.locator(".mode-tabs").isVisible(), false);
  assert.equal(await mobile.locator("body").evaluate((element) => element.scrollWidth <= innerWidth), true);
  await mobile.getByRole("button", { name: "Expand directory" }).click();
  await mobile.getByRole("button", { name: "United States", exact: true }).waitFor();
  await mobile.waitForFunction(() => { const top = document.querySelector(".sidebar").getBoundingClientRect().top; return top > 400 && top < 480; });
  assert.ok(await mobile.locator(".sidebar").evaluate((element) => element.getBoundingClientRect().top > 400 && element.getBoundingClientRect().top < 480));
  await mobile.getByRole("button", { name: "Collapse directory" }).click();
  await mobile.waitForFunction(() => Math.round(document.querySelector(".sidebar").getBoundingClientRect().top) === 763);
  assert.equal(await mobile.locator(".sidebar").evaluate((element) => Math.round(element.getBoundingClientRect().top)), 763);
  await mobile.getByRole("button", { name: "Expand directory" }).click();
  await mobile.getByRole("button", { name: "United States", exact: true }).click();
  await mobile.getByRole("button", { name: "Example TV ENG" }).click();
  await mobile.locator(".watch-workspace").waitFor();
  assert.equal(await mobile.locator("canvas").isVisible(), false);
  assert.ok(await mobile.locator(".watch-workspace").evaluate((element) => {
    const player = element.querySelector(".player").getBoundingClientRect();
    const sidebar = document.querySelector(".sidebar").getBoundingClientRect();
    return player.bottom <= sidebar.top && sidebar.left === 0 && sidebar.right === innerWidth;
  }));
  assert.equal(await mobile.getByRole("button", { name: "Second TV SPA" }).isVisible(), true);
  assert.ok((await watchFits(mobile)).widthGap <= 2);
  await screenshot(mobile, "mobile-player");
  await mobile.getByTitle("Close player").click();
  assert.equal(await mobile.locator("canvas").isVisible(), true);
  await mobile.setViewportSize({ width: 320, height: 568 });
  await mobile.getByRole("button", { name: "Example TV ENG" }).click();
  assert.ok((await watchFits(mobile)).widthGap <= 2);
  await mobile.getByRole("button", { name: "Second TV SPA" }).click();
  await mobile.getByRole("heading", { name: "Second TV" }).waitFor();
  await mobile.setViewportSize({ width: 667, height: 375 });
  await watchFits(mobile);
  assert.ok(await mobile.locator(".watch-workspace").evaluate((element) => {
    const player = element.querySelector(".player").getBoundingClientRect();
    const sidebar = document.querySelector(".sidebar").getBoundingClientRect();
    return player.right <= sidebar.left;
  }));
  await mobile.getByTitle("Close player").click();
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.getByRole("button", { name: "Mode: TV" }).click();
  await mobile.locator(".mode-menu").getByRole("button", { name: "Radio", exact: true }).click();
  await mobile.waitForURL(`**${route("/radio/")}`);
  await mobile.getByRole("button", { name: "United States", exact: true }).click();
  await mobile.getByRole("button", { name: "Example TV ENG" }).click();
  await mobile.locator(".radio-dock").waitFor();
  assert.ok((await watchFits(mobile, 2.5)).widthGap <= 2);
  await mobile.setViewportSize({ width: 320, height: 568 });
  assert.ok((await watchFits(mobile, 2.5)).widthGap <= 2);
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);

  const offline = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const external = [];
  await offline.route("https://data.famelack.com/**", (requestRoute) => { external.push(requestRoute.request().url()); return requestRoute.abort(); });
  await offline.goto(`${origin}${route("/tv/us/")}`, { waitUntil: "networkidle" });
  await offline.getByRole("button", { name: /3ABN English/ }).waitFor();
  assert.equal(await offline.getByRole("button", { name: /3ABN English/ }).isVisible(), true);
  assert.deepEqual(external, []);
  console.log("Browser checks passed: desktop, search, favorites, modes, player, deep links, mobile and offline bundled catalog.");
} finally {
  await browser?.close();
  server.kill();
}
