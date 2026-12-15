# FERRO // TELEMETRY v3.0 — Multi-Genre Producer Visualizer Studio

A zero-editing, browser-based **60 FPS** music video & audio visualizer studio built for producers who want to drop a beat and export ready-to-post **Instagram Reels (`9:16`)**, **TikTok**, **YouTube Shorts**, **Spotify Canvas (`8s`)**, **YouTube Type Beats (`16:9`)**, **Feed (`4:5`)**, or **Square (`1:1`)** videos directly from the browser.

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
- **Auto-Director & Timeline Cues**: Automatically switches visualizers & palettes right on the beat drop with beat-synced Transition FX (*Glitch Tear*, *Whiteout Flash*, *Zoom Punch*, *CRT Collapse*), pre-drop kinetic text callouts, and up to 4 custom `+ CUE` pins on the waveform.
- **Dual-Rig DNA Mixer & Cover-Art / Video Reactor**: Mix any GPU shader backdrop with any primary rig + Layer B overlay rig, upload audio-reactive cover art or looping `.mp4` videos (as a warped backdrop or floating 3D metallic slab), and extract matching custom palettes directly from your artwork.
- **Live SP-404 Visual FX Pads (`Q W E A S D`)**: Perform **Invert Strobe**, **Frame Stutter**, **Hyper-Zoom**, **VHS Crush**, **Kaleido Mirror**, and **Blackout Scope** live — with optional `● REC` timeline automation baked into your export.
- **Deterministic 60.00 FPS Fast MP4 Export (WebCodecs + self-hosted `mp4-muxer`)**: Zero dropped frames, native H.264 + AAC `.mp4` output for Instagram/TikTok/YouTube, plus optional seamless loop micro-fades (with automatic Live Recorder fallback).
- **Brickwall & Sub-Heavy 6-Stem Audio Recognition**: 4096-pt FFT with **AGC Clip-Safe** tracking **808 Sub Pitch (Hz)**, **Kick Flux**, **Trap Claps/Snares**, **Tonal Lead Melody (Hz)**, **Hi-Hat Rolls**, and **Clipping Chaos (%)**.
- **Live DAW / Mic Input (`🎙 LIVE DAW`)**: Route audio straight out of FL Studio / Ableton / audio interfaces for live visuals, OBS, or streaming.
- **Multi-Platform Ready**: `9:16 Reels`, `Spotify Canvas (8s)`, `16:9 YouTube`, `4:5 Feed`, `1:1 Square`, IG/TikTok/Shorts safe-zone guides, 4 typography presets, Rig Search, Custom Palette Forge, 1-click Shareable Preset URLs (`🔗 SHARE`), responsive mobile layout, and installable PWA.

---

## Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Pause |
| `1` – `6` | Switch Visualizer in active Genre |
| `[` / `]` | Previous / Next Genre |
| `Q W E A S D` | Hold Live SP-404 Visual FX Pads |
| `P` | Cycle Color Palette |
| `F` | Toggle Focus / Theater Mode |
| `R` | Jump to Fragment Start (`IN`) |

---

## Running Locally

Zero npm dependencies and no build step required:

- **Windows:** Double-click `LAUNCH_VISUALIZER.bat`
- **Any OS (Node.js):**
  ```bash
  node server.js
  ```
  Then open `http://127.0.0.1:4173`.
