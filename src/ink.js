// One persistent identity per pen stroke. A small displacement lattice carries
// anatomical movement; each stroke bends, rolls and recoils within that field.
import { accents } from './film-score.js';
import { cutIndex } from './film-cuts.js';
import { paintLineShot, procedural } from './line-film.js';
import { openingIds, paintOpening } from './opening-shot.js';

const COLS = 49,
  ROWS = 37,
  TAU = 2 * Math.PI;
const clamp = (v, l = 0, h = 1) => Math.max(l, Math.min(h, v));
const ease = (v) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};
const bell = (x, y) => Math.exp(-x * x - y * y);
const sine = Float32Array.from({ length: 4096 }, (_, i) => Math.sin((TAU * i) / 4096));
const colors = new Uint32Array(4096);
for (let i = 0; i < colors.length; i++) {
  const ink = Math.round(255 * (1 - Math.exp(-i / 187)));
  colors[i] = (255 << 24) | (ink << 16) | (ink << 8) | ink;
}

export function prepareArt(art) {
  const sources = art.groups
    ? art.groups.flatMap((g) => [
        [g[3], 1],
        [g[4], 0],
      ])
    : art.paths.map((p, i) => [p, i]);
  const mesh = [],
    seeds = [],
    stops = [],
    tier = [],
    radii = [],
    lights = [];
  let seed = 127;
  for (const [compound, main] of sources) {
    for (const path of compound.split('M')) {
      if (!path) continue;
      const coords = path.match(/-?\d+(?:\.\d+)?/g);
      if (!coords || coords.length < 4) continue;
      if (path.endsWith('Z')) coords.push(coords[0], coords[1]);
      let cx = 0,
        cy = 0;
      const points = coords.length / 2;
      for (let j = 0; j < coords.length; j += 2) {
        cx += Number(coords[j]) / art.w;
        cy += Number(coords[j + 1]) / art.h;
      }
      cx /= points;
      cy /= points;
      for (let j = 0; j < coords.length; j += 2) {
        const x = Number(coords[j]) / art.w,
          y = Number(coords[j + 1]) / art.h;
        mesh.push(x, y, x - cx, y - cy);
      }
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      seeds.push(seed >>> 20);
      tier.push(main);
      stops.push(mesh.length / 4);
      const focal =
        art.name === 'City'
          ? bell((cx - 0.49) / 0.19, (cy - 0.63) / 0.32)
          : art.name === 'Eye'
            ? bell((cx - 0.5) / 0.35, (cy - 0.42) / 0.24)
            : art.name === 'Face'
              ? bell((cx - 0.68) / 0.34, (cy - 0.39) / 0.33)
              : 0.55;
      const lengthLight = clamp(Math.log2(points) / 5);
      lights.push((0.82 + 0.44 * focal) * (1 + 0.46 * lengthLight));
      radii.push(Math.hypot(((cx - 0.5) * 4) / 3, cy - 0.495));
    }
  }
  const n = mesh.length / 4,
    cells = new Uint16Array(n),
    fractions = new Float32Array(2 * n),
    local = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) {
    const x = clamp(mesh[4 * i]) * (COLS - 1),
      y = clamp(mesh[4 * i + 1]) * (ROWS - 1);
    const ix = Math.min(COLS - 2, Math.floor(x)),
      iy = Math.min(ROWS - 2, Math.floor(y));
    cells[i] = iy * COLS + ix;
    fractions[2 * i] = x - ix;
    fractions[2 * i + 1] = y - iy;
    local[2 * i] = mesh[4 * i + 2];
    local[2 * i + 1] = mesh[4 * i + 3];
  }
  return {
    cells,
    fractions,
    local,
    stops: Uint32Array.from(stops),
    seeds: Uint16Array.from(seeds),
    light: Float32Array.from(lights),
    tier: Uint8Array.from(tier),
    radii: Float32Array.from(radii),
  };
}

