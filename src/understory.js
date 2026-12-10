const TAU=Math.PI*2;
const unit=x=>Math.min(1,Math.max(0,x));
const ease=(t,a,b)=>{
  const u=unit((t-a)/(b-a));
  return u*u*u*(10+u*(-15+6*u));
};
const mix=(a,b,u)=>a+(b-a)*u;
const frac=x=>x-Math.floor(x);
const rand=i=>frac(Math.sin(i*81.71+8.2)*43261.539);
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const cubic=(a,b,c,d,n=27)=>seq(n,u=>{
  const v=1-u;
  return [v**3*a[0]+3*v*v*u*b[0]+3*v*u*u*c[0]+u**3*d[0],
    v**3*a[1]+3*v*v*u*b[1]+3*v*u*u*c[1]+u**3*d[1]];
});
export const EXIT_START=41.76;
export const UNDERSTORY_END=53.76;
export const TURN_HIT=49.42;

export function understoryRoll(t){
  // The downbeat releases a 180° rotation, not a cut; the same projected
  // trees and the same hero survive the turn.
  const wind=ease(t,48.26,49.42)*(1-ease(t,49.42,50.06));
  return Math.PI*ease(t,49.42,51.25)-.110*wind;
}
function landscape(m,pen,mask,gain){
  if(gain<.004)return;
  const {t}=m;
  const van=.51+.023*Math.sin((t-44)*.94), hor=.61+.014*Math.sin(t*.58);
  const at=(x,y,z)=>[van+.48*x/z,hor-.64*(y-1.10)/z];
  const draw=(pts,w)=>pen(pts.map(p=>at(...p)),w*gain);
  for(let i=0;i<122;i++){
    const seed=i*11+45, z=2.40+rand(seed+2)*25.0;
    const side=i%2===0?-1:1, x=side*(.98+rand(seed)*9.4);
    const len=.09+.95*rand(seed+10), height=.025+rand(seed+25)*.21;
    const weight=.16+.36*rand(i+9);
    draw([[x,0,z],[x+len*.39,height,z+len*.37],[x+len*.91,.014,z+len*.52]],weight);
    if(i%5===0)draw([[x,0,z],[x+len*.57,-.014,z-.30]],weight*.52);
  }
  for(const s of [-1,1])for(let i=0;i<4;i++){
    const x=(1.03+i*.17)*s;
    draw(seq(50,u=>{
      const z=1.48+u*u*33;
      return [x+.15*Math.sin(z*.43+i)*s,0,z];
    }),i===0?.45:.17);
  }
  const stand=Array.from({length:44},(_,i)=>({i,z:3.52+(rand(i*3+9)**1.2)*29}));
  stand.sort((a,b)=>b.z-a.z);
  for(const {i,z} of stand){
    const s=i%2?-1:1, x=s*(2.9+rand(i+14)*11.3), r=.14+.31*rand(i*13),
      h=4.8+3.3*rand(i*9+55), lean=.39+.66*rand(i+44);
    const P=(u,q=0)=>[x+s*lean*u*u+.15*Math.sin(u*6+i)*u+q*r*(1-.82*u),
      h*u,z+.55*u*u*Math.sin(i+3)];
    const grey=.31+.40/(1+(z-3.5)*.084);
    const hull=seq(18,u=>P(u,-1)).concat(seq(18,u=>P(1-u,1)));
    mask(hull.map(p=>at(...p)),.93*gain);
    for(let k=0;k<6;k++){
      const side=-1+k*.4, width=k===0||k===5?.96:.44+.24*rand(i+k);
      draw(seq(29,u=>P(u,side+.06*Math.sin(u*18+k))),grey*width);
    }
    for(let j=0;j<7;j++){
      const u=.29+j*.094, p=P(u), d=j%2===0?1:-1, len=.44+rand(i+j*19)*1.46;
      const tail=[p[0]+d*len*.62,p[1]+len*.44,p[2]+len*.13];
      draw([p,tail,[p[0]+d*len,p[1]+len*.82,p[2]+len*.28]],grey*.86);
      if(j%2===0)draw([tail,[tail[0]+.21*d,tail[1]+len*.43,tail[2]-.16]],grey*.55);
    }
  }
  const v=ease(t,45.30,46.62), step=Math.sin(t*7.9)*.35, actorZ=5.1+1.23*v;
  const a=at(-.52+.36*v,0,actorZ);
  const s=.053*(1-.18*v), P=(x,y)=>[a[0]+x*s,a[1]+y*s];
  const hood=[[-.15,-1.23],[-.20,-1.43],[-.08,-1.66],[.099,-1.74],[.21,-1.52],[.18,-1.26],[-.15,-1.23]].map(p=>P(...p));
  const coat=[[-.12,-1.21],[-.34,-1.08],[-.30,-.85],[-.48,-.41],[-.21,-.54],[-.03,-.39],[.25,-.51],[.39,-.40],[.30,-.93],[.23,-1.13],[-.12,-1.21]].map(p=>P(...p));
  if(v>.01){
    for(const sig of [-1,1])pen([P(sig*.15,-.52),P(sig*.19,-.30+sig*step*.05),P(sig*.22+sig*step*.30,-.03),P(sig*.33+sig*step*.30,-.018)],gain*v*.96);
    for(const poly of [hood,coat]){mask(poly,gain*v);pen(poly,gain*v*1.38);}
    pen([P(-.30,-1.05),P(-.067,-.85),P(-.15,-.57)],gain*v*.62);
    pen([P(.29,-.99),P(.096,-.87),P(.26,-.53)],gain*v*.63);
  }
}

