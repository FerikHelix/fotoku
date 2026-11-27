# Fotoku

A local photo booth for events. A laptop runs the server and the camera, a TV shows the customer booth, and an operator uses a phone on the same Wi-Fi to watch sessions and send photos.

Nothing goes to the cloud. Photos are saved on the laptop and in the browser. Delivery to customers is manual, through WhatsApp click-to-chat links and QR codes.

---

## Tech stack

| Area | Technology |
|---|---|
| Pages | Astro **5.18.2** (static build) |
| UI | React **19.2.8** islands, `lucide-react` icons, `canvas-confetti` |
| Styling | Tailwind CSS **3.4.19** through `@astrojs/tailwind` |
| Language | TypeScript **5.9.3** for the app, plain Node.js ESM for the server |
| Local server | `server.js`: Node `http` module plus `ws` **8.21.3** for WebSockets |
| Photo work | HTML5 Canvas (`PhotoComposer.ts`), `getUserMedia` for the camera |
| ZIP export and import | JSZip **3.10.1** |
| QR codes | `qrcode` **1.5.4** |
| Storage | Laptop filesystem (`fotoku-data/`), browser IndexedDB and `localStorage` |

Versions are the ones locked in `package-lock.json`.

---

## Prerequisites

- Node.js and npm. No version is pinned in the repo.
- A webcam or USB camera on the laptop.
- A phone or tablet on the **same Wi-Fi or LAN** as the laptop.
- Optional: a TV or second monitor connected to the laptop by HDMI.

---

## Getting started

```bash
# 1. Install packages
npm install

# 2. Build the pages into dist/
npm run build

# 3. Start the local server (HTTP on 4321, WebSocket on 4322)
npm start
```

The terminal then prints the LAN URL, the booth URL, the admin URL and a **6-digit pairing code**.

Then:

1. On the laptop, open `http://localhost:4321/booth`. Drag the window to the TV and press `F` for full screen.
2. On the phone, open `http://<laptop-LAN-IP>:4321/admin` and enter the pairing code.

> ⚠️ Open the booth on the laptop through `localhost`. Browsers only allow camera access on `localhost` or HTTPS, so the booth will not get a camera through `http://<LAN-IP>`.

---

## Configuration

There are no environment variables. Ports and folders are constants in `server.js`.

| Setting | Where it comes from | Used for |
|---|---|---|
| `HTTP_PORT` = `4321` | Constant in `server.js` | Pages and the HTTP API |
| `WS_PORT` = `4322` | Constant in `server.js` and in `src/lib/network/use*Socket.ts` | Live link between booth and admin |
| Pairing code | Random 6 digits, made at each server start | Admin phones must send it to join |
| LAN IP | First private IPv4 address found on the laptop | URLs printed at start and written to `pairing-info.json` |
| Booth settings | Admin **Settings** page, saved in `localStorage` | Photos per session (1 to 5, default 3), countdown (3, 5 or 10 s), auto reset (5, 10, 15, 30 s or never), default style, output mode (`digital` or `strip`), event title |
| Operator WhatsApp number and message template | Admin **Settings** page, saved in `localStorage` | The click-to-chat links and QR codes. Numbers that start with `0` get the `62` country code. |

---

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Build the pages into `dist/` |
| `npm start` | Run `server.js`: serve `dist/`, the API and the WebSocket server |
| `npm run server`, `npm run preview`, `npm run dev:booth` | Same as `npm start` |
| `npm run dev` | Astro dev server with `--host`. Pages only: no API, no WebSocket, no file saving. |
| `npm run astro -- <args>` | Run the Astro CLI directly |

There are no tests. The project checks itself only by building.

---

## Project structure

