import { eye } from './semantic.js';
import { tunnel } from './scenes.js';

const TAU = Math.PI * 2;
const unit = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { v = unit(v); return v * v * (3 - 2 * v); };
const frac = (v) => v - Math.floor(v);
const hash = (n) => frac(Math.sin(n * 127.1 + 13.6) * 43758.5453);
const curve = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
export const procedural = new Set(['steps', 'runner', 'forest', 'eye', 'tunnel', 'saw']);

function ground(m, pen, horizon, focus) {
  const phase = m.travel * .53;
  for (let i = 0; i < 47; i++) {
    const z = .10 + frac(i / 47 - phase) * .9;
    const spread = hash(i + 9) * 1.65 - .825;
    const q = z * z;
    const x = focus + spread * q * 1.6;
    const y = horizon + q * .74;
    const dx = (x - focus) * (.026 + m.kick * .1);
    pen([[x, y], [x + dx, y + .014 * q]], .12 + .48 * q);
  }
  for (let i = -1; i <= 1; i += 2)
    pen(curve(24, (u) => [focus + i * (.014 + u * u * .36) + .022 * u * Math.sin(m.age), horizon + .61 * u]), .31);
}
function boot(x, y, s, tilt, pen, light) {
  const local = (p) => pen(p.map(([a,b]) => [x + s*(a + tilt*b), y + s*b]), light);
  local([[-.30,-.61], [.29,-.73], [.48,-.41], [.43,.08], [.22,.39], [.24,.76],
    [-.15,.84], [-.33,.68], [-.25,.25], [-.42,-.19], [-.30,-.61]]);
  for (let i = 0; i < 5; i++) {
    const b = -.48 + i*.12;
    local([[-.28,b+.06], [-.08,b], [.10,b+.055], [.34,b-.035]]);
  }
  local([[-.23,.57], [.16,.55], [.17,.69], [-.19,.71], [-.23,.57]]);
}
function steps(m, pen) {
  const x = .5 + .025*Math.sin(m.age*.7);
  ground(m, pen, .33, x);
  const pace = m.gait;
  for (let j = 0; j < 11; j++) {
    const n = Math.floor(pace) - j, d = pace - n;
    if (n < 0) continue;
    const q = Math.pow(unit((11-d)/10), 1.95), side = (n % 2 ? 1 : -1);
    boot(x + side*(.018+q*.087), .36 + q*.48, .016+q*.068, side*.20, pen,
      ease(d*6) * (.24 + q*.77));
    if (d < .7) {
      const r = .02 + d*.18;
      pen(curve(26, (u) => [x+side*.10+r*Math.cos(u*TAU), .85+r*.27*Math.sin(u*TAU)]),
        .42*(1-d/.7) * m.kick);
    }
  }
}

function forest(m, pen, collapse) {
  const horizon = .36 + .012 * Math.sin(m.gait * Math.PI);
  const focus = .5 + .037*Math.sin(m.age*.8) * (1 - .5*collapse);
  ground(m, pen, horizon, focus);
  const renderTree = (i, side, q) => {
    const n = i + (side > 0 ? 211 : 101);
    const x = focus + side*(.047 + q*(.43+.32*hash(n)));
    const y = horizon + q*(.40+.21*hash(n+3));
    const h = q*(.33 + .89*hash(n+19)) + .07, w = q*(.012+.033*hash(n+4));
    const fall = collapse * (.22 + .8*hash(n+8));
    const tilt = side * (-h * fall + q*.016*Math.sin(m.age*2.7 + n) * (1+m.snap*2));
    const pt = (u, edge = 0) => [x + tilt*u + edge*w*(1-.8*u) + Math.sin(u*4+n)*w*.38, y-h*u+fall*h*u*u*.44];
    const weight = (.20 + q*.65) * ease((1-q)*11);
    for (const edge of [-1, -.4, .45, 1]) pen(curve(15, (u) => pt(u,edge)), weight);
    for (let j=0;j<5;j++) {
      const u = .38 + j*.115, [bx,by] = pt(u), d = j % 2 ? -1 : 1;
      const len = h * (.10 + .14*hash(n+j+11));
      const tip = [bx+d*len+tilt*.23, by-len*(.64-fall*.55)];
      pen([[bx,by],[bx+d*len*.52+tilt*.08,by-len*.32],tip], weight*.65);
      pen([[bx+d*len*.36+tilt*.05,by-len*.22],[tip[0]-d*len*.26,tip[1]-len*.11]],weight*.4);
    }
  };
  for (let i=0;i<18;i++) {
    const q = .04+.96*frac(i/18 - m.travel*.19);
    renderTree(i,-1,q);
    renderTree((i+7)%18,1,q);
  }
  if (collapse > .23) for (let i=0;i<50;i++) {
    const q = hash(i+48), v = hash(i+63);
    const [x,y] = [focus + (q-.5)*(.7+collapse), horizon + (v-.5)*collapse*.94];
    pen([[x,y],[x+(q-.5)*.043,y+v*.025]], collapse*(.24+.52*m.hat));
  }
}

