import { inkHero } from './ink-hero.js';
import { paintUnderstory, EXIT_START, UNDERSTORY_END, SHIP_CUES } from './understory.js';
export { UNDERSTORY_END };
import { eye } from './semantic.js';
import { eye as pagesEye } from './pages-eye.js';
// One continuous flight from footprints to the circular tunnel. Every object is drawn at
// absolute song time so the story markers never change camera or geometry.
const TAU = 2 * Math.PI;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { const u = clamp(x); return u*u*(3-2*u); };
const mix = (a,b,u) => a+(b-a)*u;
const frac = (x) => x-Math.floor(x);
const rand = (i) => frac(Math.sin(i*127.1+4.9)*43758.5453);
const seq = (n, fn) => Array.from({length:n+1}, (_,i)=>fn(i/n,i));
const ramp = (t,a,b) => ease((t-a)/(b-a));
const LAND = 12.54, ENTER = 12.06, FALL = 24.06;
export const OPENING_END = 30;
export const FOREST_EYE_END = 41.76;
const HALF_ROAD = 1.58;
export const openingTitles = {
  opening: 'Следы и тропа',
  'opening-land': 'Лес',
  'opening-fall': 'Лес складывается',
  'opening-eye':'Глаз',
  'opening-pupil':'Сквозь зрачок',
  'opening-cap':'Под шляпкой',
  'opening-ship':'Тарелка',
  'opening-pov':'На борту',
  'opening-chip':'Чип',
  'opening-rays':'Лучи',
};
export const openingIds = new Set(Object.keys(openingTitles));
export function openingCuts(withEye=false, withUnderstory=false) {
  const cues=[[0,'opening'],[ENTER,'opening-land'],[FALL,'opening-fall']];
  if(withEye||withUnderstory)cues.push([29.26,'opening-eye'],[36.94,'opening-pupil']);
  if(withUnderstory)cues.push([EXIT_START,'opening-cap'],[SHIP_CUES.reveal,'opening-ship'],[SHIP_CUES.pov,'opening-pov'],[SHIP_CUES.chip,'opening-chip'],[SHIP_CUES.rays,'opening-rays']);
  return cues.map(([time,id])=>({time,id,zoom:1,x:.5,y:.5}));
}

const center = (z) => .45*Math.sin(z*.145)-.9*Math.sin(z*.057);
const runDistance = (t) => {
  const x = Math.max(0,t-14.02);
  return x < 1.85 ? .66*x*x : .66*1.85**2+(x-1.85)*2.442;
};
function camera(t, f) {
  const distance = runDistance(t);
  const ahead = ease(distance/14);
  const z = .98*distance - .9*ahead;
  const impact = t<LAND?0:Math.exp(-(t-LAND)*11)*.047;
  const shudder = t<FALL?0:Math.exp(-(t-FALL)*4)*.009*Math.sin((t-FALL)*32);
  return {z, x:(center(z+5)-center(5))*ahead,
    height:2.56-impact+.035*f.kick*ahead, horizon:.345+shudder+.009*ahead};
}
export const LEVEL_HANDOFF = Object.freeze({start:10.64, hold:11.54, release:12.60, end:13.88});
function levelHandoff(t,c){
  // Keep the eye line low while swapping from the stamp rail to the forest
  // rail. Position along the path and all audio cues remain untouched.
  const {start,hold,release,end}=LEVEL_HANDOFF;
  const u=ramp(t,start,hold)*(1-ramp(t,release,end));
  if(!u)return c;
  return {...c,height:mix(c.height,1.255,u),horizon:mix(c.horizon,.363,u)};
}
const FLY_END = 12;
const DRIVE_HITS=[.020,...[.205,1.070,1.736,2.597,2.790,2.981,3.851,4.910,5.386,
  5.675,5.869,6.061],6.442,6.928,7.885,8.748,8.938,9.131,10.196,10.580,11.353];
function flightRail(t) {
  return -33*Math.pow(1-clamp(t/FLY_END),1.47);
}
function powerAt(t,decay=11){
  let power=0;
  for(let i=0;i<DRIVE_HITS.length;i++){
    const age=t-DRIVE_HITS[i];
    if(age<0)break;
    power=Math.max(power,Math.exp(-age*decay)*(i===0?1.18:(i%6===4||i%6===0?1:.73)));
  }
  return power;
}
export function introCamera(t,f) {
  const follow=1-ramp(t,10.48,FLY_END);
  if(follow<=0)return null;
  const power=powerAt(t), head= Math.exp(-t*3)*.35;
  const rail=flightRail(t);
  const x = mix(0,center(rail+.5)+.57*Math.cos(t*1.12+.7)-.14*f.side,follow);
  return levelHandoff(t,{
    z:Math.min(0,rail+follow*(.48*power+.31*f.kick)),
    x,
    height:mix(2.56,.91+.33*Math.sin(t*.78+.23)**2+.15*power+.13*f.kick,follow),
    horizon:.345+follow*(.048*Math.sin(t*.72+.66)+.038*power+.015*f.snap),
    bank:follow*(-.062*Math.sin(t*1.34+.42)+.038*f.side+.019*power*Math.sin(t*17)),
    yaw:follow*(.068*Math.sin(t*1.14+.66)+.018*f.side),
    lens:1+follow*(.18+head+.09*power+.075*f.kick),
    follow,power
  });
}
function project(camera,x,y,z) {
  const d = z-camera.z+3.16;
  const u=.86*(x-camera.x)/d, v=.72*(camera.height-y)/d;
  if(!camera.follow) return [.5+u, camera.horizon+v];
  const c=Math.cos(camera.bank), s=Math.sin(camera.bank);
  return [.5+camera.yaw+camera.lens*(u*c-v*s*.75),
    camera.horizon+camera.lens*(u*s*4/3+v*c)];
}
function worldStroke(points,camera,stroke,w) {
  let path=[];
  for(const [x,y,z] of points) {
    if(z<camera.z-1) {
      if(path.length>1) stroke(path,w);
      path=[];
    } else path.push(project(camera,x,y,z));
  }
  if(path.length>1)stroke(path,w);
}
// Two voiced six-note phrases. Auditioned against the low and middle attack
// bands in the source edit, rather than a uniform beat grid.
export const STAMPS=[.205,1.070,1.736,2.597,2.790,2.981,3.851,4.910,5.386,5.675,5.869,6.061];
export const INTRO_STAMPS=[...STAMPS,6.928,7.885,8.560,8.748,8.938,9.131,10.196,10.580,11.353];
export const ROAD_HITS=[[6.061,.19],[6.442,.36],[6.928,.57],[7.885,.70],
  [8.748,.82],[8.938,.91],[9.131,1]];
export function roadReach(t) {
  let value=0;
  for(const [at,target] of ROAD_HITS) {
    if(t<at) break;
    value=mix(value,target,ramp(t,at-.012,at+.049));
  }
  return value;
}
const SOLE=[[-.42,-.49],[-.33,-.77],[-.01,-.91],[.27,-.88],[.46,-.69],[.45,-.43],
  [.29,-.19],[.24,.14],[.30,.48],[.22,.72],[-.10,.81],[-.35,.67],[-.41,.4],
  [-.33,.16],[-.29,-.05],[-.47,-.24],[-.42,-.49]];
function footprint(i,t,camera,stroke,f,live=0,opacity=1,cue=null) {
  const when=cue?.time ?? (live ? INTRO_STAMPS : STAMPS)[i];
  const depth=cue?.z ?? (live ? flightRail(when)+1.08+.68*rand(i+9) : 1.08+1.80*i);
  const side=i%2===0?-1:1;
  const x=center(depth)+side*(.43+.06*Math.sin(i*.68));
  const appear=t>=when?1:0;
  if(!appear || depth<camera.z-.4) return;
  const flash = Math.exp(-(t-when)*14);
  const punch = live ? .84+1.19*flash : .49+.72*flash;
  const weight = appear*punch*(.70+.30/(1+.08*Math.abs(depth)))*opacity;
  const draw=(pts,w)=>worldStroke(pts.map(([a,b])=>[x+a*.46+side*b*.125,.009,depth-b*.72]),camera,stroke,w*weight);
  draw(SOLE,.98);
  draw([[-.31,-.43],[-.25,-.65],[.07,-.77],[.31,-.68],[.35,-.52]],.57);
  for(let n=0;n<5;n++) {
    if(i===2 && n===2) continue;
    const y=-.60+.123*n;
    draw([[-.25,y+.035],[-.14,y],[.03,y+.05],[.16,y+.01],[.32,y+.07]],.73);
  }
  draw([[-.26,.34],[-.14,.28],[.15,.33],[.21,.51],[.11,.63],[-.14,.60],[-.27,.50],[-.26,.34]],.66);
  if(live) stampImpact(i, t-when, x, depth, camera, stroke, f, opacity);
  if(flash>.20) {
    for(let j=0;j<7;j++){
      const r=rand(i*19+j+90), q=Math.exp(-(t-when)*3), dx=(r-.5)*(.65+.85*(1-q));
      const z=depth+(rand(j*31+i)-.5)*.8, p=x+dx;
      worldStroke([[p,.014,z],[p+dx*.17,.014,z-.14]],camera,stroke,.55*flash*f.kick);
    }
  }
}

