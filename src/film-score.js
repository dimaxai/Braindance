import { fft } from './analyzer.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const quantile = (sorted, p) => sorted[Math.floor((sorted.length - 1) * p)] || 0;
const bands = [
  [30, 150],
  [170, 2700],
  [4500, 10000],
  [250, 4500],
];
export const scoreStep = 0.02;

// Centered windows keep transient times on the media clock. Each lane retains
// its relative loudness across the whole song, including breakdowns and rests.
export async function analyzeInk(samples, rate, progress = () => {}) {
  const size = 1024,
    hop = Math.round(rate * scoreStep),
    count = Math.ceil(samples.length / hop);
  const win = Float32Array.from(
    { length: size },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)),
  );
  const real = new Float32Array(size),
    imag = new Float32Array(size),
    prev = new Float32Array(size / 2);
  const bins = bands.map(([a, b]) => [
    Math.max(1, Math.ceil((a * size) / rate)),
    Math.min(size / 2, Math.ceil((b * size) / rate)),
  ]);
  const flux = bands.map(() => new Float32Array(count)),
    rms = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const start = i * hop - size / 2;
    let power = 0;
    for (let j = 0; j < size; j++) {
      const v = samples[start + j] || 0;
      real[j] = v * win[j];
      imag[j] = 0;
      power += real[j] * real[j];
    }
    rms[i] = Math.sqrt(power / size);
    fft(real, imag);
    for (let j = 1; j < size / 2; j++) {
      const mag = Math.hypot(real[j], imag[j]) / size;
      // Log compression is milder on the low band to retain kick dynamics.
      const level = Math.log1p(160 * mag),
        attack = Math.max(0, level - prev[j]);
      for (let k = 0; k < 4; k++)
        if (j >= bins[k][0] && j < bins[k][1]) flux[k][i] += k === 3 ? mag * mag : attack;
      prev[j] = level;
    }
    if (i % 300 === 299) {
      progress(i / count);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  const lanes = flux.slice(0, 3).map((arr, k) => {
    const hi = quantile(arr.slice().sort(), 0.975) || 1,
      events = [];
    const gap = [0.145, 0.125, 0.075][k];
    let last = -Infinity,
      avg = 0;
    for (let i = 1; i < count - 1; i++) {
      const v = arr[i],
        t = (i * hop) / rate;
      if (v >= arr[i - 1] && v > arr[i + 1] && v > Math.max(hi * 0.055, avg * 1.35) && t - last >= gap) {
        events.push([Math.round(t * 1000), Math.round(255 * clamp(v / hi))]);
        last = t;
      }
      avg += (v - avg) * 0.1;
    }
    return events;
  });
  const envelope = [],
    highRms = quantile(rms.slice().sort(), 0.96) || 1;
  const mid = flux[3],
    highMid = Math.sqrt(quantile(mid.slice().sort(), 0.96)) || 1;
  let energy = 0,
    voice = 0;
  for (let i = 0; i < count; i++) {
    energy += (clamp(rms[i] / highRms) - energy) * 0.14;
    voice += (clamp(Math.sqrt(mid[i]) / highMid) - voice) * 0.24;
    if (i % 4 === 0) envelope.push(Math.round(energy * 255), Math.round(voice * 255));
  }
  progress(1);
  return { duration: samples.length / rate, step: (4 * hop) / rate, lanes, envelope };
}

function previous(events, ms) {
  let a = 0,
    b = events.length;
  while (a < b) {
    const m = (a + b) >>> 1;
    if (events[m][0] <= ms) a = m + 1;
    else b = m;
  }
  return a - 1;
}
export function accents(score, t) {
  const pulses = score.lanes.map((lane, k) => {
    const i = previous(lane, t * 1000);
    if (i < 0) return [0, 0];
    const age = t - lane[i][0] / 1000,
      strength = lane[i][1] / 255;
    const value = strength * Math.exp(-age / [0.135, 0.098, 0.067][k]);
    return [value, (i % 2 ? -1 : 1) * value];
  });
  const pos = clamp(t / score.step, 0, score.envelope.length / 2 - 1),
    i = Math.floor(pos),
    m = pos - i;
  const at = (k) =>
    ((1 - m) * score.envelope[2 * i + k] +
      m * score.envelope[2 * Math.min(i + 1, score.envelope.length / 2 - 1) + k]) /
    255;
  return {
    kick: pulses[0][0],
    snap: pulses[1][0],
    hat: pulses[2][0],
    side: pulses[1][1],
    energy: at(0),
    mid: at(1),
  };
}
export function waveform(score, bins = 120) {
  const out = [],
    length = score.envelope.length / 2;
  for (let i = 0; i < bins; i++) {
    const a = Math.floor((i * length) / bins),
      b = Math.min(length, Math.max(a + 1, Math.floor(((i + 1) * length) / bins)));
    let peak = 0;
    for (let j = a; j < b; j++) peak = Math.max(peak, score.envelope[2 * j]);
    out.push(peak / 255);
  }
  return out;
}
