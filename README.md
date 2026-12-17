# Famelack

A responsive, fully static Next.js recreation of the Famelack live-media explorer. It includes a draggable and zoomable globe, TV/radio/webcam modes, searchable countries and channels, categories, language filters, browser-local favorites, sharing, and HLS/YouTube playback.

## Development

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. To validate and build:

```bash
npm test
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:browser
```

`npm run build` creates a static `out/` directory. Use `npm start` to preview it locally at `http://localhost:3000`. No Next.js server or API route is needed in production.

## UI system: Midnight Fieldnotes

- **Direction:** A quiet, editorial signal atlas rather than a generic dashboard: deep petrol (`#091b1d`), sea glass (`#a6ddc8`), parchment (`#f1eee5`), and tangerine (`#ff9b75`). The globe is deliberately subdued so selection and live signals stand out.
- **Typography:** Outfit Variable is used for the wordmark and display text; Manrope Variable is used for interface copy. Both are self-hosted, so no external font service is required.
- **Composition:** The globe is a bordered observation stage with coordinate markers and orbital guides. The directory is a separate floating panel; mobile turns it into a bottom sheet. The desktop mode switch becomes a compact picker on mobile.
- **Interaction:** Tangerine signals live state and primary emphasis; sea glass marks active controls and selected countries. Focus rings, labels, and keyboard operation remain available; movement is reduced when requested by the operating system.

## GitHub Pages

The `main` branch deploys through `.github/workflows/pages.yml`. In repository Settings → Pages, choose **GitHub Actions** as the source. The workflow configures the project base path automatically and publishes `out/`. For a local build matching a project Pages site, run `NEXT_PUBLIC_BASE_PATH=/famelack npm run build` and then `NEXT_PUBLIC_BASE_PATH=/famelack npm start`. Rebuild whenever the base path changes.

## Where the streams come from

The browser fetches public directory JSON directly from `https://data.famelack.com/` (the source allows cross-origin requests). For example:

- `tv/countries_metadata.json`, `radio/countries_metadata.json`, `webcams/countries_metadata.json` list countries and counts.
- `tv/countries/us.json`, `radio/countries/us.json`, and `webcams/countries/us.json` list entries for the United States.
- `tv/categories/news.json` lists TV news channels.

Each entry can contain `sources.streams` (direct HTTP/HLS URLs) and `sources.youtube` (YouTube embed URLs). The app passes these links to its HLS/native media player or YouTube iframe; it does not host, restream, or independently validate those feeds. The original Famelack site describes its TV directory as based primarily on the public IPTV-org community; radio and webcam listings are curated by Famelack. Availability and regional restrictions depend on the original providers. The app includes its own country fallback when the public directory cannot be reached. Globe geography comes from Natural Earth through `world-atlas`; the interface and its interactions are implemented independently.