function runner(m, pen, scale, x, y) {
  const phase = m.gait*Math.PI;
  const bob = -.025*Math.abs(Math.sin(phase)) + .011*m.kick;
  const point = ([a,b]) => [x + a*scale, y + (b+bob)*scale];
  const draw = (points, strength=1) => pen(points.map(point), strength);
  const hip = [-.025,.004], sh = [.063,-.225];
  const head = [.108,-.324];
  draw(curve(36,(u)=>[head[0]+Math.cos(TAU*u)*.066,head[1]+Math.sin(TAU*u)*.076]));
  draw([[.042,-.331],[.12,-.352],[.18,-.328],[.173,-.304],[.127,-.294]], .49);
  draw([[-.062,-.017],[-.015,-.176],[.033,-.253],[.131,-.251],[.088,-.13],[.035,.035],[-.062,-.017]]);
  for (let i=0;i<7;i++) draw([[-.055+i*.007,-.021-i*.025],[.051+i*.006,-.047-i*.024]], .36);
  for (const side of [-1,1]) {
    const a=phase+(side<0 ? Math.PI : 0), s=Math.sin(a), c=Math.cos(a);
    const knee=[hip[0]+.13+.161*s, .135-.064*c], foot=[hip[0]+.275*s, .342-.15*Math.max(0,c)];
    const elbow=[sh[0]-.08-.148*s, -.081+.046*c], hand=[elbow[0]+.127-.038*s,elbow[1]-.072];
    const limb=(j,k,l,b,light)=>{
      draw([j,k,l,[l[0]+b,l[1]+.003]], light);
      draw([[j[0]-.026,j[1]+.007],[k[0]-.025,k[1]+.011],[l[0]-.013,l[1]+.012],[l[0]+b,l[1]+.009]], light*.61);
    };
    limb(hip,knee,foot,.061,side===1 ? 1 : .53);
    limb(sh,elbow,hand,.024,side===1 ? .88 : .40);
  }
}

function pupil(m, pen) {
  const dive = ease((m.u-.69)/.31);
  const pop = ease(m.age/.46), reach = Math.pow(dive,1.8);
  const angle = .16*Math.sin(m.age*.9)*(1-dive) + .28*reach;
  const co=Math.cos(angle), si=Math.sin(angle);
  const scale = (.79+.22*pop)*Math.exp(2.27*reach);
  const gazeX=.065*Math.sin(m.t*.83), gazeY=.025*Math.sin(m.t*1.3);
  const look = m.t + .82;
  const irisX=.065*Math.sin(look*.83), irisY=.025*Math.sin(look*1.3);
  for (const [i, line] of eye(look, { bass: m.energy*.65, kick: m.kick, drop: m.snap*.30, portalFocus: dive>.10 }).entries()) {
    const lift = .0019 * m.hat * Math.sin(m.age*18.5 + i*2.39);
    const lx = irisX*dive, ly=irisY*dive;
    pen(line.map(([x,y])=>{
      x -= .5+lx; y -= .5+ly;
      return [.5 + (1-pop)*.71 + (.5-pop)*.018*(1-dive) + scale*(co*x-si*y)
        + (1-dive)*gazeX*.09+lift, .5+scale*(si*x+co*y)+(1-dive)*gazeY*.12];
    }), i < 24 ? .82 : .32 + .22*m.mid + (i%9===0?.34:0));
  }
}
function drawTunnel(m, pen) {
  const travel = .68*m.age + m.travel*.49 + .19;
  const geometry = tunnel(m.t, { travel, kick:m.kick, bassHit:m.kick, melody:m.mid, drop:m.snap, hat:m.hat });
  for (let i=0;i<geometry.length;i++) {
    const weight = i<200 ? .28+.3*Math.exp(-Math.floor(i/8)/10) : .33;
    pen(geometry[i], weight + .12*m.kick);
  }
}

