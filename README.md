# FERRO // TELEMETRY — Multi-Genre Instagram Beat Visualizer

A zero-editing, browser-based **60 FPS** audio visualizer built for music producers who want to drop a beat fragment and export ready-to-post **Instagram Reels (`9:16`)**, **Feed (`4:5`)**, or **Square (`1:1`)** videos with muxed audio directly from the browser.

**Live Web App (GitHub Pages):** `https://jhince.github.io/IG-Visualizer/`

---

## Features

- **6 Genres × 6 Visualizers (36 Total Rigs)** powered by **12 GPU WebGL2 shaders** + high-DPI 2D/3D kinetic engines:
  1. **INDUSTRIAL // BRUTALIST** — `FERRO // REACTOR`, `TURBINE // FORGE`, `SONAR // TERRAIN`, `MONOLITH // CRUSH`, `FORGE // PRESS`, `BUNKER // RADAR`
  2. **XENO // RAGE & EXPERIMENTAL** — `TESSERACT // 4D`, `MYCELIUM // BIO`, `ATTRACTOR // GRAV`, `CORTEX // GLYPH`, `PRISM // SHARD`, `ECLIPSE // RIFT`
  3. **TRAP // DRILL & 808 BASS** — `SLIDE // 808 ROAD`, `CHROME // SUB CONE`, `RATCHET // HAT GRID`, `DRILL // BLADE RIG`, `PHONK // CRT DRIFT`, `VAULT // STACK WALL`
  4. **TECHNO // RAVE & ACID** — `ACID // 303 LIQUID`, `WAREHOUSE // LASER`, `CONDUIT // TUNNEL`, `MODULAR // PATCH`, `MOIRE // POLAR`, `LOOM // MANDALA`
  5. **DNB // BREAKBEAT & HALFTIME** — `NEURO // FIELD`, `AMEN // SLICER`, `VELOCITY // WARP`, `FIBER // TWIN DATA`, `MERCURY // LIQUID`, `BREAKCORE // SHARD`
  6. **AMBIENT // LO-FI & CINEMATIC** — `HORIZON // OUTRUN`, `REEL // ANALOG TAPE`, `NEBULA // DRIFT`, `SILK // RIBBONS`, `SOLAR // CORONA`, `NOCTURNE // RAIN`
- **Brickwall & Sub-Heavy 6-Stem Audio Recognition**:
  - 4096-point FFT with **AGC Clip-Safe** adaptive contrast so ultra-loud, clipped, high-sub beats never saturate into a flat pulse.
  - Real-time separation & tracking of **808 Sub Pitch (Hz)**, **Kick Flux**, **Trap Claps/Snares**, **Tonal Lead Synth Melody (Hz)**, **Hi-Hat Ratchet Rolls**, and **Clipping Chaos (%)**.
- **Zero-Editing Instagram Workflow**:
  - **Full-Window Drag & Drop** (`.wav`, `.mp3`, `.flac`, `.ogg`, `.m4a`).
  - **`⚡ AUTO-DROP`**: Automatically scans your beat and locks the `IN → OUT` fragment brackets onto the hardest drop.
  - **Interactive Waveform Trimmer**: Drag `IN` / `OUT` handles or slide the 15s / 30s / 60s window across the track.
  - **Instagram Safe-Zone Guide**: Preview-only overlay showing where Reels icons and captions sit (never baked into the export).
  - **Baked Producer Overlay**: Track title, `@handle`, BPM, key/tag, optional cover art/logo badge, and auto-saved producer profile (`localStorage`).
  - **One-Click 1080p / 720p 60fps Video Export**: Muxes canvas video + Web Audio directly to **MP4 (H.264)** (with WebM VP9 fallback).
- **10 Color Palettes**, **★ Favorites**, **`🎲 RANDOM` Combo Generator**, **Auto-Tune per Genre**, and **Focus / Theater Mode (`F`)**.

---

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `1` – `6` | Switch Visualizer in active Genre |
| `[` / `]` | Previous / Next Genre |
| `P` | Cycle Color Palette |
| `F` | Toggle Focus / Theater Mode |
| `R` | Jump to Fragment Start (`IN`) |

---

## Running Locally

Zero dependencies and no build step required:

- **Windows:** Double-click `LAUNCH_VISUALIZER.bat`
- **Any OS (Node.js):**
  ```bash
  node server.js
  ```
  Then open `http://127.0.0.1:4173`.
