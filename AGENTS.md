# AGENTS.md — Agent Developer Guide for Fotoku

This document serves as the operational guide and architectural specification for AI agents working in this repository.

---

## ⚠️ Critical Rule: Testing Policy

> **IMPORTANT**:
> **DO NOT** perform real end-to-end browser automation, run interactive browser subagents, click buttons, or capture browser session screenshots to verify UI functionality.
> The user tests all application interactions, camera feeds, and downloads manually.
> Limit your automated verification to static analysis, linting, and build verification (`npm run build` / `astro check`).

---

## Project Identity & Branding

- **Application Name**: `Fotoku`
- **Creator Credit**: `by FerikHelix`
- **Footer Credit String**: `Fotoku — by FerikHelix`
- **Tagline**: `Take a photo. Make it yours.`
- **Design Philosophy**: Sleek, modern, dark-mode photo booth aesthetic. Never use generic default styling. Use subtle glassmorphism, rounded cards, and smooth micro-animations.

---

## Core Constraints (Local-Only MVP)

1. **Local-Only**:
   - **NO** databases (no SQLite, no PostgreSQL, no MongoDB).
   - **NO** cloud platforms (no Supabase, no Firebase, no AWS, no Google Cloud).
   - **NO** backend servers or API routes (e.g. Express, Fastify, serverless functions).
   - **NO** authentication or login screens.
   - **NO** external image CDNs for core backdrops or frames; all assets must reside locally in `public/`.
2. **Browser Native**:
   - Use `navigator.mediaDevices.getUserMedia()` for webcam streaming.
   - Use HTML5 Canvas API (`PhotoComposer.ts`) for multi-layer image composition.
   - Use `localStorage` exclusively via [`src/lib/storage/preferences.ts`](file:///d:/Development/outside_work/fotoku/src/lib/storage/preferences.ts) with `try...catch` guards.

---

## Architecture & Code Organization

```
src/
├── components/          # React presentation & interactive components
│   ├── CameraPreview.tsx    # 4:3 live viewport, mirror toggle, WYSIWYG frame overlay
│   ├── CameraSelector.tsx   # Device switcher, stream power/restart, DSLR stub button
│   ├── BackgroundSelector.tsx # Grid of local backdrops
│   ├── FrameSelector.tsx    # Frame selector with mini border previews
│   ├── CountdownOverlay.tsx # 3-2-1-📸 pulsing countdown & screen flash
│   ├── PhotoPreview.tsx     # 1600x1200 result screen with confetti & download
│   └── PhotoBooth.tsx       # Master coordinator & keyboard shortcuts
│
├── lib/
│   ├── camera/          # Hardware abstraction layer
│   │   ├── CameraSource.ts  # Interface & CameraSourceType = "webcam" | "dslr"
│   │   ├── WebcamCamera.ts  # MediaDevices getUserMedia, track teardown, snapshot
│   │   └── DSLRCamera.ts    # Architecture stub for tethered cameras
│   │
│   ├── photo/           # Pure HTML5 Canvas composition pipeline
│   │   └── PhotoComposer.ts # Agnostic 3-layer rendering engine
│   │
│   ├── audio/           # Web Audio API sound effects
│   │   └── shutterSound.ts  # Countdown beeps & mechanical shutter click
│   │
│   └── storage/         # Local persistence
│       └── preferences.ts   # Safe localStorage helpers
│
├── data/
│   └── assets.ts        # Data registry for local backdrops and frames
│
├── pages/
│   └── index.astro      # Astro entrypoint with SEO metadata and PhotoBooth island
│
└── styles/
    └── global.css       # Tailwind base styles and theme tokens
```

---

## Architectural Rules for Agents

### 1. Camera Abstraction Layer (`src/lib/camera/`)
- All camera interactions must adhere to the `CameraSource` interface in [`CameraSource.ts`](file:///d:/Development/outside_work/fotoku/src/lib/camera/CameraSource.ts).
- `WebcamCamera` must properly clean up all media tracks on teardown or device switch (`track.stop()`).
- Always catch and map browser `DOMException` error names (`NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`) to friendly user messages.
- The live preview mirror (`-scale-x-100`) is a visual CSS effect only; ensure raw captures can be mirrored independently in `capture(mirror?: boolean)`.

### 2. DSLR Camera Integration Roadmap
- Do not remove or alter the `CameraSourceType` union (`'webcam' | 'dslr'`).
- The UI in [`CameraSelector.tsx`](file:///d:/Development/outside_work/fotoku/src/components/CameraSelector.tsx) contains a disabled button for DSLR with an upcoming badge.
- When implementing physical DSLR support, implement `DSLRCamera` in [`src/lib/camera/DSLRCamera.ts`](file:///d:/Development/outside_work/fotoku/src/lib/camera/DSLRCamera.ts) using the WebUSB API (PTP/MTP protocol) or a local WebSocket bridge (e.g. gphoto2).
- **CRITICAL**: The photo composition engine must **never** be coupled to camera hardware. It must only receive a `Blob` or `HTMLImageElement`.

### 3. Photo Composition Engine (`src/lib/photo/PhotoComposer.ts`)
- The canvas composition order is strictly:
  1. Layer 1: Background (local SVG or color fill)
  2. Layer 2: Camera Image (centered, aspect-ratio preserved, cover crop)
  3. Layer 3: Frame Overlay (local SVG with transparent cutout)
- Canvas dimensions default to 1600 × 1200 (4:3 high-resolution).
- Exports standard PNG Blobs and formats downloads using dynamic timestamps:
  `photo-booth-YYYY-MM-DD-HH-mm-ss.png`.

### 4. Adding New Backgrounds and Frames
- Place new SVG or PNG files in `public/backgrounds/` or `public/frames/`.
- For frames: Ensure the center area is transparent (e.g., using SVG `fill-rule="evenodd"` or border paths) so the camera image remains visible underneath.
- Register new assets in [`src/data/assets.ts`](file:///d:/Development/outside_work/fotoku/src/data/assets.ts).

### 5. Code Quality & TypeScript
- Maintain TypeScript strict mode (`tsconfig.json`).
- Avoid using `any`; type all props, events, and canvas operations properly.
- Keep components focused and reusable.
- When validating changes, run `npm run build` to confirm compilation without errors.
