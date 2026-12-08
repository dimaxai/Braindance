# Braindance

Sound-driven white-ink animation engine. Local audio analysis, procedural scenes and line morphing.

## Run
Open index.html through a static HTTP server (`python -m http.server 8000`) or use `npm install` and `npm run dev`.

## Architecture
- `src/audio.js`: audio analysis
- `src/scenes.js`: normalized scene geometry
- `src/morph.js`: path resampling and interpolation
- `src/director.js`: musical scene transitions
- `src/renderer.js`: canvas rendering
- `src/main.js`: application controls

Procedural MVP; instrument separation, AI-generated artwork, custom SVG keyframes and video export are not yet implemented.

## v0.2 — Offline timeline
Upload a track to decode and analyze it locally. FFT spectral flux estimates onsets; autocorrelation estimates tempo; two-sided spectral novelty proposes section boundaries. Edit marker times, assign procedural scenes, seek, add/delete markers and export timeline JSON. Automatic playback follows the edited timeline. Estimates are heuristic, not instrument recognition or a verified beat grid. No server upload.

New modules: `src/analyzer.js` (offline analysis), `src/timeline.js` (timeline UI and deterministic scene state).
