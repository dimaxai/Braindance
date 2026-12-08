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
import { InkRenderer, prepareArt, prepareScore } from '../src/ink.js';
import { decode } from './score.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const original = join(root, 'Shatter the Silence (1).mp3');
const [out, audio = original] = process.argv.slice(2);
if (!out) throw Error('Usage: node scripts/render-film.mjs output.mp4 [audio-file]');
const bundled = resolve(audio) === resolve(original);
const score = prepareScore(
  bundled
    ? JSON.parse(await readFile(join(root, 'film/shatter-score.json')))
    : await analyzeInk(decode(audio), 22050),
);
const cuts = makeCuts(score, bundled),
  art = new Map();
for (const id of new Set(cuts.map((c) => c.id)))
  art.set(id, prepareArt(JSON.parse(await readFile(join(root, 'groove-art', id + '.json')))));
const w = 960,
  h = 720,
  fps = 25,
  renderer = new InkRenderer(w, h),
  count = Math.ceil(score.duration * fps);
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
    '20',
    '-maxrate',
    '5500k',
    '-bufsize',
    '8500k',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-t',
    String(score.duration),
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
    const frame = renderer.frame(art, score, cuts, i / fps);
    // Wait for the pipe to consume this frame before reusing its storage.
    await new Promise((ok, fail) =>
      ff.stdin.write(Buffer.from(frame.buffer), (err) => (err ? fail(err) : ok())),
    );
    if (i % (fps * 30) === 0)
      process.stderr.write(Math.round(i / fps) + ' / ' + Math.round(score.duration) + ' s\n');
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
