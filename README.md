# Famelack

A responsive, fully static Next.js recreation of the Famelack live-media explorer. It includes a draggable and zoomable globe, TV/radio/webcam modes, searchable countries and channels, categories, language filters, browser-local favorites, sharing, and HLS/YouTube playback.

## Development

Requires Node.js 20.9 or newer.
Refreshing the catalog and running the unit tests use Node.js 22 or newer for TypeScript stripping.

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
- **Composition:** The globe is a bordered observation stage with coordinate markers and orbital guides. Selecting a channel opens a dedicated watch workspace instead of covering the globe; the directory remains alongside it on desktop and below it on mobile. The player fills whichever dimension is available without a page scrollbar, and its header and toolbar hold the channel information and controls; only the directory list scrolls when necessary. The desktop mode switch becomes a compact picker on mobile.
- **Interaction:** Tangerine signals live state and primary emphasis; sea glass marks active controls and selected countries. Focus rings, labels, and keyboard operation remain available; movement is reduced when requested by the operating system.

## GitHub Pages

The `main` branch in [vibewatch/famelack](https://github.com/vibewatch/famelack) deploys through `.github/workflows/pages.yml` to [famelack.genisisiq.com](https://famelack.genisisiq.com). In repository Settings → Pages, choose **GitHub Actions** as the source. The custom domain is stored in `public/CNAME`; builds use the domain root without a project prefix. `npm run build` and `npm start` match production locally. For a separate project Pages preview without a custom domain, set `NEXT_PUBLIC_BASE_PATH=/famelack` when building and running the preview.

## Static catalog and where the streams come from

The site ships a static JSON snapshot in `public/catalog/` for TV, radio, and webcams. The browser reads its own same-origin `index.json` (countries, languages, and category membership) and `channels.json` (channel names and provider URLs); it does not depend on `data.famelack.com` being reachable for browsing. The site still links directly to the external providers for actual playback.

To refresh the committed snapshot, run `npm run catalog:update`, review the generated files, and deploy. The command downloads factual directory entries from the original public catalog at `https://data.famelack.com/`: `{tv,radio,webcams}/countries_metadata.json`, `{tv,radio,webcams}/categories/all.json`, and the individual category lists. TV and radio also provide `languages_metadata.json`. The normal build does not fetch external data and can run offline once dependencies are installed. The live public service is only a fallback if a bundled file is unavailable.

Each entry can contain `sources.streams` (direct HTTP/HLS URLs) and `sources.youtube` (YouTube embed URLs). The app passes these links to its HLS/native media player or YouTube iframe; it does not host, restream, or independently validate those feeds. The original Famelack site describes its TV directory as based primarily on the public IPTV-org community; radio and webcam listings are curated by Famelack. Availability and regional restrictions depend on the original providers. Globe geography comes from Natural Earth through `world-atlas`; the interface and its interactions are implemented independently.
