export const titles = {
  city: 'Бегущий город',
  eye: 'Око',
  tunnel: 'Сквозь зрачок',
  face: 'Течение',
  labyrinth: 'Лабиринт',
  rupture: 'Разлом',
  silence: 'Горизонт',
  weightlessness: 'Невесомость',
  vortex: 'Вихрь',
};

// Edit decisions for the original recording, snapped to measured transients.
// Framing values are scale, focal X and focal Y in the original illustration.
const edit = [
  [0, 'city', 1.64, 0.49, 0.59],
  [6.4, 'city', 1.07, 0.52, 0.45],
  [12.5, 'face', 1.3, 0.72, 0.44],
  [18.7, 'labyrinth', 1.28, 0.39, 0.61],
  [24.6, 'rupture', 1.13, 0.53, 0.5],
  [31, 'city', 1.34, 0.48, 0.55],
  [37.1, 'weightlessness', 1.13, 0.49, 0.44],
  [43.2, 'face', 1.06, 0.56, 0.52],
  [49.1, 'labyrinth', 1.42, 0.61, 0.43],
  [56, 'city', 1.1, 0.5, 0.53],
  [62.9, 'eye', 1.06, 0.49, 0.44],
  [69.5, 'tunnel', 1, 0.5, 0.5],
  [72.9, 'rupture', 1.22, 0.49, 0.51],
  [79.6, 'city', 1.54, 0.51, 0.55],
  [85.9, 'face', 1.13, 0.62, 0.44],
  [92.1, 'labyrinth', 1.24, 0.39, 0.53],
  [98.4, 'rupture', 1.52, 0.4, 0.48],
  [104.5, 'city', 1.16, 0.52, 0.49],
  [111.5, 'silence', 1.24, 0.5, 0.6],
  [123.1, 'weightlessness', 1.35, 0.49, 0.49],
  [135.4, 'face', 1.27, 0.64, 0.44],
  [145.6, 'eye', 1.08, 0.5, 0.43],
  [154.2, 'tunnel', 1, 0.5, 0.5],
  [159.052, 'rupture', 1.12, 0.52, 0.49],
  [162.125, 'city', 1.76, 0.5, 0.59],
  [165.208, 'labyrinth', 1.32, 0.41, 0.58],
  [168.281, 'face', 1.37, 0.71, 0.4],
  [171.893, 'city', 1.13, 0.51, 0.48],
  [177.4, 'rupture', 1.46, 0.53, 0.52],
  [184.6, 'labyrinth', 1.16, 0.48, 0.49],
  [190.7, 'face', 1.49, 0.72, 0.42],
  [197, 'city', 1.24, 0.49, 0.58],
  [203.1, 'weightlessness', 1.23, 0.5, 0.54],
  [209.3, 'vortex', 1.12, 0.48, 0.54],
  [214.8, 'silence', 1.55, 0.5, 0.6],
  [221.6, 'eye', 1.12, 0.5, 0.43],
  [227.3, 'tunnel', 1, 0.5, 0.5],
  [233.6, 'city', 1.55, 0.5, 0.55],
  [239.8, 'rupture', 1.24, 0.54, 0.5],
  [246.1, 'labyrinth', 1.24, 0.51, 0.55],
  [252.3, 'face', 1.18, 0.68, 0.44],
  [259.9, 'weightlessness', 1.14, 0.5, 0.51],
  [267.1, 'vortex', 1.14, 0.48, 0.52],
  [274.8, 'silence', 1.3, 0.5, 0.62],
];

function snap(lanes, t, window = 0.19) {
  let result = t,
    best = -Infinity;
  for (const lane of lanes.slice(0, 2))
    for (const [ms, level] of lane) {
      const time = ms / 1000,
        d = Math.abs(time - t);
      if (time > t + window) break;
      if (d <= window) {
        const score = level / 255 - (0.85 * d) / window;
        if (score > best) {
          best = score;
          result = time;
        }
      }
    }
  return result;
}
export function makeCuts(score, original = false) {
  if (original)
    return edit.map(([time, id, zoom, x, y], i) => ({
      time: i ? snap(score.lanes, time) : 0,
      id,
      zoom,
      x,
      y,
    }));
  // Choose quiet and percussive shots from each phrase of the uploaded mix.
  const cuts = [],
    energetic = ['city', 'rupture', 'labyrinth', 'face'],
    calm = ['weightlessness', 'eye', 'tunnel', 'silence', 'vortex'];
  let loud = 0,
    quiet = 0,
    t = 0;
  while (t < score.duration - 0.1 || !cuts.length) {
    const index = Math.min(score.envelope.length / 2 - 1, Math.round((t + 1) / score.step));
    const energy = score.envelope[2 * index] / 255,
      calmShot = energy < 0.47;
    let id = calmShot ? calm[quiet++ % calm.length] : energetic[loud++ % energetic.length];
    if (cuts.at(-1)?.id === 'eye') id = 'tunnel';
    cuts.push({ time: t, id, zoom: 1.04 + 0.17 * (cuts.length % 3), x: 0.5, y: 0.5 });
    t = snap(score.lanes, t + (calmShot ? 9 : 5.8), 0.6);
  }
  return cuts;
}
export function cutIndex(cuts, t) {
  let a = 0,
    b = cuts.length;
  while (a < b) {
    const m = (a + b) >>> 1;
    if (cuts[m].time <= t) a = m + 1;
    else b = m;
  }
  return Math.max(0, a - 1);
}
