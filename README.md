# Braindance

Sound-driven white-ink animation engine. Local audio analysis, procedural scenes and line morphing.

## Full-length player

### Line film: Shatter the Silence

The bundled 4:49 track has a directed edit: footprints, a run into the forest, falling trees,
the original procedural eye, the dive through its pupil and a chainsaw that cuts across the frame on the dense section.
Jump to `#t=145.6` for the main eye sequence or use **К дропу** for its payoff at 2:39.
The shot timings follow the score; the renderer draws and moves white strokes at playback time.
Bass drives the stride and tunnel momentum, and the saw cuts on selected measured attacks.
Earlier engraved scenes still appear between story sequences. ASCII mode is not included in this branch.
The previous storyboard and drawing importer are available at `studio.html`.

Use **Свой трек** to analyze a local audio file and generate a new cut from the same artwork. The supplied song has a curated edit. Uploaded tracks use automatic shot selection. The analysis measures low-, mid- and high-band attacks plus sustained energy from the mix. It runs locally. **Сохранить видео** records the song from its start with sound when the browser supports MediaRecorder and canvas capture. Keep the tab visible. The browser chooses a supported MP4 or WebM codec.

For a reproducible 960 × 720, 25 fps H.264/AAC export, install Node and FFmpeg and run from the project root:

```sh
node scripts/render-film.mjs clip.mp4
node scripts/render-film.mjs my-clip.mp4 my-track.wav
node scripts/render-film.mjs eye-drop.mp4 --range 145.6 177.4
BD_COMPACT=1 node scripts/render-film.mjs phone.mp4
```

The default export is 960 × 720; `BD_COMPACT=1` uses 640 × 480 and a lower bitrate.
The offline exporter and browser use the same score, cuts and stroke renderer. Run renderer tests with `node --test tests/*.test.mjs`. To rebuild the bundled score after editing the recording:

```sh
node scripts/score.mjs "Shatter the Silence (1).mp3" film/shatter-score.json
```

### Opening study (0:00–0:42)

The 30-second forest study keeps one trail and one camera through 0:12. At 0:24
the camera pulls back as roots stay put and paired trunks meet along a ridge.
The 42-second study unfolds the gable into the eye from the Pages build (eb06d5e), then continues into the existing circular tunnel.
The 86-second story preview goes from the pupil rings into a giant mushroom, then unfolds the cap into a ship. The hero forms out of the stem, is lifted aboard, and the exam-to-implant sequence leads to the eye beams at 1:13. The beams fold into a wireframe city, where the camera rides the street rails toward a chip-shaped relay at 1:26.
The ink cut locks the first 12 seconds. The tree drop, roof, etched eye, symmetric mushroom and rotating actor are continuous visual transformations. The figure is projected from a depth-sorted mesh. The hatch opens into moving apertures and the cell gallery; there is no surgical scene. On the breakdown, the camera punches in as the grid breaks, then pulls back for the flock and wing motif. The full edit uses the whole supplied recording. Short render flags remain available for the same timeline.

```sh
BD_COMPACT=1 BD_RATE=760k BD_BUFFER=940k node scripts/render-film.mjs opening-eye.mp4 --forest-eye
BD_COMPACT=1 BD_RATE=670k BD_BUFFER=980k node scripts/render-film.mjs understory.mp4 --understory
BD_COMPACT=1 BD_WIDTH=768 BD_RATE=430k BD_BUFFER=860k BD_AUDIO=112k node scripts/render-film.mjs Shatter-the-Silence-Ink-Cut.mp4 --finale
BD_COMPACT=1 node scripts/render-film.mjs opening-30s.mp4 --opening
```

For the portable two-pass export with extra bitrate around the eye and the drops: `bash scripts/export-chat.sh`.

## Run
Open index.html through a static HTTP server (`python -m http.server 8000`) or use `npm install` and `npm run dev`.

## Earlier storyboard engine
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


### Groove 003 — musical line choreography
`groove.html` is a 24-second test using the original uploaded MP3 (151–175 s). Offline spectral onset estimates provide four event lanes; they are not isolated instrument stems. Seven shots use the original vector artwork and only Aperture's fourth keyframe for the tunnel. All eight original illustrations are included in `groove-art/` for reuse. Scene-specific region transforms, attack/release envelopes, and short music-aligned spatial transitions replace uniform oscillation. The shot timings are curated for this excerpt, not a universal automatic music video generator. Geometry/feature math was tested, mobile visual performance has not been verified.