function stampImpact(i,age,x,z,camera,stroke,f,opacity) {
  if(age<0 || age>.48) return;
  const t=age/.48, fade=(1-t)**1.35;
  // A local burst opens from the sole, then separates into fragments.
  for(let j=0;j<39;j++){
    const seed=i*132+j, a=rand(seed+64)*TAU, n=rand(seed+9);
    const r=.18+t*(.57+1.77*n);
    const dx=Math.cos(a), dz=Math.sin(a);
    const yy=Math.max(.012,(2.3*t-1.6*t*t)*n*n*.57);
    const len=(.08+.18*n)*(1+.9*f.hat);
    worldStroke([[x+r*dx,yy,z+r*dz],[x+(r+len)*dx,yy+.097*n,z+(r+len)*dz]],
      camera,stroke,opacity*fade*(.51+.91*n));
  }
  if(age<.25)for(let j=0;j<8;j++){
    if(rand(i*13+j+29)<.35)continue;
    const r=.28+t*1.68;
    worldStroke(seq(6,u=>{
      const a=TAU*(j+.5*u)/8;
      return [x+r*Math.cos(a),.02,z+r*Math.sin(a)];
    }),camera,stroke,opacity*fade*.78);
  }
}

function brokenTrail(t,camera,stroke,f) {
  const draw=(pts,w)=>{
    const d=Math.max(0,pts[0][2]-camera.z);
    const depthFade=1/(1+.040*d);
    worldStroke(pts,camera,stroke,w*camera.follow*depthFade);
  };
  const powerful=camera.power;
  const start=Math.floor((camera.z-2)/.88);
  for(let n=start;n<start+64;n++){
    const z=n*.88, shift=.35*(rand(n+594)-.5);
    for(const side of [-1,1]){
      const seed=n*71+side*87;
      const rough=rand(seed+12), az=z+shift+.56*rand(seed+165);
      const len=.21+.88*rough;
      const bank=HALF_ROAD + .08*Math.sin(z*.71) + .17*(rand(seed+19)-.5);
      const form=(u,dx=0)=>[center(az+u*len)+side*(bank+dx+.10*Math.sin(u*4.8+n)),
        .018+.031*Math.sin(u*2.56+n),az+u*len];
      draw(seq(5,u=>form(u)), .46+.30*rough+.21*powerful);
      if(rough>.30)draw(seq(4,u=>form(u,.115+u*.098)),.25+.49*rough);
      const reach=.26+1.52*rand(seed+42);
      for(let j=0;j<3;j++){
        const d=.12+j*.132 + rand(seed+j*2)*.34, a=az+3*len*rand(seed+14+j)-.6;
        const x=center(a)+side*(bank+d);
        draw([[x,.024,a],[x+side*reach*.17,.018,a+.11],[x+side*reach*.36,.013,a+.48]],
          .19+.34*rand(seed+j+6));
      }
      if(rough>.52){
        const edge=center(az)+side*(bank+.54+2.10*rand(seed+20));
        const w=.08+.53*rough;
        const h=.07+.21*rand(seed+26)*rough;
        draw([[edge-w,0,az-.12],[edge-w*.55,h*.94,az+.28],[edge+w*.19,h,az+.38],
          [edge+w*.65,h*.35,az+.06],[edge+w*.48,0,az-.26],[edge-w,0,az-.12]],.32+.41*rough);
        draw([[edge-w*.52,h*.87,az+.26],[edge+.02,h*.45,az+.044],[edge+w*.48,0,az-.26]],.23+.22*rough);
      }
    }
  }
  // Forward rush is drawn as short near-camera ink strokes, with depth and
  // position held in world space so they move instead of flickering in place.
  const row=Math.floor(camera.z*3);
  for(let i=0;i<108;i++){
    const k=row+i, z=k/3+rand(k+55)*.32;
    const side=k%2===0?-1:1, r=rand(k+91);
    const x=center(z)+side*(.42+r*4.8);
    const h=(.022+.58*rand(k+61)**3)*(.72+.28*powerful);
    const len=(.11+.78*rand(k+27)**1.8)*(.57+powerful*.64);
    draw([[x,h,z],[x+(r-.48)*.055,h+.012,z-len]],.20+rand(k+55)*(.28+.40*powerful));
  }
  // Two lateral strokes on the quick runs, leaving the central stamp clear.
  const hit=DRIVE_HITS.findLastIndex(a=>a<=t);
  const age=hit<0?1:t-DRIVE_HITS[hit];
  if(age<.18 && hit>=3) {
    for(let i=0;i<12;i++){
      const side=i%2===0?-1:1, d=1.8+rand(i+hit+71)*6;
      const z=camera.z+d+age*1.8, x=center(z)+side*(1.12+rand(i*3+hit+38)*3.25);
      draw([[x,.31+rand(i+42)*.21,z],[x+side*.12,.25,z-.78]],
        (1-age/.18)*(.42+.77*rand(i+5)));
    }
  }
}

function path(t,camera,stroke,f) {
  const reveal=roadReach(t);
  if(reveal<=0)return;
  // Ink grows from the nearest prints toward the vanishing point.
  // Reveal in projected distance, not world depth: the pen tip stays visible.
  const start = camera.z-.60, invNear=1/2.56, invFar=1/148.16;
  const far= camera.z+1/mix(invNear,invFar,reveal)-3.16;
  for (const side of [-1,1]) {
    const flicker=ROAD_HITS.reduce((a,[at])=>Math.max(a,t>=at?Math.exp(-(t-at)*15):0),0);
    const points=seq(92,u=> {
      const z = mix(far,start,u*u*.73+u*.27);
      return [center(z)+side*(HALF_ROAD+.10*Math.sin(z*.40)),0,z];
    });
    worldStroke(points,camera,stroke,.67+.35*flicker);
    worldStroke(points.map(([x,y,z],i)=>[x+side*(.10+.068*flicker*Math.sin(i*1.17)),y,z+.03]),camera,stroke,.23+.17*flicker+.08*f.mid);
    if(flicker>.15) {
      const streak=seq(18,u=>{
        const z=far+u*(2.2+reveal*3.2);
        return [center(z)+side*(HALF_ROAD+.16*(1-u)),.016,z];
      });
      worldStroke(streak,camera,stroke,.53*flicker);
    }
    if(reveal>.08) for(let j=0;j<60;j++){
      const z = j*1.37+.8*rand(j+93);
      if(z>far || z<camera.z-.5) continue;
      const x=center(z)+side*(HALF_ROAD+.17+.56*rand(j+42));
      const l=.08+.21*rand(j+63), h=.013+.08*rand(j+61);
      worldStroke([[x,0,z],[x+side*l,h,z-.22]],camera,stroke,.20+.26*rand(j+2));
    }
  }
}

function actor(t) {
  const d=runDistance(t);
  const z=1.42+d;
  const running=ramp(t,13.89,14.57);
  const phase=d*3.1;
  const crouch=(ramp(t,12.41,12.57)-ramp(t,12.60,12.88))*.38;
  const airborne=3.55*(1-Math.pow(clamp((t-ENTER)/(LAND-ENTER)),2));
  const duck=.54*(ramp(t,24.07,24.60)-ramp(t,25.39,26.24));
  return {z,x:center(z)+running*.058*Math.sin(phase), phase, running,
    head:1.75*(ramp(t,12.62,13.07)-ramp(t,13.33,14.04))*(1-running),
    bounce:airborne-crouch-duck-.09*running*Math.cos(phase*2),
    flinch:ramp(t,24.08,24.48)-ramp(t,25.18,26.05)};
}