function choreography(id, x, y, m) {
  const { t, age, u, kick, snap, hat, side, mid, energy, sign } = m;
  const X = x - 0.5,
    Y = y - 0.5;
  let dx = 0,
    dy = 0;
  switch (id) {
    case 'city': {
      const px = x - 0.493,
        py = y - 0.525,
        runner = bell(px / 0.083, (y - 0.67) / 0.19);
      const depth = 0.35 + 1.6 * clamp(y - 0.32) + 0.6 * Math.abs(px);
      const drive = 0.05 * kick + 0.023 * Math.sin(age * 1.6 + 0.7);
      dx = px * depth * drive + runner * (0.015 * Math.sin(t * 7.7 + py * 29) + side * 0.012);
      dy =
        py * depth * drive +
        (1 - runner) * 0.014 * side * Math.tanh(px * 9) -
        runner * (0.031 * kick + 0.008 * Math.cos(t * 7.7));
      dx += 0.013 * Math.sin(y * 9 - age * 2.8) * depth * (0.4 + mid);
      break;
    }
    case 'eye': {
      const ex = x - 0.502,
        ey = y - 0.414,
        iris = bell(ex / 0.127, ey / 0.145);
      const lid = bell(ex / 0.32, ey / 0.165);
      const blink = Math.max(Math.exp(-(((u - 0.26) / 0.04) ** 2)), Math.exp(-(((u - 0.55) / 0.032) ** 2)));
      dx = iris * (0.016 * Math.sin(age * 1.86) + ex * (0.25 * kick - 0.14 * mid));
      dy = -ey * blink * lid * 1.27 + iris * (0.008 * Math.cos(age * 1.58) + ey * 0.18 * kick);
      dy += 0.01 * Math.sin(x * 11 - age * 1.2) * (1 - iris);
      break;
    }
    case 'weightlessness': {
      const core = bell(X / 0.115, (y - 0.475) / 0.3);
      const flow = 1 - core,
        breath = Math.sin(age * 1.2);
      dx = flow * 0.033 * Math.sin(y * 8 - age * 1.7) + core * (0.013 * breath + 0.012 * X * mid);
      dy =
        flow * 0.043 * Math.sin(x * 11 + age * 1.52) * (0.65 + 0.5 * mid) +
        core * (-0.03 * breath - 0.025 * kick);
      break;
    }
    case 'face': {
      const mask = bell((x - 0.72) / 0.25, (y - 0.37) / 0.29),
        stream = 1 - 0.8 * mask;
      const wave = Math.sin(x * 15 + y * 6 - age * 1.9);
      dx = stream * (0.022 * wave + 0.024 * side) + mask * (0.009 * Math.sin(age) + 0.01 * kick);
      dy =
        stream *
          (0.038 * Math.sin(x * 14 + y * 7 - age * 2.1) + 0.016 * snap * Math.sin(y * 17)) *
          (0.55 + mid) +
        mask * (0.012 * mid * Math.tanh((y - 0.44) * 16) - 0.01 * kick);
      break;
    }
    case 'labyrinth': {
      const depth = 0.22 + 0.78 * clamp(y * 1.1),
        sway = Math.sin(age * 1.3);
      dx =
        depth * (0.027 * sway + 0.03 * side) * Math.sin(y * 7 + x * 3) +
        0.01 * Math.sin(age * 1.6 + x * 11);
      dy =
        depth * (0.04 * kick + 0.023 * Math.sin(x * 8 + age * 1.7)) + 0.013 * mid * Math.sin(y * 7 + age);
      break;
    }
    case 'rupture': {
      const px = x - 0.506,
        py = y - 0.493,
        r = Math.hypot(px * 1.33, py);
      const front = Math.sin(r * 23 - age * 4.8);
      const pressure = 0.15 * kick + 0.093 * snap + 0.065 * front * (0.55 + energy);
      dx = px * pressure - py * 0.031 * sign * front + 0.012 * side * Math.sin(y * 11);
      dy = py * pressure + px * 0.05 * sign * front;
      break;
    }
    case 'vortex': {
      const r = Math.hypot(X * 1.33, Y),
        twist = 0.13 * Math.sin(r * 12 - age * 1.55) + 0.065 * mid + 0.06 * side;
      dx = -Y * twist * 0.75 + X * 0.05 * kick;
      dy = X * twist * 1.33 + Y * 0.05 * kick;
      break;
    }
    case 'silence': {
      const ground = ease((y - 0.54) / 0.45);
      dx = 0.013 * ground * Math.sin(y * 17 - age * 1.17);
      dy =
        ground * (0.019 * Math.sin(x * 9 + y * 21 - age * 1.45) + 0.013 * kick) +
        0.004 * Math.sin(x * 12 - age);
      break;
    }
    case 'tunnel': {
      const r = Math.hypot(X * 1.33, Y);
      const twist = 0.046 * Math.sin(r * 19 - age * 2.7) + 0.035 * side;
      dx = -Y * twist * 0.75 + X * 0.025 * kick;
      dy = X * twist * 1.33 + Y * 0.025 * kick;
      break;
    }
  }
  // An elastic ripple runs along connected hatching even between attacks.
  const ripple = 0.0016 + 0.0017 * energy + 0.0019 * hat;
  return [
    x + dx + ripple * Math.sin(22 * x + 14 * y - t * 2.4),
    y + dy + ripple * Math.sin(19 * y - 8 * x + t * 2.2),
  ];
}

