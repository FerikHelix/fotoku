# Fotoku v1.0.0

> **Take a photo. Make it yours.**  
> *A modern, event-ready, local-first photo booth and operator console.*  
> **Created by FerikHelix**

---

## Overview

**Fotoku** is a privacy-first, 100% local photo booth application running on your laptop over the local network. It is engineered specifically for real events (weddings, birthdays, corporate popups) where reliability, data safety, and simplicity are paramount.

### Core Philosophy: 100% Local-First
- **NO Cloud Databases**: No Supabase, Firebase, PostgreSQL, or MongoDB.
- **NO Cloud Storage**: Photos stay on the local laptop filesystem and IndexedDB.
- **NO Authentication**: Direct local pairing over the private venue Wi-Fi / LAN.
- **NO Paid APIs / WhatsApp API**: WhatsApp delivery is handled via native click-to-chat QR codes and manual operator transmission.
- **Laptop as Source of Truth**: The laptop hosts the booth server, camera, storage, and WebSocket bridge. The TV displays the customer booth, while operator smartphones connect via local Wi-Fi.

---

## Architecture & Device Roles

```
                      VENUE LOCAL WI-FI / LAN
                                 │
                   ┌─────────────┴─────────────┐
                   │                           │
                LAPTOP                 OPERATOR PHONE
          (Primary Server)                 (/admin)
                   │
           ┌───────┴───────┐
           │               │
        /booth         WebSocket
           │           (port 4322)
           ▼               │
     EXTERNAL TV           ▼
  (Customer Booth)    LIVE ADMIN
```

| Role | Device | URL | Description |
| :--- | :--- | :--- | :--- |
| **Server / Host** | Laptop | `http://localhost:4321` | Hosts the local Node.js server, WebSocket bridge, and photo storage filesystem (`fotoku-data/`). |
| **Customer Booth** | Laptop / Connected TV | `http://<LAN-IP>:4321/booth` | Touch-friendly, high-contrast, distraction-free customer booth. Zero technical clutter. |
| **Admin Console** | Smartphone / Tablet | `http://<LAN-IP>:4321/admin` | Mobile-first operator control room with real-time health, live sessions, downloads, and WhatsApp sending. |
| **Session Detail** | Smartphone / Tablet | `http://<LAN-IP>:4321/admin/sessions/[id]` | Per-customer photo review, batch downloads, 2x6 strip generator, and ZIP export. |
| **Settings & Storage** | Operator Device | `http://<LAN-IP>:4321/admin/settings` | Storage dashboard, full backup & restore, safe data pruning, and diagnostic logs. |

---

## File & Photo Data Safety

Photos are stored directly on the laptop filesystem in an organized, predictable directory structure:

```
fotoku-data/
  photos-index.json              # Fast in-memory lookup index
  sessions/
    YYYY/
      MM/
        DD/
          SESSION-CODE/          # e.g., FK-7A29
            photo-01.png         # High-resolution original (1600x1200)
            photo-01-thumb.webp  # Lightweight mobile thumbnail (~320px)
            photo-02.png
            photo-02-thumb.webp
            photo-03.png
            photo-03-thumb.webp
            session.json         # Complete session manifest
```

### Safety Rules:
1. **Never Advance Before Persisting**: The customer booth composes the photo, verifies local persistence to IndexedDB, uploads to the laptop server, and only then advances to the next step.
2. **Graceful Photo Missing Recovery**: If a physical image file is moved or deleted, the admin console displays a graceful `PHOTO FILE MISSING` card instead of crashing.
3. **Double-Capture Mutex**: Physical clicks, rapid touchscreen taps, and repeated keyboard spacebar presses are locked behind a mutex to prevent duplicate frames.

---

## Production Features in v1.0.0

- **Event Mode**: Start, monitor, and end events (e.g., "Wedding ABC") with live session counts, photo counts, and storage metrics.
- **Event-Specific & Full Backup**: Export single sessions (`fotoku-FK-7A29.zip`), active event archives (`Wedding-ABC-Fotoku-Backup.zip`), or full system archives (`fotoku-backup-YYYY-MM-DD.zip`).
- **Safe Import & Traversal Protection**: Complete ZIP validation rejecting directory traversal (`../`, `..\`, absolute paths), with duplicate session safety.
- **Safe Data Deletion**: Prune sessions older than 30, 60, 90, or 180 days with file and byte preview, or wipe all data by typing `DELETE`.
- **Photo Customization**: Built-in data-driven styles (`Classic Film`, `Instant`, `Vintage`, `Mono B&W`, `Luxury Gold`, `Cyber Neon`, `Borderless`) with instant Canvas filters (`original`, `warm`, `vintage`, `bw`, `soft`) and optional subtle event title branding.
- **2x6 Photo Strip Generator**: Instant client-side composition of vertical 2x6 photo strips from captured customer photos.
- **Self-Healing Connectivity**: Automatic WebSocket reconnection with full state synchronization upon reconnect.
- **Camera Recovery**: Automatic recovery when USB cameras are re-plugged via `devicechange` listeners, with a clean customer fallback message.

---

## Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- A modern browser (Chrome, Edge, Safari, Firefox)
- Laptop and smartphone connected to the **same Wi-Fi network**

### Quick Start
```bash
# 1. Install dependencies
npm install

# 2. Build production assets
npm run build

# 3. Launch Fotoku Server
npm run start
```

Upon launching, the terminal will display:
```
══════════════════════════════════════════════════════════
            FOTOKU PHOTO BOOTH SERVER v1.0.0
              Take a photo. Make it yours.
                     by FerikHelix
══════════════════════════════════════════════════════════
  Local (Laptop):  http://localhost:4321
  LAN URL (Wi-Fi): http://192.168.0.173:4321
  Customer Booth:  http://192.168.0.173:4321/booth
  Admin Mobile:    http://192.168.0.173:4321/admin
  PAIRING CODE:    313397
  WebSocket Port:  4322
  Data Directory:  D:\Development\outside_work\fotoku\fotoku-data
══════════════════════════════════════════════════════════
```

---

## Hardware & Deployment Setup

1. **Laptop (Booth Base)**: Place near the booth setup. Connect your webcam or external USB camera.
2. **TV / External Screen**: Connect to laptop via HDMI in extended display mode. Drag a browser window to the TV, navigate to `/booth`, and press `F` for fullscreen.
3. **Operator Phone**: Connect to the same Wi-Fi, open `http://<LAN-IP>:4321/admin`, and enter the 6-digit pairing code shown in the laptop console.

---

## Documentation Links

- **[Operator Guide](file:///d:/Development/outside_work/fotoku/OPERATOR_GUIDE.md)**: Step-by-step checklist for before, during, and after an event.
- **[Troubleshooting Guide](file:///d:/Development/outside_work/fotoku/TROUBLESHOOTING.md)**: Rapid solutions for Wi-Fi, camera, port conflict, and storage issues.

---

## Known Limitations

- Physical tethered DSLRs require a local USB bridge or WebUSB support (roadmap stub ready in `DSLRCamera.ts`).
- Printing requires standard OS print dialogs; direct driver-level ESC/POS or thermal printer SDK integration is not included in v1.0.0.

---

## License & Credits

Fotoku is created by **FerikHelix**.  
*Take a photo. Make it yours.*
