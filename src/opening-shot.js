// One persistent world for the first 30 seconds. Every object is drawn at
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
  'opening-land': 'Приземление',
  'opening-fall': 'Падает дерево',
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
  const z = .92*distance - .9*ahead;
  const impact = t<LAND?0:Math.exp(-(t-LAND)*11)*.047;
  const shudder = t<FALL?0:Math.exp(-(t-FALL)*4)*.009*Math.sin((t-FALL)*32);
  return {z, x:(center(z+5)-center(5))*ahead,
    height:2.56-impact+.035*f.kick*ahead, horizon:.345+shudder+.009*ahead};
}
function project(camera,x,y,z) {
  const d = z-camera.z+3.16;
  return [.5 + .86*(x-camera.x)/d, camera.horizon + .72*(camera.height-y)/d];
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
// Strong measured attacks chosen from the low-band lane of the supplied song.
// Their world positions never reset at the character/forest cue.
const STAMPS=[.22,1.08,1.76,2.62,3.40,4.26,4.92,5.70,6.38,7.24,7.90,8.78,9.54,10.22,10.96,11.86];
const SOLE=[[-.42,-.49],[-.33,-.77],[-.01,-.91],[.27,-.88],[.46,-.69],[.45,-.43],
  [.29,-.19],[.24,.14],[.30,.48],[.22,.72],[-.10,.81],[-.35,.67],[-.41,.4],
  [-.33,.16],[-.29,-.05],[-.47,-.24],[-.42,-.49]];
function footprint(i,t,camera,stroke,f) {
  const when=STAMPS[i];
  const depth=1.08+1.65*i;
  const side=i%2===0?-1:1;
  const x=center(depth)+side*(.43+.06*Math.sin(i*.68));
  const appear=ramp(t,when,when+.105);
  if(!appear || depth<camera.z-.4) return;
  const flash = Math.exp(-(t-when)*5.5);
  const weight = appear*(.65+.37*flash)*(.70+.30/(1+.08*depth));
  const draw=(pts,w)=>worldStroke(pts.map(([a,b])=>[x+a*.46+side*b*.125,.009,depth-b*.72]),camera,stroke,w*weight);
  draw(SOLE,.98);
  draw([[-.31,-.43],[-.25,-.65],[.07,-.77],[.31,-.68],[.35,-.52]],.57);
  for(let n=0;n<5;n++) {
    if(i===2 && n===2) continue;
    const y=-.60+.123*n;
    draw([[-.25,y+.035],[-.14,y],[.03,y+.05],[.16,y+.01],[.32,y+.07]],.73);
  }
  draw([[-.26,.34],[-.14,.28],[.15,.33],[.21,.51],[.11,.63],[-.14,.60],[-.27,.50],[-.26,.34]],.66);
  if(flash>.20) {
    for(let j=0;j<7;j++){
      const r=rand(i*19+j+90), q=Math.exp(-(t-when)*3), dx=(r-.5)*(.65+.85*(1-q));
      const z=depth+(rand(j*31+i)-.5)*.8, p=x+dx;
      worldStroke([[p,.014,z],[p+dx*.17,.014,z-.14]],camera,stroke,.55*flash*f.kick);
    }
  }
}

function path(t,camera,stroke,f) {
  const reveal=ramp(t,6.00,11.96);
  if(reveal<=0)return;
  // Ink grows from the nearest prints toward the vanishing point.
  // Reveal in projected distance, not world depth: the pen tip stays visible.
  const start = camera.z-.60, invNear=1/2.56, invFar=1/148.16;
  const far= camera.z+1/mix(invNear,invFar,reveal)-3.16;
  for (const side of [-1,1]) {
    const points=seq(92,u=> {
      const z = mix(far,start,u*u*.73+u*.27);
      return [center(z)+side*(HALF_ROAD+.10*Math.sin(z*.40)),0,z];
    });
    worldStroke(points,camera,stroke,.69);
    worldStroke(points.map(([x,y,z])=>[x+side*.095,y,z+.03]),camera,stroke,.23+.08*f.mid);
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
    head:.69*Math.sin(clamp((t-12.72)/1.20)*TAU)*(1-running),
    bounce:airborne-crouch-duck-.09*running*Math.cos(phase*2),
    flinch:ramp(t,24.08,24.48)-ramp(t,25.18,26.05)};
}

function runner(t,camera,stroke,f) {
  if(t<ENTER)return;
  const a=actor(t);
  const {x,z,phase,running,head,bounce,flinch}=a;
  const opacity = ramp(t,ENTER,ENTER+.13);
  const draw=(line,w=.9)=>worldStroke(line.map(([lx,ly,lz=0])=>[x+lx,ly,z+lz]),camera,stroke,w*opacity);
  const push=.18*running+.28*flinch;
  const hips=1.02+bounce*.55, shoulders=1.60+bounce;
  const hoodH=1.83+bounce;
  const hw=.146, hh=.187;
  const body=[
    [-.109,shoulders+.015,push],[-.245,shoulders-.022,push*.80],[-.288,shoulders-.13,push*.56],
    [-.209,hips+.11,-.065],[-.173,hips,-.075],[.185,hips,-.076],[.243,hips+.23,.005],
    [.28,shoulders-.093,push*.7],[.218,shoulders-.015,push*.8],[.098,shoulders+.018,push],
    [-.109,shoulders+.015,push]
  ];
  draw(body,1.16);
  draw([[-.23,shoulders-.08,push*.47],[-.08,shoulders-.17,push*.35],[.08,shoulders-.165,push*.35],[.23,shoulders-.07,push*.50]],.81);
  draw([[0,shoulders-.19,push*.32],[-.033,hips+.36,-.087],[.006,hips+.055,-.10]],.69);
  for(let j=0;j<9;j++) {
    const u=j/9;
    const ly=mix(hips+.08,shoulders-.18,u);
    draw([[-.17-.045*u,ly,-.067],[-.032,ly+.045,-.081]],.36+.13*f.mid);
    if(j%2===0)draw([[.05,ly+.02,-.079],[.19+.03*u,ly+.075,-.036]],.36);
  }
  const ca=Math.cos(head), sa=Math.sin(head);
  const hp=(hx,hy,hz)=>[hx*ca+hz*sa,hoodH+hy, push+hz*ca-hx*sa];
  draw(seq(38,u=>hp(hw*Math.cos(TAU*u),hh*Math.sin(TAU*u),-.03)),1.24);
  draw(seq(26,u=>hp((hw-.022)*Math.cos(TAU*u),hh*.88*Math.sin(TAU*u),-.06)),.54);
  draw(seq(20,u=>hp(.025*Math.sin(u*Math.PI)-.043,-hh+hh*1.91*u,-.091-.028*Math.sin(Math.PI*u))),.46);
  if(Math.abs(head)>.17){
    const s=Math.sign(head);
    draw([hp(s*.107,.056,-.02),hp(s*.16,.014,-.015),hp(s*.17,-.021,.001),hp(s*.12,-.045,.014)],.73);
  }
  function limbs(a,b,c,thickness,w){
    const contour = [ [a[0]-thickness,a[1],a[2]], [b[0]-thickness*.80,b[1],b[2]],
      [c[0]-thickness*.56,c[1]+.016,c[2]],[c[0]+thickness*.62,c[1],c[2]],
      [b[0]+thickness*.68,b[1]+.014,b[2]],[a[0]+thickness,a[1],a[2]],[a[0]-thickness,a[1],a[2]] ];
    draw(contour,w);
    draw([a,b,c],w*.40);
    for(let j=1;j<=4;j++){
      const u=j/5, X=mix(a[0],b[0],u), Y=mix(a[1],b[1],u), Z=mix(a[2],b[2],u);
      draw([[X-thickness*.68,Y-.04,Z],[X+thickness*.64,Y+.019,Z]],w*.43);
    }
  }
  for(const side of [-1,1]) {
    const ph=phase+(side<0?Math.PI:0), ss=Math.sin(ph), cc=Math.cos(ph);
    const lift=running*Math.max(0,cc);
    const both=Math.max(0,bounce-.15);
    const heel=[side*.132,.07+.47*lift+both, running*ss*.51-.066];
    const knee=[side*(.145+.035*lift), (hips+heel[1])*.51+.018,heel[2]*.59+.14+.18*lift];
    limbs([side*.122,hips+.07,-.045],knee,heel,.074,.92);
    draw([[heel[0]-.044,heel[1]-.018,heel[2]-.126],[heel[0]+.053,heel[1]-.024,heel[2]-.126],
      [heel[0]+.05,heel[1]-.012,heel[2]+.165],[heel[0]-.042,heel[1]-.011,heel[2]+.140],
      [heel[0]-.044,heel[1]-.018,heel[2]-.126]],.84);
    const elbow=[side*(.336+.045*flinch),shoulders-.25+.08*running*ss,-.11+.30*running*ss];
    const hand=[side*(.287+.17*flinch),elbow[1]-.19+.12*running*(1+ss)*.5,
      elbow[2]+.13+.13*running-.04*flinch];
    limbs([side*.247,shoulders-.073,push*.68],elbow,hand,.055,.86);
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

const ROOTS=[12.06,12.54,12.90,14.06,14.72,15.46,16.76,17.16,18.00,18.40,19.54,20.06,20.74,21.38,22.46,23.70,24.06,24.66,25.46,26.24,27.28];
function forest(t,camera,stroke,f) {
  if(t<ENTER)return;
  const draw=(p,w)=>worldStroke(p,camera,stroke,w);
  const fallBase = 26.0;
  for(let i=92;i>=0;i--){
    const side=i%2===0?-1:1;
    const n=Math.floor(i/2);
    const z=1.7+1.23*n+rand(i+41)*1.6;
    if(z<camera.z-.9)continue;
    const born=ROOTS[Math.min(ROOTS.length-1,Math.floor(n*.64))];
    const growth=ramp(t,born,born+.32+rand(i+49)*.63);
    if(growth<=0)continue;
    const row=(n%4===0 ? 1.95:2.24)+rand(i+61)*2.10;
    const x=center(z)+side*row;
    const h=(3.25+3.75*rand(i+33))*(n%5===0?.81:1);
    const radius=.07+.17*rand(i+93);
    const bend=.26*(rand(i+22)-.5)+.19*side;
    const lean = bend+.024*Math.sin(t*.96+i)+.017*f.hat;
    const pt=(u,lateral=0,long=0)=>[x+lean*u*u+lateral*radius*(1-.83*u)+.030*Math.sin(u*8.6+i)*u, h*u, z+long+.15*u*u*side];
    const depth=clamp((z-camera.z+1)/7);
    const w=growth*(.21+.22*(1-depth)+.22*rand(i+72));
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
    for(let j=0;j<3;j++){
      const a = i*47+j*17, u = (j+.5)/8*growth, p=pt(u,.47);
      draw([p,[p[0]-.13*rand(a),p[1]-.14*rand(a+41),p[2]-.09]],w*.76);
    }
  }
  // The hero ducks below a trunk that rotates about its actual root. The
  // camera, path and forest remain in the same coordinate system.
  const form=ramp(t,16.76,17.68);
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

export function paintOpening(m, stroke) {
  const t=m.t;
  const c=camera(t,m);
  path(t,c,stroke,m);
  for(let i=0;i<STAMPS.length;i++)footprint(i,t,c,stroke,m);
  forest(t,c,stroke,m);
  runner(t,c,stroke,m);
}
