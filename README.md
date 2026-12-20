# Reelhouse — Movie Streaming PWA

Production-ready online movie streaming platform built with **Next.js 16 (App Router)**, **`@videojs/react` v10**, **shadcn/ui-inspired components**, **Google Drive streaming proxy**, **MongoDB Atlas** persistence, and full **Progressive Web App (PWA)** support.

## Features

### User Panel (`/`)
- Curated obsidian cinema catalog with full-bleed hero showcase, genre filter rail, search (`/` shortcut), and sorting.
- Dedicated **Watch Page** (`/watch/[id]`) powered by **`@videojs/react`** (`VideoPlayer`, `VideoSkin`, `Video`) with Range-request seeking, resume playback progress tracking, and a one-click **Drive Embed Player** fallback toggle for rate-limited Google Drive files.
- Personal **Watchlist** (`/watchlist`) and **Continue Watching** rail synced to SQLite.
- Installable **Progressive Web App** (manifest, maskable icons, service worker, offline fallback page `/offline`, and in-app **Install App** trigger).

### Admin Panel (`/admin`)
- Protected role-based Admin Studio with dedicated sidebar layout.
- Add, edit, publish/unpublish, feature, and delete movies with live poster preview.
- **Google Drive Link Parser & Live Verifier** (`POST /api/admin/drive/inspect`): accepts `/file/d/.../view`, `/preview`, `?id=...`, raw file IDs, or direct HTTPS MP4 URLs, checks stream reachability, reports file size, and auto-fills thumbnails.
- Overview KPI dashboard, source mix breakdown, registered users table, and Drive/PWA guide.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Default Seeded Accounts
- **Admin:** `admin@reelhouse.local` / `Admin@1234`
- **Viewer:** `viewer@reelhouse.local` / `Viewer@1234`

> Change these via `ADMIN_EMAIL` / `ADMIN_PASSWORD` and set a strong `AUTH_SECRET` before deploying to production.

## Production Environment Variables

```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/reelhouse
MONGODB_DB=reelhouse
AUTH_SECRET=replace-with-a-48-char-random-secret
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=replace-with-strong-password
GOOGLE_DRIVE_API_KEY=optional-drive-v3-api-key
```

## Production Build

```bash
npm run build
npm start
```
