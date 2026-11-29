# Deployment Guide — NagaraRakshak

The app is a single Node/Express server that serves both the React SPA and the API.
It needs a **Node host**, not a static-only host.

## Requirements

- Node.js **20.19+** (22 LTS recommended). Check with `node -v`.
- ~300 MB free disk for `npm install` + the production build.
- A writable directory for uploads/report persistence (see `DATA_DIR` / `MEDIA_DIR`).

## Quick start (local production check)

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3000`. `npm start` sets `NODE_ENV=production` automatically
and serves `dist/` — it never starts the Vite dev server.

## Deploying to a Node host (Render / Railway / Fly.io / VPS / Azure App Service)

Set the build and start commands:

| Field | Value |
| --- | --- |
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Port | `3000` (or let the host inject `PORT` — the app reads it) |

Then add environment variables from `.env.example`:

- **`SESSION_SECRET`** — required. Use `openssl rand -hex 32`. Without it, all
  sessions are invalidated on every restart and across multiple instances.
- **`GEMINI_API_KEY`** — optional. CivicSight AI degrades gracefully without it.
- **`MAPBOX_TOKEN`** — optional. Default basemap is OpenStreetMap (no key).
- **`DATA_DIR`** / **`MEDIA_DIR`** — set to a writable/persistent path if your
  host has a read-only filesystem. On ephemeral disks, uploads are lost on
  redeploy; use object storage for long-term retention.
- **`TRUST_PROXY=1`** behind a reverse proxy so rate limiting sees real client IPs.

Health check path: **`/api/health`** (returns JSON with `status: "ok"`).

## Docker

```bash
docker build -t nagarakshak .
docker run -p 3000:3000 --env-file .env nagarakshak
```

## Common problems and fixes

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Build output not found` on start | `npm run build` was not run | Run build; `npm start` checks for `dist/index.html` |
| App shows a blank page after deploy | Stale service worker cache | Hard reload once; `registerType: autoUpdate` updates it afterwards |
| `Cannot find module 'vite'` on start | `NODE_ENV` was not production | Use `npm start` (sets it), or set `NODE_ENV=production` |
| Login works but signs out after restart | `SESSION_SECRET` unset | Set a fixed secret in environment variables |
| Uploads fail with 503 | Filesystem not writable | Point `MEDIA_DIR` to a writable path |
| `EADDRINUSE` | Another process owns the port | Set `PORT` to a free port |
| Map tiles/routing fail | Outbound HTTPS blocked | Allow `tile.openstreetmap.org`, `nominatim.openstreetmap.org`, `router.project-osrm.org` |
| AI returns 503 | `GEMINI_API_KEY` missing | Add the key; reports can still be submitted without AI |
| `ENOSPC` during build | Disk full | Clear `npm cache clean --force`, `dist/`, `node_modules/.vite` |

## Static-only hosts (Vercel/Netlify frontend-only)

This project **cannot** be deployed as a static site alone: `/api/*` endpoints
(auth, maps, media, AI) require the Express server. Deploy the server as a
container or Node service, then point your frontend to it, or deploy the whole
repo to a Node-capable platform.

## Data notes

- Demo accounts are seeded in memory on each server start:
  - Citizen: `ananya.rao@bengaluru.demo` / `Citizen@2026`
  - Agent: `rajesh.kumar@bbmp.gov.demo` / `Officer@2026` (staff `BBMP-ENG-409`)
  - Admin: `admin@nagarakshak.demo` / `Admin@2026`
- Submitted reports are persisted to `DATA_DIR/reports.json` (last 500).
- Evidence images are written to `MEDIA_DIR` and served from `/api/media/:id`.