// The reference pose is rebuilt as an articulated drawing. Curve samples
// preserve the shape of the fabric and limbs as their anchors move in 3D.
function rounded(points,samples=6){
  const out=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[Math.max(0,i-1)], b=points[i], c=points[i+1], d=points[Math.min(points.length-1,i+2)];
    for(let n=0;n<samples;n++){
      const u=n/samples,u2=u*u,u3=u2*u;
      out.push(b.map((v,k)=>(2*v+(-a[k]+c[k])*u+(2*a[k]-5*v+4*c[k]-d[k])*u2+(-a[k]+3*v-3*c[k]+d[k])*u3)/2));
    }
  }
  out.push(points.at(-1));
  return out;
}

function runner(t,camera,stroke,f,mask) {
  if(t<ENTER)return;
  const {x,z,phase,running,head,bounce,flinch}=actor(t);
  const opacity=ramp(t,ENTER,ENTER+.13);
  const pitch=.20*running+.28*flinch;
  const scale=1.38;
  const yHip=1.01+bounce*.55, yShoulder=1.61+bounce;
  const hw=.22+.025*running*Math.cos(phase);
  const twist=running*.11*Math.sin(phase);
  const fold=.065*Math.sin(t*5.36)+.11*running*Math.cos(phase+.3);
  const world=([a,b,c=0])=> [x+a*scale,b*scale,z+c*scale];
  const draw=(pts,w=.9)=>worldStroke(pts.map(world),camera,stroke,w*opacity);
  const line=(pts,w=.9)=>draw(rounded(pts),w);
  const shadow=(pts,weight=1)=>mask(pts.map(p=>project(camera,...world(p))),weight*opacity);

  function limb(centres,widths,w=1){
    const edge=(side)=>centres.map(([a,b,c],i)=>[a+side*widths[i],b,c+.019*(1-side)]);
    const outline=rounded([...edge(-1),...edge(1).reverse(),edge(-1)[0]],4);
    shadow(outline,.89);
    draw(outline,w);
    line(centres.map(([a,b,c],i)=>[a-widths[i]*.32,b+.017,c-.031]),w*.48);
    for(let i=1;i<centres.length-1;i++){
      const [a,b,c]=centres[i],r=widths[i];
      line([[a-r*.79,b-.020,c-.034],[a+.08*r,b+.035,c-.055],[a+r*.66,b+.013,c-.025]],w*.49);
    }
  }
  for(const side of [-1,1]){
    const ph=phase+(side===1?Math.PI:0);
    const stride=Math.sin(ph)*running;
    const lifted=Math.max(0,-stride);
    const air=Math.max(0,bounce-.15);
    const footX=side*(.12+.043*lifted)+.035*stride;
    const footY=.055+.52*lifted+air;
    const footZ=.48*stride+.08;
    const knee=[side*(.115+.043*lifted), footY*.50+yHip*.49+.024,footZ*.46+.17+.085*lifted];
    limb([[side*.149,yHip+.09,.018], [side*.143,yHip-.19,knee[2]-.040], knee,
      [footX-.012,footY+.195,footZ+.064],[footX,footY+.078,footZ]], [.096,.102,.069,.056,.045], 1.03);

    // In the swing pose the rising heel turns toward camera and exposes the tread.
    const flip=Math.max(.10,lifted);
    const boot=rounded([[-.055,0,-.116],[-.077,.018,-.073],[-.074,.039,.037],[-.058,.061,.159],
      [-.012,.051,.194],[.064,.049,.153],[.075,.026,.037],[.060,.012,-.091],[.022,0,-.126],[-.055,0,-.116]],4);
    const bootPt=([a,b,c])=>[footX+a,footY+b+flip*c*.90,footZ+c*(1-.74*flip)-b*.40];
    shadow(boot.map(bootPt),.89);
    draw(boot.map(bootPt),1.16);
    for(let j=0;j<7;j++){
      const d=-.081+.037*j, dw=(j===0||j===6?.045:.062);
      draw([[-dw,.017,d],[-.016,.031,d+.006],[.009,.030,d-.005],[dw,.020,d+.013]].map(bootPt),.50+.32*lifted);
    }

    const elbow=[side*(.309+.08*flinch+.056*lifted),yShoulder-.27+.15*stride,pitch-.22*stride];
    const wrist=[elbow[0]-side*.031,elbow[1]-.12+.11*lifted,elbow[2]+.20+.11*lifted];
    limb([[side*hw,yShoulder-.02,pitch+.062*side*twist],
      [side*(hw+.076),yShoulder-.111,pitch-.07*stride],elbow,wrist],[.081,.074,.052,.044],1.04);
    line([[wrist[0]-.041,wrist[1],wrist[2]],[wrist[0]-.044,wrist[1]-.082,wrist[2]+.02],
      [wrist[0]+.018,wrist[1]-.097,wrist[2]+.02],[wrist[0]+.047,wrist[1]-.04,wrist[2]],[wrist[0]-.041,wrist[1],wrist[2]]],.85);
  }

  const coat=[
    [-.105,yShoulder+.055,pitch-.043],[-.255,yShoulder+.005,pitch-.067],[-.294,yShoulder-.10,pitch-.094],
    [-.205,yHip+.18,-.16],[-.315-fold,yHip-.063,-.28],[-.46-fold,yHip-.27,-.46],
    [-.306-fold*.68,yHip-.233,-.46],[-.227,yHip-.335,-.43],[-.058,yHip-.402,-.51],
    [.109,yHip-.377,-.42],[.242,yHip-.229,-.37],[.365+fold,yHip-.281,-.47],
    [.426+fold,yHip-.358,-.59],[.395+fold,yHip-.17,-.40],
    [.252,yHip+.081,-.228],[.227,yHip+.294,pitch*.45-.09],[.288,yShoulder-.092,pitch-.09],
    [.232,yShoulder+.006,pitch-.04],[.103,yShoulder+.062,pitch-.055],[-.105,yShoulder+.055,pitch-.043]
  ];
  const contour=rounded(coat,5);
  shadow(contour);
  draw(contour,1.35);
  line([coat[1],[-.08,yShoulder-.11,pitch-.165],[.033,yShoulder-.166,pitch-.18],coat[17]],.80);
  const folds=[
    [coat[2],[-.126,yHip+.314,-.21],coat[8]],
    [coat[2],[-.161,yHip+.205,-.239],coat[5]],
    [coat[16],[.09,yHip+.31,-.23],coat[7]],
    [coat[16],[.188,yHip+.076,-.275],coat[11]],
    [coat[15],[.229,yHip+.042,-.287],coat[12]],
    [[-.034,yShoulder-.151,pitch-.17],[.038,yHip+.20,-.26],coat[9]],
  ];
  folds.forEach((v,i)=>line(v,.50+.32*rand(i+8)));
  for(let k=0;k<8;k++){
    const u=k/9, by=yHip-.334+.45*u, a=mix(.004,.163,u), b=mix(.214,.202,u);
    draw([[a,by,-.426+.18*u],[b,by+.105,-.403+.17*u]],.38+.10*rand(k+5));
    const zx=mix(-.43-fold,-.206,u);
    draw([[zx,by+.055,-.45+.22*u],[zx+.087,by+.143,-.412+.21*u]],.42);
  }

  const ca=Math.cos(head), sa=Math.sin(head), hh=yShoulder+.239;
  const hp=([a,b,c])=>[a*ca+c*sa,hh+b,pitch+c*ca-a*sa];
  const hood=rounded([[-.157,-.099,-.051],[-.177,-.020,-.016],[-.131,.111,-.002],
    [-.016,.224,.017],[.093,.165,.029],[.145,.052,.014],[.174,-.049,-.021],
    [.104,-.132,-.066],[-.005,-.151,-.094],[-.125,-.136,-.075],[-.157,-.099,-.051]],5).map(hp);
  shadow(hood);draw(hood,1.28);
  line([[-.015,.204,-.017],[-.035,.089,-.077],[-.063,.008,-.115],[-.127,-.078,-.084]].map(hp),.68);
  line([[-.153,-.049,-.060],[-.075,-.089,-.120],[.019,-.120,-.135],[.109,-.096,-.091]].map(hp),.62);
  line([[-.095,-.112,-.115],[.014,-.132,-.145],[.095,-.131,-.109]].map(hp),.40);
  if(head>.58){
    const look=ramp(head,.58,1.30);
    line([[.047,.096,.095],[.128,.061,.082],[.152,.008,.077],[.112,-.038,.115],
      [.133,-.075,.072],[.083,-.116,.061]].map(hp),.93*look);
    line([[.079,.024,.115],[.119,.016,.112],[.134,.024,.106]].map(hp),.87*look);
  }

  if(t>=LAND && t<LAND+.52){
    const u=clamp((t-LAND)/.52);
    for(let j=0;j<27;j++){
      const h=rand(j+518), angle=rand(j+222)*TAU;
      const r=.18+u*(.21+.73*h), v=Math.sin(u*Math.PI)*h*.19;
      const dx=Math.cos(angle), dz=Math.sin(angle);
      draw([[r*dx,v,r*dz],[(r+.055)*dx,v+.015,(r+.055)*dz]],(1-u)*.74);
    }
  }
}
// Mapped to measured attacks in the forest phrase: three spaced landings, then
// three close hits. Keeping the map explicit preserves sync when seeking.
export const TREE_GROUPS=[
  [12.06,12.90,13.76,14.46,14.62,14.82],
  [15.50,16.38,17.16,18.00,18.20,18.40],
  [19.54,20.60,21.28,21.86,22.02,22.22],
  [22.92,23.70,24.66,27.22,27.44,27.62],
];
const ROOTS=TREE_GROUPS.flat();
function forest(t,camera,stroke,f) {
  if(t<ENTER-.16)return;
  const draw=(p,w)=>worldStroke(p,camera,stroke,w);
  // Distant trunks rise out of the vanishing point in the first few accents.
  for(let i=0;i<34;i++){
    const wave=ROOTS[Math.floor(i/4)]-.05;
    const u=ramp(t,wave,wave+.19);
    if(u<=0)continue;
    const z=36+rand(i+793)*47, side=i%2===0?-1:1;
    const x=center(z)+side*(1.9+rand(i+72)*13);
    const h=(4.1+4.0*rand(i+636))*u;
    const ridge=.13+rand(i+37)*.63;
    draw([[x,0,z],[x+.17,h*.56,z],[x+ridge,h,z]],.26*u);
    if(u>.3)draw([[x+.17,h*.56,z],[x+.87*side,h*.74,z]],.18*u);
  }
  const fallBase = 26.0;
  for(let i=92;i>=0;i--){
    const side=i%2===0?-1:1;
    const n=Math.floor(i/2);
    const z=1.7+1.23*n+rand(i+41)*1.6;
    if(z<camera.z-.9)continue;
    const born=ROOTS[Math.min(ROOTS.length-1,Math.floor(n*.64))];
    const approach=clamp((t-born+.135)/.135);
    if(approach<=0)continue;
    const airborne=(1-approach*approach)*(6.1+rand(i+282)*2.1);
    const landingAge=t-born;
    const settle=landingAge<0?0:Math.exp(-landingAge*12)*Math.sin(landingAge*45)*.15;
    const growth=ramp(t,born-.135,born-.068);
    const row=(n%4===0 ? 1.95:2.24)+rand(i+61)*2.10;
    const x=center(z)+side*row;
    const h=(3.25+3.75*rand(i+33))*(n%5===0?.81:1);
    const radius=.07+.17*rand(i+93);
    const bend=.26*(rand(i+22)-.5)+.19*side;
    const lean = bend+.024*Math.sin(t*.96+i)+.017*f.hat+settle*.61;
    const pt=(u,lateral=0,long=0)=>[x+lean*u*u+lateral*radius*(1-.83*u)+.030*Math.sin(u*8.6+i)*u, airborne + h*u + settle*u, z+long+.15*u*u*side];
    const depth=clamp((z-camera.z+1)/7);
    const w=growth*(.27+.21*(1-depth)+.18*rand(i+72)+.15*(landingAge>=0?Math.exp(-landingAge*10):0));
    for (const b of [-1,-.57,.14,.65,1]) draw(seq(14,u=>pt(u*growth,b)),w*(b===1||b===-1?1.18:.70));
    for (let j=0;j<6;j++){
      const u=.28+j*.102+rand(i+j*49+169)*.064;
      if(u>growth)continue;
      const age=ramp(growth,u,u+.26);
      const [x0,y0,z0]=pt(u,(j%2?1:-1)*.52);
      const dir=j%2?1:-1, len=(.43+rand(i+j*17)*.90)*age;
      const dx=len*dir, dy=len*(.26+rand(i+j+233)*.42), dz=(rand(i*j+22)-.5)*len*1.5;
      const tip=[x0+dx,y0+dy,z0+dz];
      const elbow=[x0+dx*.61,y0+dy*.57,z0+dz*.6];
      draw([[x0,y0,z0],elbow,tip],w*.91);
      draw([elbow,[tip[0]-dx*.21,tip[1]+len*.24,tip[2]-.18]],w*.74);
      if(j%2===0)draw([tip,[tip[0]+dir*.11,tip[1]+len*.27,tip[2]+.15]],w*.47);
    }
    if(landingAge>=0 && landingAge<.47){
      const u=landingAge/.47;
      for(let j=0;j<8;j++){
        const angle=rand(i*59+j+21)*TAU,d=.11+u*(.35+rand(j+i*17)*.7);
        const dx=d*Math.cos(angle),dz=d*Math.sin(angle);
        const dy=Math.sin(u*Math.PI)*rand(i+j*173+48)*.3;
        draw([[x+dx,dy,z+dz],[x+dx+.065*Math.cos(angle),dy+.02,z+dz+.10*Math.sin(angle)]],
          (.81-.65*u)*(1-u));
      }
    }
    for(let j=0;j<3;j++){
      const a = i*47+j*17, u = (j+.5)/8*growth, p=pt(u,.47);
      draw([p,[p[0]-.13*rand(a),p[1]-.14*rand(a+41),p[2]-.09]],w*.76);
    }
  }
  // The hero ducks below a trunk that rotates about its actual root. The
  // camera, path and forest remain in the same coordinate system.
  const form=ramp(t,16.76,17.02);
  if(form>0){
    const fall = (1-Math.cos(Math.PI*.5*clamp((t-FALL)/.82)))*1.36;
    const h=6.9, baseX=center(fallBase)-2.38;
    const beam=(u, lateral=0,long=0)=>[baseX+Math.sin(fall)*u*h+.35*u*u+lateral*.20*(1-.76*u),
      Math.cos(fall)*u*h+.15*Math.sin(u*Math.PI),fallBase-.6*u+long];
    for(let i=-3;i<=3;i++)draw(seq(29,u=>beam(u*form,i/3,(i%3)*.035)),form*(i===0?.80:.62));
    for(let j=0;j<9;j++){
      const u=(j+.75)/10;
      if(u>=form)continue;
      const [x,y,z]=beam(u);
      const d=j%2===0?1:-1;
      draw([[x,y,z],[x+.34+d*.53*Math.cos(fall),y+.21-d*.53*Math.sin(fall),z+d*.44],
        [x+.61+d*.91*Math.cos(fall),y+.45-d*.76*Math.sin(fall),z+d*.86]],.65*form);
    }
    // A single, unidentified white cutting trace passes through the trunk.
    // The full machine belongs to a later block, not this opening.
    const sliceAge=t-(FALL+.13);
    if(sliceAge>=0 && sliceAge<.52){
      const u=ease(sliceAge/.23), glow=(1-ease((sliceAge-.16)/.36))*(.8+.2*f.snap);
      draw(seq(22,v=>[baseX-1.6+u*v*5.2,.51+u*v*.44,fallBase+.5-u*v*1.52]),1.26*glow);
    }
    if(t>=FALL+.42 && t<FALL+2.10) {
      const age=t-FALL-.42;
      for(let j=0;j<39;j++){
        const d=rand(157+j), p=rand(321+j);
        const [x,y,z]=beam(.29+.61*p);
        const xx=x+d*.75*age, yy=Math.max(.07,y+d*age*.67-age*age*.58), zz=z+(rand(j+55)-.4)*age*2;
        draw([[xx,yy,zz],[xx+.07+.14*d,yy+.024,zz-.088]],.66*(1-age/1.68)*(.76+.24*f.hat));
      }
    }
  }
}

