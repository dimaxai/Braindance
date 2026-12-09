import { GLYPHS } from './forest-glyphs.js';
// One continuous flight for the first 30 seconds. Every object is drawn at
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
const HALF_ROAD = 1.58;
export const openingTitles = {
  opening: 'Следы и тропа',
  'opening-land': 'Лес и название',
  'opening-fall': 'Под корнями',
};
export const openingIds = new Set(Object.keys(openingTitles));
export function openingCuts() {
  return [[0,'opening'],[ENTER,'opening-land'],[FALL,'opening-fall']].map(([time,id])=>({time,id,zoom:1,x:.5,y:.5}));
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
  return {
    z:Math.min(0,rail+follow*(.48*power+.31*f.kick)),
    x,
    height:mix(2.56,.91+.33*Math.sin(t*.78+.23)**2+.15*power+.13*f.kick,follow),
    horizon:.345+follow*(.048*Math.sin(t*.72+.66)+.038*power+.015*f.snap),
    bank:follow*(-.062*Math.sin(t*1.34+.42)+.038*f.side+.019*power*Math.sin(t*17)),
    yaw:follow*(.068*Math.sin(t*1.14+.66)+.018*f.side),
    lens:1+follow*(.18+head+.09*power+.075*f.kick),
    follow,power
  };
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
export function continuationCamera(t,f) {
  const z=railAfter(t), blend=ramp(t,12,13.75), breathe=ramp(t,14.02,15.50);
  const glide=ramp(t,22.22,23.50)-ramp(t,24.06,24.66);
  const dip=ramp(t,23.83,24.25)-ramp(t,25.22,26.98);
  const rumble=ramp(t,24.06,24.21)*(1-ramp(t,24.42,25.02));
  const sway=breathe*(.51*Math.sin((t-14.02)*1.12)+.24*Math.sin((t-14.02)*2.1));
  return {z, x:blend*(center(z+4)+sway+.09*f.side),
    height:2.56+blend*(-1.30+.24*Math.sin(t*.83)+.115*f.kick+.37*glide-.39*dip),
    horizon:.345+blend*(.057+.039*Math.sin(t*1.14)+.046*glide-.077*dip),
    bank:blend*(-.11*Math.sin(t*1.03)+.045*f.side+.047*rumble*Math.sin(t*34)),
    yaw:blend*(.044*Math.sin(t*.71)-.019*f.side),
    lens:1+blend*(.072+.035*f.kick+.10*glide+.17*dip), follow:1, power:blend*f.kick};
}

const STONES = [
 {z:10.15, x:-.13, tilt:-.15, y:2.36, height:.76, width:5.72, split:['SHATTER THE','SILENCE'], hits:[14.82,15.12], depth:.56, seed:19},
 {z:21.85, x:.17, tilt:.21, y:2.28, height:.66, width:4.65, split:['OPENAI DOTS'], hits:[19.54,20.22], depth:.52, seed:71},
 {z:33.35, x:.16, tilt:-.27, y:2.31, height:.80, width:3.64, split:['SUNO'], hits:[23.50,24.06], depth:.67, seed:101},
];
const CLOSE=(z,c)=>ramp(z-c.z,-.92,-.42);
function engrave(m,c,stroke,mask,stone){
  const t=m.t, {z, x, y, tilt, hits, depth, width, height, split, seed}=stone;
  const emerge=ramp(t,hits[0]-.49,hits[0]+.22), fall=(1-emerge)**2*2.7;
  const light=emerge*CLOSE(z,c);
  if(light<.001 || z<c.z-.73)return;
  const bounce=t<hits[0]?0:Math.sin((t-hits[0])*23)*Math.exp(-(t-hits[0])*6)*.14;
  const wx=center(z)+x, wy=y+fall+bounce;
  const bark=(a,b,d)=>[wx+a,wy+b,z+d+(a*tilt)]; 
  const pen=(p,w)=>worldStroke(p.map(q=>bark(...q)),c,stroke,w*light);
  const shadow=(p,w)=>mask(p.map(q=>project(c,...bark(...q))),w*light);
  const W=width/2, bottom=split.length>1?-.82:-.26, top=split.length>1?1.27:.89;
  // Suspended split timber, ragged rather than a rectangular graphic overlay.
  const contour=seq(40,(u,i)=>[(u*2-1)*W,top+.10*Math.sin(u*19)+.066*(rand(i+seed)-.5),0]);
  const underside=seq(41,(u,i)=>[mix(W,-W,u),bottom+.093*Math.sin(u*14)+.11*(rand(i+seed+8)-.5),0]);
  const face=[...contour,[W+.16,bottom+.28,0],...underside,[-W-.16,top-.24,0],contour[0]];
  const jitter=seq(32,(u,i)=>[mix(-W,W,u),top*.96+.066*(rand(i+seed+5)-.5)+.1*Math.sin(u*13),depth]);
  shadow(jitter.concat(contour.toReversed()),.96);
  pen(jitter,.73);pen([jitter[0],contour[0]],.60);pen([jitter.at(-1),contour.at(-1)],.65);
  shadow(face,.99); pen(face,1.04);
  for(let i=0;i<32;i++){
    const u=rand(i*17+seed), a=mix(-W,W,u), len=mix(.16,1.1,rand(i+seed));
    const b=(i%2===0?top-.07:bottom+.09)+(rand(i+24)-.5)*.11;
    pen(seq(12,q=>[Math.min(W,a+len*q),b+.028*Math.sin((a+len*q)*10+i),-.013]),.23+.40*rand(i+42));
  }
  for(const s of [-1,1]) {
    const lod=1-ramp(z-c.z,19,32);
    for(let i=0;i<9;i++){
      const n=(rand(i+seed)-.5), h=.65+1.73*rand(i+31);
      pen(seq(16,u=>[s*(W-.15+u*(.32+h*.40)+n*.16),top-.10+u*h+.13*Math.sin(u*5+i),depth*.44+u*.88]),lod*(.38+.37*rand(i+91)));
      if(i%2===0)pen(seq(12,u=>[s*(W-.16+u*.25+n*.16),bottom+.19-(.31+h*.56)*u,depth*.13+u*.65]),lod*.39);
    }
    pen(seq(20,u=>[s*(W-.025+.81*u),bottom+.25-2.65*u,depth*.56+u*.94]),.85);
  }
  let y0=split.length>1?.34:.02;
  for(let row=0;row<split.length;row++){
    const word=split[row], gap=.105;
    const advance=Array.from(word,ch=>GLYPHS[ch][0]+gap);
    const total=advance.reduce((a,b)=>a+b,0)-gap;
    const size=Math.min(height,(width-.53)/total), span=total*size;
    let left=-span*.5;
    for(let i=0;i<word.length;i++){
      const ch=word[i], letter=GLYPHS[ch], r=rand(i+row+seed);
      const time=hits[1]+.28*(i/word.length)+row*.13;
      const age=t-time, ink=ramp(t,time-.14,time+.17);
      const punch=(age>=0?Math.exp(-age*8):0)*.44;
      const get=(p,d)=>[left+size*p[0]+d*(.08+r*.12),y0+size*p[1]-d*.075,
        -.033-depth*d+(1-ink)**2*(.49+.18*r)];
      const line=(p,w)=>pen(p,w*ink*(1+.25*punch));
      if(ink>.001 && age>.04 && z-c.z<9)for(let k=1;k<11;k++){
        // Fine hatch on the raised front, using even-odd intervals so the
        // counters of O, A and R remain empty at every viewing angle.
        const gy=k/11+.012*rand(i+k+seed), crosses=[];
        for(const ring of letter[1])for(let n=1;n<ring.length;n++){
          const [a,b]=ring[n-1], [c,d]=ring[n];
          if((b>gy)!==(d>gy))crosses.push(a+(c-a)*(gy-b)/(d-b));
        }
        crosses.sort((a,b)=>a-b);
        for(let n=1;n<crosses.length;n+=2){
          const a=crosses[n-1]+.012, b=crosses[n]-.012;
          if(b>a)line([get([a,gy],1.008),get([mix(a,b,.72+.24*rand(i+k)),gy],1.008)],.15+.12*m.mid);
        }
      }
      if(ink>.001)for(const ring of letter[1]){
        const outline=ring.map(p=>get(p,1)), rear=ring.map(p=>get(p,0));
        line(rear,.22+.10*m.mid);
        for(let i=1;i<outline.length;i++){
          const a=outline[i-1], b=outline[i];
          if (Math.hypot(a[0]-b[0],a[1]-b[1])>.024 && i%4===0){
            line([outline[i],rear[i]],.43);
          }
        }
        line(outline,1.28+.32*punch);
      }
      left+=advance[i]*size;
    }
    y0-=.78;
  }
  for(let j=0;j<20;j++){
    const age=t-hits[0];
    if(age<0||age>.48)continue;
    const k=rand(j+seed), s=j%2===0?-1:1, a=age/.48;
    const u=s*(W*.55+.70*k+a*(.23+.63*k)), v=bottom+(k-.6)-(a*a*.76);
    pen([[u,v,-a*.31],[u+s*(.04+k*.09),v+.043,-a*.39]],(1-a)*.85);
  }
}

function forestRamp(t,c,stroke,mask,m){
  const blend=ramp(t,12,13.46);
  const alpha=(z)=>CLOSE(z,c)*blend/(1+.044*Math.max(0,z-c.z));
  const objects=[];
  for(let i=0;i<140;i++){
    const s=i%2===0?-1:1, b=Math.floor(i/2);
    const z=2.2+b*.88+rand(i+162)*.89;
    if(z<c.z-.80||z>c.z+28)continue;
    const x=center(z)+s*(1.84+rand(i+22)**1.4*4.77);
    const cue=FLIGHT_BEATS[Math.min(FLIGHT_BEATS.length-1,Math.floor(b*.53))];
    objects.push({i,z,x,s,cue});
  }
  for(const item of STONES)objects.push({...item,stone:item});
  objects.sort((a,b)=>b.z-a.z);
  for(const {i,z,x,s,cue,stone} of objects){
    if(stone){engrave(m,c,stroke,mask,stone);continue;}
    const rise=ramp(t,cue-.29,cue+.095), life=alpha(z)*rise;
    if(life<.001)continue;
    const h=3.12+rand(i+260)*3.59, offset=(1-rise)**2*5.45, r=.10+.21*rand(i+858),
      slope=s*(.17+.5*rand(i+768)), roll=.56*Math.sin(z*.79);
    const shock=t>=cue?Math.sin((t-cue)*30)*Math.exp(-(t-cue)*11):0;
    const P=(u,j=0,d=0)=>[x+(slope+.21*shock)*u*u+.083*Math.sin(u*8.6+i)+j*r*(1-u*.77),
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
        reach=(.22+rand(i+j*12+82)*1.61)*(1-u*.38), length=reach*mix(.52,1,rand(i+j+59));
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
    if(i%3===0 && t>=cue && t-cue<.39 && z-c.z<9)stampImpact(i,t-cue,x,z,c,stroke,m,life*.73);
  }
}

function tippingRoot(t,c,stroke,mask,m){
  // The tree is first a distant arch, then swings over the same path on the
  // accent. The camera goes under its tip instead of swapping scenes.
  const life=ramp(t,21.86,23.50), drop=ramp(t,23.50,24.66);
  const rootZ=28.65;
  if(!life||rootZ-c.z<-.74)return;
  const base=center(rootZ)-3.60, angle=.21+drop*1.22;
  const P=(u,v=0,w=0)=>[base+6.6*Math.sin(angle)*u+v*.34*(1-u*.77),
    .15+6.6*Math.cos(angle)*u+.27*Math.sin(u*3.1)+v*.15,rootZ+u*.76+w];
  const plot=(p,w)=>worldStroke(p,c,stroke,w*life*CLOSE(rootZ,c));
  const barkA=seq(26,u=>P(u,-1,-.12)), barkB=seq(26,u=>P(1-u,1,-.09));
  mask(barkA.concat(barkB).map(p=>project(c,...p)),.85*life*CLOSE(rootZ,c));
  plot(barkA,1.02); plot(barkB,1.04);
  for(let k=0;k<11;k++)plot(seq(30,u=>P(u,k*.20-1,-.15+Math.sin(k*1.6)*.035)),.36+.44*rand(k+5));
  for(let i=0;i<12;i++){
    const p=P(.25+i/17), reach=.52+rand(i*4+77)*1.32, s=i%2===0?-1:1;
    const q=[p[0]+reach*.38,p[1]+s*reach*.21,p[2]+s*reach*.42];
    plot([p,q,[q[0]+reach*.62,q[1]+s*reach*.34,q[2]+s*.49]],.62);
  }
  if(t>=24.06&&t<24.75)stampImpact(446,t-24.06,base+3.1,rootZ,c,stroke,m,.89);
}
function rootsAhead(t,c,stroke,mask,m){
  const z=53.0, life=ramp(t,25.22,27.62), x=center(z), split=ramp(t,27.22,29.88);
  if(life<=0)return;
  for(const s of [-1,1]){
    const twist=.41*s + .22*m.kick*s;
    const P=(u,l=0,d=0)=>{
      const span=.69+u*(1.12+split*.73)-u*u*(2.89+split*.94);
      return [x+s*span+l*.48*(.84+.16*Math.sin(u*11)),.06+u*(5.78+.54*split),
        z+d+twist*Math.sin(u*5.1)];
    };
    const f=seq(28,u=>P(u,-1)), b=seq(28,u=>P(1-u,1,-.12));
    const pen=(p,w)=>worldStroke(p,c,stroke,w*life);
    mask(f.concat(b).map(p=>project(c,...p)),.97*life);
    pen(f,1.10);pen(b,1.10);
    for(let j=0;j<16;j++){
      const n=(j-7.5)/8;
      pen(seq(28,u=>P(u,n+.065*Math.sin(u*20+j),-.085-.08*rand(j))),.27+.38*rand(j+87));
    }
    for(let j=0;j<6;j++){
      const u=.13+.072*j, p=P(u,s*.8), len=.52+.84*rand(j+17);
      pen([p,[p[0]+s*len*.60,p[1]-.29,p[2]-.42],[p[0]+s*len,p[1]*.58,p[2]-.92]],.69);
    }
  }
  for(const [i,hit] of [27.22,27.44,27.62,28.58,29.26].entries()){
    const age=t-hit;
    if(age>=0&&age<.47)stampImpact(555+i,age,x+(i%2===0?.85:-.85),z-.23,c,stroke,m,life*.81);
  }
}
function continueFlight(m,stroke,mask){
  const t=m.t, c=continuationCamera(t,m), flow=ramp(t,12,13.77);
  // The last frame of the approved intro projects this same road and the same
  // twelve prints with the same lens. No image dissolve or camera replacement.
  if(flow<1)path(t,c,(p,w)=>stroke(p,w*(1-flow)),m);
  if(flow>0)brokenTrail(t,{...c,follow:flow},stroke,m);
  const quiet=1-.52*flow;
  for(let i=0;i<STAMPS.length;i++)footprint(i,t,c,stroke,m,0,quiet);
  for(let i=0;i<FLIGHT_BEATS.length;i++){
    const time=FLIGHT_BEATS[i], z=railAfter(time)+2.22+(i===0?-.75:.34*rand(i+59));
    const age=t-time;
    if(age<0||z<c.z-.4)continue;
    const gain=flow*(.46+.47*Math.exp(-age*2.62));
    footprint(i+12,t,c,stroke,m,1,gain,{time,z});
  }
  forestRamp(t,c,stroke,mask,m);
  tippingRoot(t,c,stroke,mask,m);
  rootsAhead(t,c,stroke,mask,m);
  inkDust(t,c,(p,w)=>stroke(p,w*.83*flow),m);
}


export function paintOpening(m, stroke, mask=()=>{}) {
  const t=m.t;
  if(t>12)return continueFlight(m,stroke,mask);
  const fly=introCamera(t,m);
  const c=fly ?? camera(t,m);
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
