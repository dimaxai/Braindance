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