function inkDust(t,camera,stroke,f){
  // Small streaks from the original treatment: sparse in quiet sections,
  // with a short beat-driven scatter rather than constant static noise.
  const trail = t<ENTER ? STAMPS.concat(ROAD_HITS.map(([at])=>at)) : ROOTS;
  const hit = trail.reduce((last,at)=>at<=t&&at>last?at:last,-2);
  const age=t-hit;
  if(age<0 || age>.55) return;
  const v=age/.55;
  const active=t>=ENTER;
  for(let i=0;i<(active?51:31);i++){
    const r=rand(i+351+Math.round(hit*100));
    const d=rand(i+730)*rand(i+106)*17 + .42;
    const z=camera.z+d+.24*v;
    const side=i%2===0?-1:1;
    const x=center(z)+side*(.45+3.45*r)*(1+.17*v);
    const y=rand(i+143)*(active?2.45:.24)*(.55+.45*Math.sin(v*Math.PI));
    const len=.027+.094*rand(i+272)*(1+f.hat*.85);
    worldStroke([[x,y,z],[x+len*side,y+.018*(r-.5),z-.080]],camera,stroke,
      (1-v)**1.55*(.24+.35*r)*(active?1:.86));
  }
}

const CONT_START=12;
export const FLIGHT_GROUPS=[
 [12.06,12.90,13.76,14.46,14.62,14.82],
 [15.50,16.38,17.16,18.00,18.20,18.40],
 [19.54,20.60,21.28,21.86,22.02,22.22],
 [23.50,24.06,24.66,27.22,27.44,27.62],
];
const FLIGHT_BEATS=FLIGHT_GROUPS.flat();
const railAfter=t=>{
  const u=Math.max(0,t-CONT_START);
  const a=u-1.42*(1-Math.exp(-u/1.42));
  return a*2.39+7.13*ramp(t,23.72,29.52);
};
const WORLD_JOIN=10.48;
const pullBack=t=>smoother(t,23.72,26.50);
export function sharedRail(t,z) {
  const arrive=ramp(t,WORLD_JOIN,11.50)*(1-ramp(t,12.58,14.18));
  return mix(z,(t-12)*.86,arrive);
}
export function continuationCamera(t,f) {
  const z=railAfter(t), blend=ramp(t,12,13.75), breathe=ramp(t,14.02,15.50);
  const glide=ramp(t,22.22,23.50)-ramp(t,24.06,24.66);
  const dip=ramp(t,23.83,24.25)-ramp(t,25.22,26.98);
  const rumble=ramp(t,24.06,24.21)*(1-ramp(t,24.42,25.02));
  const sway=breathe*(.51*Math.sin((t-14.02)*1.12)+.24*Math.sin((t-14.02)*2.1));
  return levelHandoff(t,{z, x:blend*(center(z+4)+sway+.09*f.side),
    height:2.56+blend*(-1.30+.24*Math.sin(t*.83)+.115*f.kick+.37*glide-.39*dip),
    horizon:.345+blend*(.057+.039*Math.sin(t*1.14)+.046*glide-.077*dip),
    bank:blend*(-.11*Math.sin(t*1.03)+.045*f.side+.047*rumble*Math.sin(t*34)),
    yaw:blend*(.044*Math.sin(t*.71)-.019*f.side),
    lens:1+blend*(.072+.035*f.kick+.10*glide+.17*dip), follow:1, power:blend*f.kick});
}