// Captured low-band onsets, not hand-spaced hits. Each sends the cut in a
// different direction; other transients move the tool but don't cut the frame.
const CUTS = [159.06, 160.60, 162.14, 163.98, 165.22, 166.76, 168.58, 170.22, 171.94, 173.30, 174.74];
function saw(m, pen) {
  const angle = -.29 - .42*m.kick + .17*Math.sin(m.gait*Math.PI) + .12*m.side;
  const n = CUTS.findLastIndex(time=>time<=m.t);
  const age = n<0 ? 1 : m.t-CUTS[n];
  const block = Math.max(0,Math.floor(n/3));
  const style = block % 4;
  const mirror = style===1 ? -1 : 1;
  const zoom = [1,1.14,1.63,.93][style];
  const recoil = Math.exp(-age/.12) * .063;
  const x0= (style===2?.22:style===1?.60:.39)+.035*Math.sin(m.age*1.1)-mirror*recoil,
    y0=.53-.067*m.kick+recoil*.35;
  const co=Math.cos(angle)*zoom, si=Math.sin(angle)*zoom;
  const seam = n%3;
  const wave = age < .57 ? ease(age/.10)*(1-ease((age-.16)/.41)) : 0;
  const point = ([x,y]) => {
    const u=x0+mirror*(x*co-y*si*.75), v=y0+x*si*4/3+y*co;
    const sign = Math.tanh(27*(seam===2 ? u-.21-(v+.05)*.52
      : seam===0 ? v+.49*u-.75 : v-.54*u-.21));
    return [u+sign*wave*(seam===2?.062:.028),v+sign*wave*(seam===2?.017:.046)];
  };
  const draw = (points,w=1) => pen(points.map(point),w*(.91+.2*m.snap));
  const body=[[-.225,.083],[-.262,.036],[-.244,-.043],[-.112,-.092],[.038,-.086],[.110,-.047],
    [.104,.076],[.049,.101],[-.17,.102],[-.225,.083]];
  const blade = [[.101,-.045],[.445,-.045],[.476,-.023],[.485,.009],[.473,.033],[.443,.054],[.102,.058]];
  draw(body); draw(blade);
  draw([[-.253,.059],[-.332,.042],[-.351,-.004],[-.331,-.049],[-.218,-.056]], .82);
  draw([[-.094,-.073],[-.130,-.176],[-.098,-.215],[.005,-.221],[.083,-.179],[.089,-.085]], .90);
  draw([[-.064,-.096],[-.091,-.171],[-.071,-.182],[.004,-.190],[.050,-.157],[.053,-.091]], .55);
  for (let i=0;i<13;i++) {
    const x=-.205+i*.021;
    draw([[x,.045],[x+.015,.004],[x+.031,.035]], .31 + .34*m.mid);
    draw([[x,.072],[x+.023,.066]], .44);
  }
  const chain=frac(m.t*24+m.travel);
  for (const s of [-1,1]) for (let i=0;i<20;i++) {
    const x=.11+(i+chain*(s===1?-1:1))*.017;
    const y=s===1?.054:-.044;
    draw([[x,y],[x+.008,y+s*.012],[x+.015,y]], .62+.23*m.hat);
  }
  draw([[.112,.017],[.438,.014],[.454,.008]], .45);
  if (n<0 || age>.61) return;
  const side=n%3;
  const v=ease(age/.23), decay=1-ease((age-.11)/.5);
  const incision = (k) => side===0 ? [-.04+1.08*k,.77-.53*k]
    : side===1 ? [1.04-1.08*k,.77-.58*k] : [.21+.57*k,-.05+1.10*k];
  for(let i=0;i<8;i++) {
    const gap=(i-3.5)*(.003+.011*age);
    pen(curve(40,u=>{
      const [x,y]=incision(v*u);
      const burr=Math.sin(u*134+i*.9)*.0046+gap;
      return [x+(side===2?burr:0),y+(side!==2?burr:0)];
    }),decay*(i===3?1.4:.38));
  }
  for(let i=0;i<31;i++){
    const u=hash(i+37)*v, [x,y]=incision(u), sign=i%2?1:-1;
    const drift=age*(.07+.45*hash(i+72))*sign;
    const dx=side===2?drift:drift*.60, dy=side!==2?drift:-drift*.39;
    pen([[x+dx,y+dy],[x+dx+(hash(i+99)-.5)*age*.10,y+dy-age*.055]], decay*(.21+.53*m.hat));
  }
}

export function paintLineShot(id, m, pen) {
  if (id === 'eye') return pupil(m, pen);
  if (id === 'tunnel') return drawTunnel(m, pen);
  if (id === 'saw') return saw(m, pen);
  if (id === 'steps') return steps(m, pen);
  const fall = id === 'forest' ? ease((m.u-.52)/.48) : 0;
  forest(m, pen, fall);
  runner(m, pen, id === 'forest' ? .74 : 1.01, .5+.073*Math.sin(m.age*.91), .58+fall*.06);
}
