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

## v0.3 — Image-to-Lines
Import PNG/JPEG/WebP or browser-decodable SVG. Raster thresholding and Zhang-Suen thinning extract centerline paths; image aspect ratio is preserved. Choose inverted polarity for black-on-white drawings. Imported artwork is assigned to the current timeline section and appears in scene selectors. Morphing matches nearby strokes instead of fixed-index padding. Limits: 640px raster resolution, up to 700 longest paths, temporary in-memory artwork, no AI API or native SVG parsing. Mobile performance not yet verified.

## v0.4 — Storyboard
After audio analysis, create an editable narrative draft with one prompt per section. Copy prompts to an external image generator and import the results directly into each marker, or supply your own HTTPS generation proxy. Proxy contract: POST JSON `{prompt,time}`; return raw image bytes with an `image/*` Content-Type and appropriate CORS headers. Keep provider credentials on the proxy, never in the browser or repository. Batch generation is sequential and may incur provider costs. Prompt planning is rule-based, not an LLM; no hosted proxy or provider credentials are included. Imported images remain in memory. Browser integration is not yet tested.


### Cinematic worlds
Nine procedural vector environments plus the semantic eye. Automatic shot planning pairs the eye with a sustained perspective tunnel, both at detected drops and at periodic phrase boundaries. Tunnel travel is integrated from the audio feature envelope and deterministic on seek. Musical lanes are spectral estimates rather than separated stems. The demo MP3 is stored in the repository root.


### Aperture — AI-directed vector sequence
Open `aperture.html` (also linked from the main demo). A standalone 19-second scene with four generated artwork keyframes traced to vector shapes, region-based eyelid/gaze animation and depth-layered optic flow. It uses the 2:31–2:50 excerpt of Shatter the Silence and precomputed spectral feature envelopes. No raster images are used by the renderer. The transition uses vector masks and compositing, not a fully general semantic morph model. Tested in headless Chromium; mobile performance is unverified.