function capRim(frame,u,k=0){
  const a=u*TAU;
  const b=.015*Math.sin(a*3+frame.t*.91)+.0085*Math.sin(a*13-frame.t*.48);
  return [frame.x+(frame.rx+b+k*.0029)*Math.cos(a),
    frame.y+(frame.ry+k*.002)*Math.sin(a)+.025*Math.cos(a)-.010*Math.sin(a*3)];
}
function mushroom(m,pen,mask,F,outline){
  const {t}=m;
  const appear=ease(t,42.48,44.38);
  if(!appear)return;
  const gap=.063+.016*Math.sin((t-42)*.65), k=.9+.1*m.mid;
  const [x,y]=[F.x,F.y];
  const L=capRim(F,.5), R=capRim(F,0);
  const collar=[x+.062,y+.049];
  const stemTail=[x+.067,.92];
  const stem=(u,d)=>{
    const a=unit(u), w=mix(gap,.120+.023*Math.sin(a*18),a);
    return [collar[0]+.098*Math.sin(a*3.23)-.036*a+d*w, mix(collar[1],stemTail[1],a)];
  };
  const bounds=seq(41,u=>stem(u,-1)).concat(seq(41,u=>stem(1-u,1)));
  mask(bounds,.96*appear);pen(bounds,appear*1.18);
  for(let i=0;i<48;i++){
    const q=(i/47-.5)*1.97;
    const lo=rand(i*17+2)*.34, hi=.77+rand(i*33+7)*.23;
    const ring=seq(22,u=>stem(mix(lo,hi,u),q+.025*Math.sin(u*15+i)));
    pen(ring,appear*(.19+.45*rand(i+559))*k);
  }
  for(let i=0;i<14;i++){
    const q=(i+.2)/15, p=stem(.92+.06*rand(i+185),q*2-1), angle=rand(i+193)*Math.PI;
    const length=.05+rand(i+838)*.13;
    pen(cubic(p,[p[0]+length*.31*Math.cos(angle),p[1]+.05],
      [p[0]+length*.67*Math.cos(angle),p[1]+.032],[p[0]+length*Math.cos(angle),p[1]+.085],13),
      appear*(.29+rand(i+83)*.44));
  }

  const crest=[x-.045,y-.322];
  const roof=cubic(L,[x-F.rx*.98,y-.20],[x-.22,y-.404],crest,34)
    .concat(cubic(crest,[x+.157,y-.300],[x+F.rx*.86,y-.291],R,34).slice(1))
    .map(([X,Y],i)=>[X,Y+.010*Math.sin(i*.26)*Math.sin(i/68*Math.PI)]);
  const underside=seq(82,u=>capRim(F,u*.5));
  const body=roof.concat(underside);
  mask(body,.98*appear);
  pen(roof,appear*1.22);

  for(let j=0;j<12;j++){
    const p=(j+1)/13;
    pen(roof.map(([X,Y],i)=>[mix(X,mix(L[0],R[0],i/(roof.length-1)),p*.12),
      mix(Y,y-.052,p*.89)+.009*Math.sin(i*.14+j*.73)*p]),appear*(.20+.34*rand(j+79)));
  }
  for(let j=0;j<144;j++){
    const u=rand(j*19+15), p=roof[Math.min(roof.length-1,Math.floor(u*roof.length))];
    const v=p[1]+rand(j*13+2)*Math.max(0,y-.045-p[1]);
    const d=.002+.047*rand(j+5)**2;
    pen([[p[0],v],[p[0]+d*.66,v+d],[p[0]+d*.87,v+d*.78]],
      appear*(.09+.33*rand(j*11)));
  }
  const spread=ease(t,43.04,44.52);
  for(let i=0;i<128;i++){
    const a=i/128, p=capRim(F,a), r=rand(i*7+212), side=Math.sin(a*TAU);
    const end=[collar[0]+.052*Math.cos(a*TAU),collar[1]+.022*side];
    const q=[mix(p[0],end[0],.30),mix(p[1],end[1],.21)+.026*side];
    const b=[mix(p[0],end[0],.76),mix(p[1],end[1],.79)-.022*side];
    const contour=cubic(p,q,b,end,22).map(([X,Y],j)=>[X+.008*Math.sin(j/21*Math.PI)*Math.sin(i*3.13+j*.22),
      Y+.006*Math.sin(j/21*Math.PI)*Math.cos(i*1.12+j*.29)]);
    const n=Math.max(2,Math.round(contour.length*(.08+.92*spread)));
    const shadow=side>=0?1:.49;
    pen(contour.slice(0,n),appear*shadow*(.23+.46*r)*(.82+m.mid*.31));
    if(i%5===0)pen(contour.slice(0,n).map(([x,y],j)=>[x+.004*Math.sin(j/20*Math.PI),y+.008]),appear*shadow*.28);
  }
  const seal=ease(t,44.28,46.36);
  for(let i=0;i<9;i++){
    const r=(.023+.0022*i)*(.84+.16*seal);
    pen(seq(55,u=>{
      const a=TAU*u, wr=.004*Math.sin(a*5+i*.62+t*.77);
      return [collar[0]+(r+wr)*Math.cos(a),collar[1]+(r*.23+.004*i/9)*Math.sin(a)];
    }),appear*seal*(.18+.28*rand(i+31)));
  }
  for(let i=0;i<8;i++)pen(seq(94,u=>capRim(F,u,(i-3.5)*.31)),appear*outline*(i===3?.92:.30+.23*rand(i+74)));
}

