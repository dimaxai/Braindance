// Fixed-frame offline export. Audio and geometry share time zero, independently
// of playback speed, device refresh rate or FFmpeg backpressure.
import { spawn } from 'node:child_process';
import { readFile, rename, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, join, basename } from 'node:path';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { analyzeInk } from '../src/film-score.js';
import { makeCuts } from '../src/film-cuts.js';
import { procedural } from '../src/line-film.js';
import { OPENING_END, FOREST_EYE_END, UNDERSTORY_END, openingCuts, openingIds } from '../src/opening-shot.js';
import { InkRenderer, prepareArt, prepareScore } from '../src/ink.js';
import { decode } from './score.mjs';
import { FINALE_END } from '../src/finale.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const original = join(root, 'Shatter the Silence (1).mp3');
const args = process.argv.slice(2);
const finale=args.includes('--finale');
if(finale)args.splice(args.indexOf('--finale'),1);
const understory=args.includes('--understory');
if(understory)args.splice(args.indexOf('--understory'),1);
const forestEye=args.includes('--forest-eye');
if(forestEye)args.splice(args.indexOf('--forest-eye'),1);
const openingFlag = args.indexOf('--opening');
const opening = openingFlag >= 0 || forestEye || understory || finale;
if (openingFlag >= 0) args.splice(openingFlag, 1);
const fromFlag = args.indexOf('--range');
const range = fromFlag < 0 ? [] : args.splice(fromFlag, 3).slice(1).map(Number);
const [out, audio = original] = args;
if (!out || args.length > 2 || (fromFlag >= 0 && range.length !== 2))
  throw Error('Usage: node scripts/render-film.mjs output.mp4 [audio-file] [--opening|--forest-eye|--understory|--finale] [--range start end]');
const bundled = resolve(audio) === resolve(original);
if (opening && !bundled) throw Error('The storyboard opening uses the supplied Shatter the Silence recording.');
const score = prepareScore(
  bundled
    ? JSON.parse(await readFile(join(root, 'film/shatter-score.json')))
    : await analyzeInk(decode(audio), 22050),
);
if (opening) score.duration = finale ? FINALE_END : understory ? UNDERSTORY_END : forestEye ? FOREST_EYE_END : OPENING_END;
const cuts = opening ? openingCuts(forestEye,understory||finale) : makeCuts(score, bundled),
  art = new Map();
for (const id of new Set(cuts.map((c) => c.id).filter((id) => !procedural.has(id) && !openingIds.has(id))))
  art.set(id, prepareArt(JSON.parse(await readFile(join(root, 'groove-art', id + '.json')))));
const [start = 0, end = score.duration] = range;
if (!(start >= 0 && end > start && end <= score.duration))
  throw Error('Range must satisfy 0 ≤ start < end ≤ track duration');
const duration = end - start;
const w = Number(process.env.BD_WIDTH) || (process.env.BD_COMPACT ? 640 : 960),
  h = w * 3 / 4,
  fps = 25,
  renderer = new InkRenderer(w, h),
  count = Math.ceil(duration * fps);
const temp = join(dirname(out), '.' + basename(out) + '.' + randomUUID() + '.mp4');
const ff = spawn(
  'ffmpeg',
  [
    '-v',
    'error',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    w + 'x' + h,
    '-r',
    String(fps),
    '-i',
    'pipe:0',
    '-ss',
    String(start),
    '-i',
    audio,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-threads',
    '3',
    '-crf',
    process.env.BD_CRF || (process.env.BD_COMPACT ? '25' : '20'),
    '-maxrate',
    process.env.BD_RATE || (process.env.BD_COMPACT ? '1550k' : '5500k'),
    '-bufsize',
    process.env.BD_BUFFER || (process.env.BD_COMPACT ? '2350k' : '8500k'),
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    process.env.BD_AUDIO || '192k',
    '-t',
    String(duration),
    '-movflags',
    '+faststart',
    temp,
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
);
const finished = once(ff, 'close');
finished.catch(() => {});
ff.stdin.on('error', () => {});
try {
  for (let i = 0; i < count; i++) {
    const frame = renderer.frame(art, score, cuts, start + i / fps);
    // Wait for the pipe to consume this frame before reusing its storage.
    await new Promise((ok, fail) =>
      ff.stdin.write(Buffer.from(frame.buffer), (err) => (err ? fail(err) : ok())),
    );
    if (i % (fps * 30) === 0)
      process.stderr.write(Math.round(i / fps) + ' / ' + Math.round(duration) + ' s\n');
  }
  ff.stdin.end();
  const [code] = await finished;
  if (code !== 0) throw Error('FFmpeg exited with ' + code);
  await rename(temp, out);
} catch (error) {
  ff.kill();
  await unlink(temp).catch(() => {});
  throw error;
}