// Coverage of a short pen segment on the two pixels straddling its centerline.
// Fractional endpoints retain the very short highlights from the engravings.
function segment(buf, w, h, x0, y0, x1, y1, power) {
  const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
  if (steep) {
    let a = x0;
    x0 = y0;
    y0 = a;
    a = x1;
    x1 = y1;
    y1 = a;
  }
  if (x1 < x0) {
    let a = x0;
    x0 = x1;
    x1 = a;
    a = y0;
    y0 = y1;
    y1 = a;
  }
  const limit = steep ? h : w,
    cross = steep ? w : h;
  if (x1 < 0 || x0 >= limit || Math.max(y0, y1) < 0 || Math.min(y0, y1) >= cross - 1) return;
  const delta = x1 - x0,
    slope = delta > 0.0001 ? (y1 - y0) / delta : 0;
  const start = Math.max(0, Math.floor(x0)),
    end = Math.min(limit - 1, Math.floor(x1));
  for (let x = start; x <= end; x++) {
    const a = Math.max(x, x0),
      b = Math.min(x + 1, x1);
    const yy = y0 + ((a + b) * 0.5 - x0) * slope,
      y = Math.floor(yy);
    if (y < 0 || y >= cross - 1) continue;
    const intensity = power * (b - a),
      frac = yy - y;
    const j = steep ? x * w + y : y * w + x,
      k = j + (steep ? 1 : w);
    buf[j] = Math.min(4095, buf[j] + intensity * (1 - frac));
    buf[k] = Math.min(4095, buf[k] + intensity * frac);
  }
}

// Erase already drawn background through a silhouette while retaining its ink
// contour. The opening character is a solid figure, even in a line-only film.
function maskPolygon(ink,w,h,points,alpha) {
  if(points.length<3 || alpha<=0) return;
  const p=points.map(([x,y])=>[x*w,y*h]);
  const first=Math.max(0,Math.ceil(Math.min(...p.map(v=>v[1]))));
  const last=Math.min(h-1,Math.floor(Math.max(...p.map(v=>v[1]))));
  const keep=1-clamp(alpha);
  for(let y=first;y<=last;y++) {
    const xx=[];
    for(let i=0;i<p.length;i++){
      const [x0,y0]=p[i], [x1,y1]=p[(i+1)%p.length];
      if((y0<=y && y1>y)||(y1<=y && y0>y)) xx.push(x0+(y-y0)*(x1-x0)/(y1-y0));
    }
    xx.sort((a,b)=>a-b);
    for(let i=0;i+1<xx.length;i+=2){
      const start=Math.max(0,Math.ceil(xx[i])), stop=Math.min(w-1,Math.floor(xx[i+1]));
      if(stop<start)continue;
      if(keep<.005) ink.fill(0,y*w+start,y*w+stop+1);
      else for(let x=start;x<=stop;x++) ink[y*w+x]*=keep;
    }
  }
}