export function paintUnderstory(m,stroke,mask,drawTunnel){
  const {t}=m, settle=ease(t,EXIT_START,45.13), shift=ease(t,43.82,46.45);
  const tilt=understoryRoll(t);
  const F={t,x:.50+.032*Math.sin((t-44.10)*.94)*shift,
    y:mix(.465,.393,shift)+.018*Math.sin((t-45)*.78)*shift,
    rx:.421+.021*Math.sin((t-44)*.71)+.008*m.kick,
    ry:.127+.018*Math.sin((t-45)*.74)};
  const glide=ease(t,44.6,48.55)-ease(t,49.12,51.25);
  const scale=1+.088*glide-.12*Math.sin(Math.min(Math.PI,Math.max(0,tilt)))**2;
  const C=Math.cos(tilt)*scale,S=Math.sin(tilt)*scale;
  const world=([x,y])=>[.5+C*(x-.5)-.75*S*(y-.5),.5+C*(y-.5)+(4/3)*S*(x-.5)];
  const pen=(p,w)=>stroke(p.map(world),w);
  const cut=(p,w)=>mask(p.map(world),w);
  const forest=ease(t,42.98,45.52);
  landscape(m,pen,cut,forest);
  mushroom(m,pen,cut,F,settle);
  if(settle<1)drawTunnel((line,w)=>{
    if(!settle){stroke(line,w);return;}
    const reshape=settle*.985;
    pen(line.map(p=>{
      const a=Math.atan2((p[1]-.505)*.75,p[0]-.5);
      const rim=capRim(F,frac(a/TAU),0);
      // The rapidly flying, original tunnel strokes keep their identities.
      // Their depth contracts into the rim before the etched gills take over.
      return [mix(p[0],rim[0],reshape),mix(p[1],rim[1],reshape)];
    }),w*(1-settle)**1.1*(1+.56*settle));
  });
  const drift=ease(t,43.00,46.02);
  for(let i=0;i<85&&drift>0;i++){
    const q=frac(rand(i+38)+t*(.077+.11*rand(i+14)));
    const a=rand(i+904)*TAU+.16*Math.sin(t*.93+q), r=.12+q*.48;
    const x=F.x+Math.cos(a)*r+.056*q*Math.sin(t*.52+i), y=F.y+Math.sin(a)*r*.56+q*.33;
    const d=.0018+.006*rand(i+93)+m.hat*.009;
    const launch=ease(t,49.42,49.68)*(1-ease(t,50.02,50.64));
    const w=drift*Math.sin(q*Math.PI)*(.26+.60*rand(i+277))*(.84+.26*m.hat+.50*launch);
    pen([[x-d*.64,y-d*.32],[x+d*.37,y+d*.63]],w);
    if(i%9===0)pen([[x,y],[x-d*.65,y+d*.57]],w*.43);
  }
}