const CLOSE=(z,c)=>ramp(z-c.z,-.92,-.42);
function forestRamp(t,c,stroke,mask,m,foldRoof=false,roofVeil=1){
  const blend=ramp(t,foldRoof?11.57:12,13.46);
  const alpha=(z)=>CLOSE(z,c)*blend/(1+.044*Math.max(0,z-c.z));
  const objects=[];
  for(let i=0;i<140;i++){
    const s=i%2===0?-1:1, b=Math.floor(i/2);
    const roof=foldRoof&&b>=27&&b<=34;
    const z=roof?31.20+(b-27)*1.23+(s===-1?-.06:.06):2.2+b*.88+rand(i+162)*.89;
    if(z<c.z-.80||z>c.z+28)continue;
    const x=center(z)+s*(roof?5.0+.54*Math.sin((b-27)*.73):1.84+rand(i+22)**1.4*4.77);
    const cue=roof?[16.38,17.16,18.00,18.20,18.40,19.54,20.60,21.28][b-27]:
       FLIGHT_BEATS[Math.min(FLIGHT_BEATS.length-1,Math.floor(b*.53))];
    objects.push({i,z,x,s,cue,roof,b});
  }
  objects.sort((a,b)=>b.z-a.z);
  for(const {i,z,x,s,cue,roof,b} of objects){
    const rise=ramp(t,cue-.29,cue+.095), life=alpha(z)*rise*(roof?roofVeil:1);
    if(life<.001)continue;
    const h=roof?6.74+.37*rand(i+260):3.12+rand(i+260)*3.59, offset=(1-rise)**2*5.45, r=.10+.21*rand(i+858),
      slope=s*(.17+.5*rand(i+768)), roll=.56*Math.sin(z*.79);
    const shock=t>=cue?Math.sin((t-cue)*30)*Math.exp(-(t-cue)*11):0;
    const hinge=roof?[24.06,24.24,24.46,24.66,25.22,25.98,26.56,27.22][b-27]+(s>0?.09:0):0;
    const fold=roof?smoother(t,hinge-.08,hinge+.62):0;
    // Rotate each anchored trunk towards the same ridge, tapering before
    // contact so the two roof slopes meet without crossing into an X.
    const tip=center(z)+s*.105, dx=(tip-x)*fold;
    const apex=roof?5.36+.19*Math.sin((b-27)*.47):0;
    const P=foldRoof?(u,j=0,d=0)=>[x+dx*Math.pow(u,1.10)+(1-fold)*(slope+.21*shock)*u*u+
      .072*Math.sin(u*8.6+i)*u+j*r*(1-u*.77),mix(h,apex,fold)*u+offset,z+(roll*.43)*u*(1-fold)+d]
      :(u,j=0,d=0)=>[x+(slope+.21*shock)*u*u+.083*Math.sin(u*8.6+i)+j*r*(1-u*.77),
        h*u+offset,z+(roll*.43)*u+d];
    const plot=(p,w)=>worldStroke(p,c,stroke,w*life);
    const faceL=seq(20,u=>P(u,-1,-.027)), faceR=seq(20,u=>P(1-u,1,-.014));
    mask(faceL.concat(faceR).map(p=>project(c,...p)),.93*life);
    plot(faceL,1.04);plot(faceR,.92);
    for(let j=0;j<7;j++){
      const lo=.40*rand(i*19+j+87), hi=mix(lo+.1,1,rand(i+j*18+13)), side=rand(i*4+j)*1.9-.95;
      plot(seq(22,u=>P(mix(lo,hi,u),side+.07*Math.sin(u*14+j),-.055)),.32+.34*rand(j+i));
    }
    for(let j=0;j<8;j++){
      const u=.29+j*.094+rand(i+j*7+123)*.030, base=P(u), sig=j%2===0?-1:1,
        reach=(.22+rand(i+j*12+82)*1.61)*(1-u*.38)*(1-fold*.62), length=reach*mix(.52,1,rand(i+j+59));
      const b=[base[0]+sig*reach*.51,base[1]+length*.48,base[2]+.16*sig];
      const end=[b[0]+sig*reach*.54,b[1]+length*.35,b[2]+.47*roll];
      plot([base,b,end],.73);
      plot([b,[b[0]+sig*reach*.24,b[1]+length*.42,b[2]+.11],[end[0],end[1]+length*.39,end[2]-.16]],.53);
      if(j%2===0)plot([end,[end[0]+sig*.18,end[1]+length*.31,end[2]-.18]],.42);
    }
    for(let j=0;j<5;j++){
      const a=j*TAU/5+roll, len=r*(.81+rand(j+i)*3.11);
      plot([P(.03,Math.cos(a),Math.sin(a)*r),[x+len*.60*Math.cos(a),offset+.057,z+len*.60*Math.sin(a)],
       [x+len*Math.cos(a),offset+.017,z+len*Math.sin(a)]],.65);
    }
    if(roof&&t>=hinge+.52&&t<hinge+1.01){
      const p=P(.93);stampImpact(i,t-hinge-.52,p[0],p[2],c,stroke,m,life*.85);
    }
    if(i%3===0 && t>=cue && t-cue<.39 && z-c.z<9)stampImpact(i,t-cue,x,z,c,stroke,m,life*.73);
  }
}