export class InkRenderer {
  constructor(w, h) {
    this.width = w;
    this.height = h;
    this.ink = new Uint16Array(w * h);
    this.pixels = new Uint32Array(w * h);
    this.gx = new Float32Array(COLS * ROWS);
    this.gy = new Float32Array(COLS * ROWS);
  }
  paint(art, shot, m, alpha, scale, focusX, focusY, angle, ring = false) {
    if (alpha < 0.005) return;
    const { width: w, height: h, gx, gy, ink } = this;
    const cos = Math.cos(angle) * scale,
      sin = Math.sin(angle) * scale;
    for (let row = 0, i = 0; row < ROWS; row++)
      for (let col = 0; col < COLS; col++, i++) {
        const [x, y] = choreography(shot.id, col / (COLS - 1), row / (ROWS - 1), m);
        gx[i] = w * (0.5 + cos * (x - focusX) - sin * (y - focusY) * 0.75);
        gy[i] = h * (0.5 + cos * (y - focusY) + (sin * (x - focusX) * 4) / 3);
      }
    const { stops, tier, seeds, cells, fractions, local, radii, light } = art;
    const phase = Math.floor(m.t * 690),
      fast = Math.floor(m.t * 2240);
    const jitter = (0.00026 + 0.00062 * m.energy + 0.00135 * m.hat + 0.001 * m.snap) * w * scale;
    const recoil = 0.027 + 0.14 * m.snap + 0.09 * m.kick;
    // A one-pixel nib is defined at the design resolution.
    const weight = clamp(w / 850, 0.62, 1.7) * clamp(Math.sqrt(scale), 0.85, 1.75);
    for (let s = 0, start = 0; s < stops.length; start = stops[s++]) {
      const end = stops[s],
        seed = seeds[s];
      let opacity = alpha;
      if (ring) {
        const r = radii[s];
        opacity *= ease((r - 0.112) / 0.072) * (1 - ease((r - 0.414) / 0.095));
        if (opacity < 0.012) continue;
      }
      const q = sine[(seed + phase) & 4095],
        vib = sine[(seed + fast) & 4095];
      const roll = (q + vib * m.hat) * recoil;
      const ox = jitter * (q + 0.55 * m.side * vib),
        oy = jitter * (sine[(seed + phase + 1024) & 4095] + 0.34 * m.kick * vib);
      const intensity =
        (tier[s] ? 360 : 216) * light[s] * weight * opacity * (0.81 + 0.14 * m.mid + 0.13 * q * m.hat);
      let lastX = 0,
        lastY = 0;
      for (let j = start; j < end; j++) {
        const c = cells[j],
          fx = fractions[2 * j],
          fy = fractions[2 * j + 1],
          c2 = c + COLS;
        const topX = gx[c] + fx * (gx[c + 1] - gx[c]),
          botX = gx[c2] + fx * (gx[c2 + 1] - gx[c2]);
        const topY = gy[c] + fx * (gy[c + 1] - gy[c]),
          botY = gy[c2] + fx * (gy[c2 + 1] - gy[c2]);
        const x = topX + (botX - topX) * fy + ox - roll * local[2 * j + 1] * h * scale;
        const y = topY + (botY - topY) * fy + oy + roll * local[2 * j] * w * scale;
        if (j > start) segment(ink, w, h, lastX, lastY, x, y, intensity);
        lastX = x;
        lastY = y;
      }
    }
  }
  frame(art, score, cuts, time) {
    const t = clamp(time, 0, score.duration),
      i = cutIndex(cuts, t),
      f = accents(score, t);
    this.ink.fill(0);
    const shot = cuts[i],
      age = t - shot.time;
    const blend = i > 0 && ['tunnel', 'silence', 'weightlessness', 'vortex'].includes(shot.id) ? 0.32 : 0;
    const mix = blend ? ease(age / blend) : 1;
    const finish = openingIds.has(shot.id) ? 1 : 1 - ease((t - score.duration + 1.2) / 1.2);
    const draw = (s, index, opacity) => {
      const end = cuts[index + 1]?.time ?? score.duration;
      const a = clamp(t - s.time, 0, end - s.time),
        u = clamp(a / Math.max(0.01, end - s.time));
      const sign = index % 2 ? 1 : -1,
        m = { ...f, t, age: a, u, sign };
      if (procedural.has(s.id) || openingIds.has(s.id)) {
        const { width: w, height: h, ink } = this;
        const travel = Math.max(0, score.distanceAt(t) - score.distanceAt(s.time));
        const plot = (line, weight) => {
          const power = opacity * weight * clamp(w / 550, .8, 1.7) * 390;
          for (let j = 1; j < line.length; j++)
            segment(ink, w, h, line[j-1][0]*w, line[j-1][1]*h, line[j][0]*w, line[j][1]*h, power);
        };
        if (openingIds.has(s.id)) paintOpening(m, plot, (pts,alpha)=>maskPolygon(ink,w,h,pts,alpha*opacity), cuts.some(c=>c.id==='opening-pupil'));
        else paintLineShot(s.id, { ...m, travel, gait: travel * .57 + a * 1.24 }, plot);
        return;
      }
      const energetic = ['rupture', 'labyrinth', 'city'].includes(s.id);
      const rail = ease(u),
        glide = energetic ? 0.085 : 0.05;
      let scale = s.zoom * (1 + glide * rail + (energetic ? 0.065 : 0.025) * f.kick);
      let cx = s.x + sign * (rail - 0.5) * 0.032 + f.side * (energetic ? 0.009 : 0.002);
      let cy = s.y + 0.013 * Math.sin(a * 0.65) * (0.35 + f.mid);
      let angle = sign * 0.016 * (rail - 0.5) + f.side * (energetic ? 0.021 : 0.005);
      if (s.id === 'rupture') {
        scale += 0.16 * Math.exp(-a / 0.22);
        angle += sign * 0.028 * Math.exp(-a / 0.18);
      }
      this.paint(art.get(s.id), s, m, opacity, scale, cx, cy, angle);
    };
    if (mix < 1) draw(cuts[i - 1], i - 1, (1 - mix) * finish);
    draw(shot, i, mix * finish);
    // Ink bleeds a fraction of a pixel into its neighbours, preserving thin
    // diagonals after phone scaling and H.264 compression.
    const n = this.pixels.length,
      w = this.width,
      ink = this.ink,
      pixels = this.pixels;
    for (let j = 0; j < n; j++) {
      const glow = ((ink[j - 1] || 0) + (ink[j + 1] || 0) + (ink[j - w] || 0) + (ink[j + w] || 0)) >> 4;
      pixels[j] = colors[Math.min(4095, ink[j] + glow)];
    }
    return this.pixels;
  }
}

// Integrate bass attacks once, so optic flow advances monotonically and a seek
// to the same point gives exactly the same geometry as continuous playback.
export function prepareScore(score) {
  const totals = [0];
  for (const [, v] of score.lanes[0]) totals.push(totals.at(-1) + v / 255);
  score.distanceAt = (t) => {
    const lane = score.lanes[0];
    let lo = 0,
      hi = lane.length;
    while (lo < hi) {
      const m = (lo + hi) >>> 1;
      if (lane[m][0] <= t * 1000) lo = m + 1;
      else hi = m;
    }
    let v = totals[lo];
    for (let j = lo - 1; j >= 0 && t - lane[j][0] / 1000 < 1; j--)
      v -= (lane[j][1] / 255) * Math.exp(-(t - lane[j][0] / 1000) / 0.13);
    return v;
  };
  return score;
}
