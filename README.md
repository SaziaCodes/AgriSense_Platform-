# 🌱 AgriSense — Smart Agriculture Monitoring System

AgriSense is a lightweight React-based monitoring dashboard that simulates IoT sensors for three farming systems: **Soil**, **Hydroponics**, and **Aeroponics**. It's designed for demonstration, local testing, and as a starting point for building a full backend.

This README provides clear, actionable steps to run, develop, and deploy the project, plus the new Progressive Web App (PWA) setup added to `frontend`.

---

**Quick links**
- Frontend app source: [frontend](frontend)
- Single-file demo UI: [smart-agriculture-monitor.jsx](smart-agriculture-monitor.jsx)
- Frontend public assets (manifest, sw): [frontend/public](frontend/public)

---

## Run the frontend (development)

Prerequisites: Node.js (>=16) and npm installed.

1. Open a terminal and start the frontend dev server:

```bash
cd frontend
npm install
npm start
```

2. Dev notes
- The CRA dev server serves files from memory. Service worker registration and PWA behavior are best tested against the production build (see below).

---

## Build for production

Use the production build to test service worker and PWA behavior locally and to deploy.

```bash
cd frontend
npm run build
# serve the build locally (optional, requires 'serve')
npm install -g serve
serve -s build
```

Open the served URL (default: http://localhost:5000) and inspect DevTools → Application to verify the manifest and service worker.

---

## What I added (PWA files)

- `frontend/public/manifest.json` — Web App Manifest (name, short_name, theme/background color, icons)
- `frontend/public/logo192.svg` and `frontend/public/logo512.svg` — Simple SVG icons (replace with PNGs for best compatibility)
- `frontend/public/sw.js` — Service worker with a simple cache-first strategy and navigation fallback
- `frontend/public/index.html` — now links the manifest and `apple-touch-icon`
- `frontend/src/index.js` — registers the service worker and exposes the `beforeinstallprompt` event
- `frontend/src/usePWAInstall.js` — small hook to show a custom install button

Files live under [frontend/public](frontend/public) and [frontend/src](frontend/src).

---

## How PWA support works here (practical)

- The manifest (`/manifest.json`) provides metadata and icons for installation.
- The service worker (`/sw.js`) caches core app files at install time and serves cached assets first for offline support.
- The app listens for the `beforeinstallprompt` event and stores the prompt so you can present a custom `Install` button (see `usePWAInstall.js`).

---

## Deploying (Vercel or Netlify)

General steps (both providers):

1. Push your repo to GitHub.
2. Connect the repo to Vercel or Netlify.
3. Set project root to `frontend` (important) and set build command to `npm run build` and publish directory to `build`.

Vercel (CLI):

```bash
cd frontend
vercel
# or use the dashboard, set build to `npm run build`, output `build`
```

Netlify (CLI):

```bash
cd frontend
netlify deploy --dir=build --prod
```

After deploy, open your site and verify in DevTools → Application that the manifest and service worker are active.

---

## Install button (example)

Use the provided hook in a component to show an install button:

```jsx
import usePWAInstall from './usePWAInstall';

function InstallButton() {
	const { deferredPrompt, promptInstall } = usePWAInstall();
	if (!deferredPrompt) return null;
	return (
		<button onClick={async () => { const success = await promptInstall(); console.log('installed?', success); }}>
			Install AgriSense
		</button>
	);
}
```

---

## Quick troubleshooting

- If the service worker isn't registering in dev, build and serve the `build` folder — CRA dev server can block local SW behavior.
- If icons don't appear on iOS, provide PNG `180x180` and add Apple-specific meta tags; iOS supports “Add to Home Screen” differently.
- When updating `sw.js`, bump the cache name (e.g., `agrisense-cache-v2`) so clients fetch the new version.

---

## Project navigation (where to look)

- `smart-agriculture-monitor.jsx` — single-file demo UI (full app logic and UI)
- `frontend/` — React app created for this project
	- `frontend/public/manifest.json` — PWA manifest
	- `frontend/public/sw.js` — service worker
	- `frontend/src/index.js` — app entry + SW registration
	- `frontend/src/usePWAInstall.js` — optional install hook

---

## Next recommended steps

1. Replace the SVG icons with proper PNG `192x192` and `512x512` files for better platform compatibility.
2. Run `npm run build`, serve the `build` folder, and confirm PWA install flow on an Android device.
3. Optionally integrate `workbox` for more granular caching strategies when you need robust offline support.

---

If you want, I can now:
- run `npm run build` and test the production build locally, or
- add an `Install` button into the app header using `usePWAInstall.js`.

Tell me which one you'd like next.