```text
server.js                  # The real server: static files, /api routes, WebSocket bridge
serve.js                   # Old helper that runs astro preview on 127.0.0.1 (not used by any script)
public/
├── backgrounds/           # bg-1 to bg-5 SVG backdrops
├── frames/                # frame-1 to frame-4 SVG frame overlays
└── pairing-info.json      # Rewritten by server.js on every start
src/
├── pages/
│   ├── index.astro                 # Start page with "Enter booth" and "Admin"
│   ├── booth.astro                 # Customer booth
│   └── admin/                      # Dashboard, sessions list, session detail, settings
├── components/
│   ├── booth/                      # Booth screens: attract, welcome, camera, style picker, result, completion
│   ├── admin/                      # Admin screens: dashboard, pairing, sessions, event, network, settings
│   └── ...                         # Older single-page UI (PhotoBooth, OperatorConsole, views/). Not used by any page.
├── lib/
│   ├── camera/                     # CameraSource interface, WebcamCamera, DSLRCamera stub
│   ├── photo/                      # PhotoComposer (canvas layers, filters, strips), thumbnails
│   ├── network/                    # Booth and admin WebSocket hooks, photo upload to the server
│   ├── storage/                    # IndexedDB, sessions, photos, events, backup and restore
│   ├── settings/boothSettings.ts   # Booth settings in localStorage
│   ├── whatsapp/whatsapp.ts        # wa.me links and QR codes
│   ├── audio/shutterSound.ts       # Countdown beeps and shutter sound
│   └── diagnostics/logger.ts       # Diagnostic log kept in localStorage
├── server/                         # Shared WebSocket message types (types.ts). server.ts here is an unused TypeScript copy.
├── data/assets.ts                  # Backgrounds, frames and style presets
└── styles/global.css
OPERATOR_GUIDE.md          # Checklist for before, during and after an event
TROUBLESHOOTING.md         # Fixes for camera, Wi-Fi, port, backup and storage problems
AGENTS.md                  # Rules for AI coding agents
```

---

## How it works

### Device roles

| Device | URL | Role |
|---|---|---|
| Laptop | `npm start` | Runs the server, stores photo files, hosts the camera |
| Laptop browser on the TV | `http://localhost:4321/booth` | Customer booth |
| Operator phone | `http://<LAN-IP>:4321/admin` | Live status, sessions, downloads, WhatsApp, settings |

### Booth flow

1. **Attract screen.** The customer taps start, or presses `Space` or `Enter`.
2. **Welcome.** The customer types a name (optional, default `Guest`). The booth creates a session with a code like `FK-7A29`.
3. **Style.** The customer picks a style preset (frame, background and filter).
4. **Capture.** A countdown runs, then the camera takes a frame. `Space` also shoots. A lock stops double captures from repeated taps or key repeat.
5. **Review.** `PhotoComposer` draws the photo at 1600 × 1200 in three layers: background, camera image, frame. The customer keeps it or retakes it (`Escape` retakes).
6. **Save.** The photo is saved to IndexedDB first. Then it is uploaded to the server with a thumbnail, and the admin is told about it. If a step fails, the error goes to the diagnostic log and the booth still moves on, so the booth keeps working when the server is down.
7. **Repeat** until the session has its number of photos.
8. **Completion.** The booth shows a WhatsApp QR code. Scanning it opens a chat to the operator with the session code filled in. After the auto-reset time, the booth goes back to the attract screen.

Booth keys: `Space` shoot or start, `Enter` start, `Escape` cancel countdown or retake, `F` full screen.

### Admin flow

1. The admin page opens a WebSocket to port 4322 and sends `REGISTER` with the pairing code. A `?code=` query in the URL fills the code in.
2. The server answers with the current state: booth status, camera state, active session, connected devices.
3. While the booth works, the admin sees each new photo live.
4. The operator can **reset the booth**, start and end an **event**, open a session, download photos or a ZIP, build a 2x6 strip, open WhatsApp, and mark a session as sent.

### Style presets

Defined in `src/data/assets.ts`: Classic Film, Instant, Vintage, Mono B&W, Luxury Gold, Cyber Neon and Borderless. Filters are `original`, `warm`, `vintage`, `bw` and `soft`.

### Pages

| Route | Page |
|---|---|
| `/` | Start page |
| `/booth` | Customer booth |
| `/admin` | Dashboard: pairing, health, event, active session, recent sessions |
| `/admin/sessions` | Session history with search |
| `/admin/sessions/<id or code>` | Session detail. The server maps any id to the built `admin/sessions/view/` page, and the page reads the id from the URL. |
| `/admin/settings` | Booth settings, WhatsApp settings, network info, storage, backup, restore, data clean-up, diagnostic log |

### HTTP API (`server.js`)

| Method and path | What it does |
|---|---|
| `POST /api/photos` | Save a photo. JSON body with `photoId`, `sessionId`, `sessionCode`, `index`, `width`, `height`, `filename`, `originalBase64`, `thumbBase64`. Limit 25 MB. |
| `GET /api/photos/:photoId` | Full-size PNG |
| `GET /api/photos/:photoId/thumb` | Thumbnail (about 320 px) |
| `GET /api/sessions` | Active session and all stored sessions |
| `GET /api/sessions/:idOrCode` | One session, by id or by code |
| `GET /api/system` | Current booth state |
| Any other `GET` | Static file from `dist/`, with `index.html` as fallback |

### WebSocket messages (port 4322)

Types are in `src/server/types.ts`. Messages over 2 MB are rejected.