const FALL_CUES=[24.06,24.24,24.46,24.66,25.22,25.98,26.56,27.22,27.44,27.62];
export const EYE_CUES=Object.freeze({fall:24.06, lift:27.62, eye:29.26, blinkA:30.70, blinkB:33.78, spin:35.14, cross:36.94});
const smoother=(t,a,b)=>{
  const u=clamp((t-a)/(b-a));
  return u*u*u*(10+u*(-15+6*u));
};
const lp=([a,b],[c,d],u)=>[mix(a,c,u),mix(b,d,u)];
const degree=(r)=>r*TAU;
function smallRunner(m,c,stroke,mask,roof=false){
  const t=m.t;
  const enter=ramp(t,12.25,12.86), sprint=ramp(t,12.86,14.18);
  const visible=enter*(1-ramp(t,roof?26.83:25.98,roof?28.30:27.30));
  if(!visible)return;
  const z=roof?Math.min(43,railAfter(t)+mix(1.59,7.88,sprint)):railAfter(t)+mix(1.59,15.2,sprint);
  const x=center(z)+.21*Math.sin(t*1.1)*sprint;
  const [X,Y]=project(c,x,.055,z), Q=project(c,x,1.92,z);
  const k=Math.abs(Y-Q[1])*.68;
  const drop=.67*(1-ramp(t,12.28,12.82)), duck=ramp(t,12.72,12.94)*(1-ramp(t,12.94,13.33));
  const cross=ramp(t,12.82,13.56)-ramp(t,13.56,14.74);
  const tilt=.095*Math.sin((t-13)*4.7)*sprint+.23*duck;
  inkHero(m,stroke,mask,{x:X,y:Y-k*.41-drop+.099*duck,k,roll:tilt,
    yaw:mix(.63,3.10,sprint)-.89*cross,lean:.19*sprint,gait:sprint*.98,pose:.62*duck,
    reach:.23*duck,light:visible*1.16});
  if(duck>0)stampImpact(11,t-12.72,x,z,c,stroke,m,duck*1.23);
}

function eyeTime(t){
  // Re-time the original blink curve, without replacing it. The two
  // closures fall on audio attacks, not a regular free-running timer.
  const a=EYE_CUES.blinkA,b=EYE_CUES.blinkB;
  const near=t<(a+b)/2?a:b;
  const time=t-near;
  // Ease past the closure so even the phone preview shows it clearly.
  return (t-a-Math.sign(time)*.064*Math.exp(-Math.abs(time)*4)*ramp(Math.abs(time),0,.070))*4.7/(b-a);
}
const pupilWorld=(look)=>[.5+.065*Math.sin(look*.83),.5+.025*Math.sin(look*1.3)];
export function eyePose(m){
  const {t}=m, phase=eyeTime(t), spin=smoother(t,EYE_CUES.spin,EYE_CUES.cross);
  const move=smoother(t,27.82,32.72), returnCenter=smoother(t,32.72,35.14);
  const cx=.5+mix(-.117,.087,move)*(1-returnCenter)+.024*Math.sin(t*2.7)*(1-spin)*move;
  const cy=.505+.034*Math.sin((t-29)*1.3)*(1-spin);
  const z=(.86+.018*m.kick)*Math.exp(spin*2.82);
  const roll=(1-spin)*.064*Math.sin((t-29)*1.30)+spin*.31;
  const [ix,iy]=pupilWorld(phase);
  const co=Math.cos(roll), si=Math.sin(roll);
  const map=([x,y])=>{
    const a=(x-.50-(ix-.5)*spin)*z;
    const b=(y-.50-(iy-.5)*spin)*z;
    return [cx+co*a-si*b,cy+(si*a+co*b)*4/3];
  };
  return {phase,spin,map,cx,cy,ix,iy};
}
function ringTunnel(m,stroke,pose){
  const t=m.t, first=36.46, alpha=ramp(t,first,37.46);
  if(!alpha)return;
  const travel=.53*(t-first)+.092*Math.sin((t-first)*2.12);
  const cx=.5+.041*Math.sin((t-36.94)*1.37)*alpha, cy=.505+.065*Math.sin((t-36.94)*.85)*alpha;
  const rich=1-ramp(t,40.90,41.76)*.39;
  const grain=(i,j)=>rand(i*49+j*71+18);
  for(let i=0;i<27;i++){
    const u=frac(i/27-travel), r=.033*Math.exp(3.13*u)*(1+.047*m.kick)*1.22;
    const centerX=cx+(pose.cx-cx)*(1-alpha), centerY=cy+(pose.cy-cy)*(1-alpha);
    const y0=centerY+(1-u)*.040*Math.sin(5.5*u+t*2.12);
    const x0=centerX+(1-u)*.043*Math.cos(4.5*u+t*1.57);
    const opacity=(Math.sin(u*Math.PI)**1.39)*alpha*rich*(.47+.40*m.kick)*(.72+.28*Math.sin(u*19+t*1.2)**2);
    for(let k=0;k<(i%3===0?3:2);k++){
      const radius=r+k*.0037;
      stroke(seq(96,v=>{
        const angle=degree(v);
        return [x0+radius*Math.cos(angle),y0+radius*4/3*Math.sin(angle)];
      }),opacity*(k===0?1:k===1?.59:.32));
    }
    for(let j=0;j<7;j++){
      const a=degree(j/7+.012*i)+travel*1.75, b=radiusTick(r,grain(i,j),m.hat);
      stroke([[x0+r*Math.cos(a),y0+r*4/3*Math.sin(a)],[x0+b*Math.cos(a+.02),y0+b*4/3*Math.sin(a+.02)]],
        opacity*.55);
    }
  }
  for(let i=0;i<26;i++){
    const theta=rand(i+194)*TAU+travel*.87, u=frac(rand(i*13+1)-travel*.32), r=.045+.73*u*u;
    const d=.02+.17*u*(.39+.61*m.hat);
    stroke([[cx+Math.cos(theta)*r,cy+Math.sin(theta)*r*4/3],[cx+Math.cos(theta)*(r+d),cy+Math.sin(theta)*(r+d)*4/3]],
       alpha*(.12+.40*m.snap)*Math.sin(Math.PI*u));
  }
}
function radiusTick(r,n,hit){return r+.005+r*(.03+.09*n+.06*hit);}

function forestEye(m,c,stroke){
  const t=m.t;
  if(t<22.02)return;
  const pose=eyePose(m), {spin,phase,map}=pose;
  const reveal=ramp(t,27.90,29.52), canopy=ramp(t,22.02,23.5);
  const pull=smoother(t,27.62,30.12);
  const pass=1-ramp(t,36.46,37.46);
  const f={bass:m.energy*.67,kick:m.kick*.57,drop:m.snap*.13,portalFocus:t>=34.90};
  const geometry=eye(phase,f);
  // Individual woodgrain fibers get stable identities. Each one follows
  // its tree while it falls, and becomes that exact lid contour on the rise.
  if(pull<1)for(let k=0;k<24;k++){
    const layer=k>>1, inward=k%2===0?-1:1;
    const s=layer<6?-1:1, j=layer%6;
    const cue=FALL_CUES[(layer*3+(k%2))%FALL_CUES.length];
    const collapse=smoother(t,cue-.11,cue+.63);
    const z=36.7+(layer%6)*1.37+(k%2)*.49+(s===-1?1.26:0);
    const bx=center(z)+s*(3.32+j*.72+.49*rand(k+209));
    const h=5.1+j*.235+.60*rand(k+198);
    const ucurve=(u)=>{
      const bend=(1-Math.cos(u*Math.PI*.5));
      const qx=bx+(-s*h*.32*collapse+bend*s*.26)*u;
      const qy=.10+h*(1-collapse*.81)*u+.085*Math.sin(u*11+k);
      const qz=z+1.29*collapse*u;
      const [x0,y0]=project(c.z>qz+1?{...c,z:qz+1}:c,qx,qy,qz);
      // The trees bow into a legible half-circle before they lift. Root
      // ends stay on the ground until their individual attack.
      const th=(.16+.68*(k+.5)/24)*Math.PI;
      const arcX=.49+.47*Math.cos(th)*(1-.32*u);
      const arcY=.67-.40*Math.sin(th)*u+.023*Math.sin(u*9+k*.38);
      const arch=ramp(t,24.06,27.44)*collapse;
      return [mix(x0,arcX,arch),mix(y0,arcY,arch)];
    };
    const source=seq(100,ucurve);
    const to=geometry[k].map(map);
    const life=canopy*(.52+.32*rand(k+76));
    const lookWeight=k%2===0?1.18:.97;
    // Right-side logs point toward the center before unfolding the same
    // left-to-right lid parameter; reversal avoids a knot halfway over.
    const orient=s===-1?source:source.toReversed();
    stroke(orient.map((p,i)=>lp(p,to[i],pull)),mix(life,lookWeight,pull)*pass);
    for(let j=0;j<5;j++){
      const offset=(j-2.1)*.0046;
      stroke(orient.map((p,i)=>lp([p[0]+offset,p[1]+offset*.73],to[i],pull)),
        life*(.16+rand(j+k*19)*.26)*(1-pull));
    }
    for(let b=0;b<5;b++){
      const u=.42+b*.104, v=u+.033+.04*rand(k+b*12);
      const p=ucurve(u), q=ucurve(v);
      const side=(k+b)%2===0?1:-1, reach=(.043+rand(k*4+b+91)*.078)*(1+collapse*.13);
      const base=to[Math.floor((s===-1?u:1-u)*100)], tip=[base[0]+side*.023,base[1]+inward*.040];
      stroke([lp(p,base,pull),lp(q,[base[0]+side*.008,base[1]+inward*.012],pull),
        lp([q[0]+side*reach,q[1]-.061-.05*rand(k+b)],tip,pull)],life*(.7-pull*.61));
    }
  }
  const chips=ramp(t,24.06,25.22)*(1-ramp(t,27.62,30.70));
  if(chips>0)for(let i=0;i<36;i++){
    const u=frac(rand(i*11+57)+t*(.26+rand(i+19)*.4));
    const a=rand(i*17+2)*TAU+.41*Math.sin(t*.85);
    const r=(.17+.28*rand(i*19))*(.48+u*.88);
    const x=mix(.50,pose.cx,pull)+r*Math.cos(a), y=mix(.56,pose.cy,pull)+r*.53*Math.sin(a)-.070*u;
    const d=.002+.011*m.hat+.004*rand(i+5), w=.19+.65*m.snap;
    stroke([[x,y],[x+d*Math.cos(a),y+d*Math.sin(a)]],chips*w*Math.sin(Math.PI*u));
  }
  for(const [i,l] of geometry.entries()){
    if(i<24&&pull<1)continue;
    const outer=i>=geometry.length-24;
    const opacity=(i<24?(i%2===0?1.18:.97):outer?.23+.17*m.mid:.53+.18*m.hat)*(i<24?1:reveal)*pass;
    if(opacity<.003)continue;
    const line=l.map(p=>{
      if(i<24||outer||spin<=.001)return map(p);
      const dx=p[0]-pose.ix, dy=p[1]-pose.iy, r=Math.hypot(dx,dy);
      const twist=spin*4.65*Math.exp(-r*5.7), cs=Math.cos(twist), sn=Math.sin(twist);
      return map([pose.ix+dx*cs-dy*sn,pose.iy+dx*sn+dy*cs]);
    });
    stroke(line,opacity);
  }
  ringTunnel(m,stroke,pose);
}


