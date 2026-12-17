# Famelack

A responsive Next.js recreation of the Famelack live-media explorer. It includes a draggable and zoomable globe, TV/radio/webcam modes, searchable countries and channels, categories, language filters, browser-local favorites, sharing, and HLS/YouTube playback.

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
```

The catalog API proxies public factual directory data from `data.famelack.com`; it does not host or restream media. Direct media playback depends on the original source’s availability, permissions, and geographic restrictions. The application includes its own country fallback for when the directory is unavailable. Globe geography comes from Natural Earth through `world-atlas`; the interface and its interactions are implemented independently.