| Message | From | Meaning |
|---|---|---|
| `REGISTER` | Booth or admin | Join. Admins must send the pairing code. |
| `REQUEST_STATE` | Any paired client | Ask for the current state |
| `BOOTH_UPDATE` | Booth | Status, camera state or active session changed |
| `SESSION_CREATED`, `SESSION_UPDATED`, `SESSION_COMPLETED` | Booth | Session life cycle |
| `PHOTO_CAPTURED` | Booth | A new photo exists |
| `RESET_BOOTH` | Admin | Send the booth back to the attract screen |
| `STATE_BROADCAST`, `SERVER_STATE`, `REGISTER_RESULT`, `ERROR` | Server | Replies and state pushes |

The server pings every client every 15 seconds and drops clients that don't answer. Clients reconnect on their own after 3 seconds.

---

## Data

### On the laptop (written by `server.js`)

```text
fotoku-data/
├── photos-index.json            # photoId -> file paths, session id and code
└── sessions/YYYY/MM/DD/<SESSION-CODE>/
    ├── photo-01.png             # Full size, 1600 x 1200
    ├── photo-01-thumb.webp      # Thumbnail, about 320 px (JPEG data, see Known issues)
    └── session.json             # Session manifest with photo list
storage/
├── photos/                      # Old flat copy of every photo (still written)
└── sessions.json                # Old session list (still written, read by /api/sessions)
```

`storage/photos/` is in `.gitignore`. `fotoku-data/` and `storage/sessions.json` are not, so don't commit them by mistake.

### In the browser

| Store | Content |
|---|---|
| IndexedDB `fotoku_db`, store `sessions` | Sessions (`id`, `code`, `customerName`, `status`, photo count, dates). Indexes on `createdAt`, `status`, `customerName`. |
| IndexedDB `fotoku_db`, store `photos` | Photo blobs and metadata, indexed by `sessionId` and `createdAt` |
| IndexedDB `fotoku_db`, store `settings` | Key-value settings |
| `localStorage` | `fotoku_booth_settings`, `fotoku_user_preferences`, `fotoku_active_session_id`, `fotoku_active_event`, `fotoku_events_history`, `fotoku_last_backup_time`, `fotoku_diagnostic_logs`, `fotoku_wa_message_template`, `fotoku_operator_wa_number`, `fotoku_admin_pair_code` |

Session status values: `waiting`, `taking_photos`, `completed`, `sent`, `cancelled`.

### Backups

| Export | File name | Content |
|---|---|---|
| Full backup | `fotoku-backup-YYYY-MM-DD.zip` | `manifest.json` (settings, sessions, photo list) and `photos/<id>.png` |
| One session | `fotoku-<CODE>.zip` | That session's photos |
| One event | `<event name>-Fotoku-Backup.zip` | Sessions and photos of the event |

Restore reads a full backup ZIP into IndexedDB. It rejects paths with `../`, `..\` or absolute paths. A session with the same id as an existing one replaces it. Clean-up can delete sessions older than 30, 60, 90 or 180 days, or wipe everything after you type `DELETE`.

---

## Known issues

- **Admin data and settings are per browser.** Booth settings, events, backups, restore and clean-up work on the IndexedDB and `localStorage` of the browser where the admin page is open. A phone does not change the booth laptop's settings or data. Only the session list, session detail and photo files come from the server. To change booth settings, open `/admin/settings` in the booth laptop's browser.
- **Clean-up does not touch the laptop files.** Deleting sessions in the browser leaves `fotoku-data/` and `storage/` on disk.
- **The pairing code changes on every restart.** Phones have to pair again after the server restarts.
- **`npm run dev` is not enough for a real test.** It has no `/api` routes and no WebSocket. Use `npm run build` and `npm start`.
- **Rebuild after code changes.** `server.js` serves `dist/`. If `dist/` is missing, every page returns a 404 that asks you to run `npm run build`.
- **Port conflicts.** If 4321 or 4322 is busy, the server stops at start. Close the other process first.
- **Wi-Fi client isolation.** Some venue networks block devices from seeing each other. Use a phone hotspot for both the laptop and the operator phone.
- **Thumbnails have the wrong file type.** The booth makes JPEG thumbnails, but the server saves them as `.webp` and serves them as `image/webp`. Browsers usually still show them.
- **Photos are written twice.** Every upload goes to `fotoku-data/` and to the old `storage/photos/` folder, which doubles disk use.
- **DSLR is not supported yet.** `DSLRCamera.ts` is a stub that throws. Only webcams and capture cards seen by the browser work.
- **Fonts come from Google Fonts.** Without internet the pages fall back to system fonts.
- `server.js` rewrites `public/pairing-info.json` on every start, so the working tree shows it as changed.
