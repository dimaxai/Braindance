import { spawnSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { analyzeInk } from '../src/film-score.js';

export function decode(file) {
  const res = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', file, '-map', '0:a:0', '-ac', '1', '-ar', '22050', '-f', 'f32le', 'pipe:1'],
    { maxBuffer: 512 * 1024 * 1024 },
  );
  if (res.error || res.status !== 0) throw res.error || Error(res.stderr.toString());
  const bytes = new Uint8Array(res.stdout);
  return new Float32Array(bytes.buffer);
}
if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const [file, out] = process.argv.slice(2);
  if (!file || !out) throw Error('Usage: node scripts/score.mjs track.mp3 score.json');
  await writeFile(out, JSON.stringify(await analyzeInk(decode(file), 22050)));
}