function continueFlight(m,stroke,mask){
  const t=m.t, c=continuationCamera(t,m), flow=ramp(t,12,13.77);
  const scene=1-ramp(t,27.44,30.12);
  const landStroke=(p,w)=>stroke(p,w*scene);
  const landMask=(p,w)=>mask(p,w*scene);
  if(t>30.12)return forestEye(m,c,stroke);
  // The last frame of the approved intro projects this same road and the same
  // twelve prints with the same lens. No image dissolve or camera replacement.
  if(flow<1)path(t,c,(p,w)=>stroke(p,w*(1-flow)),m);
  if(flow>0)brokenTrail(t,{...c,follow:flow},landStroke,m);
  const quiet=1-.52*flow;
  for(let i=0;i<STAMPS.length;i++)footprint(i,t,c,landStroke,m,0,quiet);
  for(let i=0;i<FLIGHT_BEATS.length;i++){
    const time=FLIGHT_BEATS[i], z=railAfter(time)+2.22+(i===0?-.75:.34*rand(i+59));
    const age=t-time;
    if(age<0||z<c.z-.4)continue;
    const gain=flow*(.46+.47*Math.exp(-age*2.62));
    footprint(i+12,t,c,landStroke,m,1,gain,{time,z});
  }
  forestRamp(t,c,landStroke,landMask,m);
  smallRunner(m,c,landStroke,landMask);
  inkDust(t,c,(p,w)=>landStroke(p,w*.83*flow),m);
  forestEye(m,c,stroke);
}


// A single world renderer covers the former cut at 12 seconds.
export function roofCamera(t,f) {
  const base=t<12?introCamera(t,f):continuationCamera(t,f);
  const u=pullBack(t), railEnd=railAfter(23.72), coast=smoother(t,26.50,30.60);
  const z=sharedRail(t,base.z);
  return {...base, z:mix(z,railEnd-5.8-1.42*coast,u),
    x:mix(base.x,center(31.20),u),
    height:mix(base.height,3.54+.43*coast,u),horizon:mix(base.horizon,.439+.026*coast,u),
    bank:mix(base.bank,0,u),yaw:mix(base.yaw,0,u),
    lens:mix(base.lens,1.02,u),follow:1,
    power:mix(base.power,.60*f.kick,ramp(t,10.48,12.46))};
}
function continuousForest(m,stroke,mask,withEye){
  const t=m.t,c=roofCamera(t,m);
  const transition=withEye?smoother(t,27.62,30.32):0;
  if(transition===1)return ovalEye(m,c,stroke);
  const plot=(p,w)=>stroke(p,w*(1-transition));
  const occlude=(p,a)=>mask(p,a*(1-transition));
  // Same seeded ground before, during and after 12 s. No road overlay or
  // second grid. Existing marks go behind the moving lens in world space.
  brokenTrail(t,c,plot,m);
  for(let i=0;i<INTRO_STAMPS.length;i++)footprint(i,t,c,plot,m,1);
  for(let i=0;i<FLIGHT_BEATS.length;i++){
    const time=FLIGHT_BEATS[i], z=railAfter(time)+2.22+(i===0?-.75:.34*rand(i+59));
    const age=t-time;
    if(age<0||z<c.z-.4)continue;
    const gain=.43+.42*Math.exp(-age*2.52);
    footprint(i+12,t,c,plot,m,1,gain,{time,z});
  }
  forestRamp(t,c,plot,occlude,m,true,withEye?1-smoother(t,27.14,28.68):1);
  smallRunner(m,c,plot,occlude,m,true);
  inkDust(t,c,(p,w)=>plot(p,w*ramp(t,11.57,13.46)*.83),m);
  if(withEye)ovalEye(m,c,stroke,mask);
}

const cross2=([x,y],[a,b])=>x*b-y*a;
const sub2=([x,y],[a,b])=>[x-a,y-b];
function roofTriangle(r,c) {
  const z=31.20+2.42*r;
  const x=center(z), width=5.0+.12*r;
  const floor=.08+.21*r, top=5.36+.13*r;
  return [
    project(c,x,floor+(top-floor),z),
    project(c,x+width,floor,z),
    project(c,x-width,floor,z)
  ];
}
// Rays intersect the actual gable, giving every old outer-eye vertex an
// ordered partner, so the three corners round out instead of dissolving.
export function triangularRay(vertices,theta) {
  const p=vertices.reduce(([x,y],[a,b])=>[x+a/3,y+b/3],[0,0]);
  const d=[Math.cos(theta),Math.sin(theta)];
  let nearest=Infinity;
  for(let i=0;i<3;i++){
    const a=vertices[i], b=vertices[(i+1)%3], e=sub2(b,a), den=cross2(d,e);
    if(Math.abs(den)<1e-8)continue;
    const q=cross2(sub2(a,p),e)/den,u=cross2(sub2(a,p),d)/den;
    if(q>0&&u>=-1e-6&&u<=1+1e-6)nearest=Math.min(nearest,q);
  }
  return nearest===Infinity?p:[p[0]+nearest*d[0],p[1]+nearest*d[1]];
}

function ovalEye(m,c,stroke,mask=()=>{}){
  const t=m.t;
  if(t<26.62)return;
  const transfer=smoother(t,27.62,30.32), light=ramp(t,26.62,27.76);
  const lids=ramp(t,28.96,30.22), iris=ramp(t,29.24,30.32);
  const pose=eyePose(m), {phase,spin}=pose, pass=1-ramp(t,36.46,37.46);
  const balance=1-spin;
  // Same source geometry and white-ink perturbation as the deployed eb06d5e
  // Pages demo. Feed the local track's three frequency measures to it.
  const bass=.58+.35*m.kick, mid=.51+.44*m.mid, treble=.53+.44*m.hat;
  const lines=pagesEye(phase,{bass,portalFocus:t>=35.14});
  const zoom=(mix(1.08,1.0,spin)+.115*Math.sin((t-29.54)*1.49)*(1-spin)+.089*m.kick*(1-spin))*Math.exp(spin*2.82);
  const roll=(.095*Math.sin(t*1.12)+.038*m.side+.020*m.snap*Math.sin(t*24))*balance+.31*spin;
  const co=Math.cos(roll), si=Math.sin(roll);
  const px=pose.ix, py=pose.iy;
  const deform=(p,i,j,part)=>{
    let [x,y]=p;
    if(part==='iris'&&spin>0){
      const vx=x-px,vy=y-py,twist=spin*4.65*Math.exp(-Math.hypot(vx,vy)*5.7);
      const cs=Math.cos(twist),sn=Math.sin(twist);
      x=px+vx*cs-vy*sn;y=py+vx*sn+vy*cs;
    }
    const a=(x-.5-(px-.5)*spin)*zoom, b=(y-.5-(py-.5)*spin)*zoom;
    const wave=i*.9+j*.085+t*.8;
    const dx=Math.sin(wave)*(mid*.009+bass*.004);
    const dy=Math.cos(wave*1.8)*treble*.008;
    const shape=part==='iris'?4/3:1.13;
    return [pose.cx+co*a-si*b+dx,pose.cy+(si*a+co*b+dy)*shape];
  };
  if(transfer>0&&transfer<1){
    const R=roofTriangle(.49,c);
    const lid=seq(120,u=>{const a=degree(u);return lp(triangularRay(R,a),[pose.cx+.449*Math.cos(a),pose.cy+.272*Math.sin(a)],transfer);});
    mask(lid,smoother(t,27.92,29.88)*.99);
  }
  if(pass>.001){
    const border=lines.length-24;
    for(let i=0;i<lines.length;i++){
      const side=i<24?'lid':i>=border?'rim':'iris';
      const hue=.35+.6*(i%7)/6;
      const w=hue*(.80+.42*bass)*(side==='iris'?.32:side==='lid'?1.04:.75);
      if(side==='rim'){
        const tri=roofTriangle((i-border)/23,c);
        const points=lines[i].map((p,j)=>{
          const to=deform(p,i,j,'rim');
          if(transfer===1)return to;
          const from=triangularRay(tri,degree(j/120));
          return lp(from,to,transfer);
        });
        stroke(points,w*light*pass*(.54+.46*transfer));
      }else{
        const open=side==='lid'?lids:iris;
        if(open>.001)stroke(lines[i].map((p,j)=>deform(p,i,j,side)),w*open*pass);
      }
    }
  }
  // The actual iris is an engraving: black pupil, ragged limbus and
  // branching fibres. High-frequency accents illuminate local marks only.
  if(iris>0&&pass>.005){
    const layers=iris*pass;
    const projectI=(r,a,j)=>{
      const wob=.005*Math.sin(a*7+j*.14)+.003*Math.cos(a*17+t*1.3);
      return deform([px+(r+wob)*Math.cos(a),py+(.94*r+wob)*Math.sin(a)],0,j,'iris');
    };
    const opens=1-.78*Math.max(Math.exp(-((t-30.70)**2)/.031),Math.exp(-((t-33.78)**2)/.033));
    const radius=.035+.016*spin, irisR=.136+.015*m.mid;
    const draw=(pts,w)=>{
      const p=pts.filter(pt=>Math.abs(pt[0]-.5)<1.07&&Math.abs(pt[1]-.5)<1.07);
      if(p.length>1)stroke(p,w*layers*opens);
    };
    for(let i=0;i<122;i++){
      const A=degree(i/122), U=rand(i*17+2), W=rand(i*19+3);
      const thin=.20+W*.63, R=irisR-.007+.012*U;
      const out=seq(12,u=>projectI(mix(radius+.006,R,u),A+.105*Math.sin(u*9+i*.73)*u+.053*Math.sin(u*22+i),i));
      if(i%4===0)draw(out.slice(1,7),thin*1.15);
      draw(out.slice(i%3===0?0:3,11),thin*(.54+.77*Math.max(0,Math.sin(A+.62))));
      if(i%3===0){
        const T0=out[7];
        draw([T0,projectI(R*.86,A-.037,i+22),projectI(R*.90,A-.016,i+35)],thin*.74);
      }
    }
    for(let j=0;j<7;j++){
      const r=irisR-.010+j*.0032;
      draw(seq(101,u=>projectI(r,degree(u),j*7)),.42+.47*rand(j));
    }
    const black=seq(96,u=>projectI(radius,degree(u),0));
    if(opens>.63)mask(black,layers*.99);
    draw(black,1.42);
    for(let j=0;j<13;j++){
      const a=3.57+j*.098;
      draw(seq(27,u=>projectI(radius+.026+j*.002, a+u*.36+Math.sin(j)*.02,j)),.44+.24*m.hat);
    }
    const focal=ramp(t,30.26,30.63)*(1-ramp(t,35.54,36.16));
    if(focal>.02){
      const p=projectI(.058,4.0,0);
      draw(seq(28,u=>[p[0]+.018*zoom*Math.cos(degree(u)),p[1]+.009*zoom*Math.sin(degree(u))]),1.43*focal);
    }
  }
  // Seed the actual tunnel with rings visible inside the pupil before the
  // camera crosses it. They disappear only as the established tunnel is lit.
  const inside=ramp(t,36.16,36.46)*(1-ramp(t,37.14,37.46));
  if(inside>0){
    const pupil=pose.map([pose.ix,pose.iy]), span=Math.min(.71,.086*Math.exp(pose.spin*2.69));
    const time=(t-36.16)*.65;
    for(let i=0;i<15;i++){
      const u=frac(i/15-time), r=span*(.12+.87*u*u);
      const ox=.016*u*Math.sin(t*2.41+i*.067), oy=.011*u*Math.cos(t*2.62);
      stroke(seq(75,q=>[pupil[0]+r*Math.cos(TAU*q)+ox,pupil[1]+r*4/3*Math.sin(TAU*q)+oy]),
        inside*Math.sin(u*Math.PI)**.88*(.76+.18*m.kick));
    }
  }
  ringTunnel(m,stroke,pose);
}


function rawOpening(m, stroke, mask=()=>{}, withEye=false) {
  const t=m.t;
  if(withEye&&t>=EXIT_START)return paintUnderstory(m,stroke,mask,pen=>ringTunnel(m,pen,eyePose(m)));
  if(t>WORLD_JOIN)return continuousForest(m,stroke,mask,withEye);
  const fly=introCamera(t,m);
  const c=fly ?? levelHandoff(t,camera(t,m));
  if(fly){
    brokenTrail(t,c,stroke,m);
    if(fly.follow<1) path(t,c,(p,w)=>stroke(p,w*(1-fly.follow)),m);
    for(let i=0;i<INTRO_STAMPS.length;i++)footprint(i,t,c,stroke,m,1,fly.follow);
    if(fly.follow<1)for(let i=0;i<STAMPS.length;i++)footprint(i,t,c,stroke,m,0,1-fly.follow);
  } else {
    path(t,c,stroke,m);
    for(let i=0;i<STAMPS.length;i++)footprint(i,t,c,stroke,m);
  }
  forest(t,c,stroke,m);
  inkDust(t,c,stroke,m);
  runner(t,c,stroke,m,mask);
}

// Camera recoil is local to the visual cut. The opening is untouched, and
// highlights are displaced instead of flashing the whole screen.
export function paintOpening(m,stroke,mask=()=>{},withEye=false){
  const t=m.t;
  if(!withEye||t<=12)return rawOpening(m,stroke,mask,withEye);
  const in0=smoother(t,12,12.72);
  const surge=(a,b,c,d)=>smoother(t,a,b)*(1-smoother(t,c,d));
  const heavy=Math.max(surge(12,13,22,25),surge(29,30.14,36.92,42.4)*.68,
    surge(72.5,73.24,109.8,111.8)*.72,surge(157.8,159.06,208.3,219.4));
  const move=in0*(.33+.67*heavy)*(1-.96*smoother(t,258.98,278.36));
  const drive=.18*m.mid+.64*m.kick+.39*m.snap;
  const zoom=1+move*(.088*drive+.027*Math.sin(t*2.72));
  const roll=move*(.016*Math.sin(t*3.90)+.033*m.snap*Math.sin(t*19.7)+.018*m.side);
  const dx=move*(.022*Math.sin(t*2.19)+.011*drive*Math.sin(t*29.2));
  const dy=move*(.015*Math.sin(t*3.12)+.014*m.kick*Math.cos(t*22.2));
  const C=Math.cos(roll)*zoom,S=Math.sin(roll)*zoom;
  const view=p=>p.map(([x,y])=>[.5+C*(x-.5)-.75*S*(y-.5)+dx,.5+4/3*S*(x-.5)+C*(y-.5)+dy]);
  return rawOpening(m,(p,w)=>stroke(view(p),w),(p,w)=>mask(view(p),w),withEye);
}
