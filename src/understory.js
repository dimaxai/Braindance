import { exteriorDeck, exteriorHero, shipInterior, SHIP_CUES, SHIP_END } from './ship-flight.js';
export { SHIP_CUES };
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
export const UNDERSTORY_END=SHIP_END;

function capRim(frame,u,k=0){
  const a=u*TAU;
  const b=.015*Math.sin(a*3+frame.t*.91)+.0085*Math.sin(a*13-frame.t*.48);
  return [frame.x+(frame.rx+b+k*.0029)*Math.cos(a),
    frame.y+(frame.ry+k*.002)*Math.sin(a)+.025*Math.cos(a)-.010*Math.sin(a*3)];
}
function mushroom(m,pen,mask,F,outline,stemGain,ship){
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
  mask(bounds,.96*appear*stemGain);pen(bounds,appear*1.18*stemGain);
  for(let i=0;i<48;i++){
    const q=(i/47-.5)*1.97;
    const lo=rand(i*17+2)*.34, hi=.77+rand(i*33+7)*.23;
    const ring=seq(22,u=>stem(mix(lo,hi,u),q+.025*Math.sin(u*15+i)));
    pen(ring,appear*(.19+.45*rand(i+559))*k*stemGain);
  }
  for(let i=0;i<14;i++){
    const q=(i+.2)/15, p=stem(.92+.06*rand(i+185),q*2-1), angle=rand(i+193)*Math.PI;
    const length=.05+rand(i+838)*.13;
    pen(cubic(p,[p[0]+length*.31*Math.cos(angle),p[1]+.05],
      [p[0]+length*.67*Math.cos(angle),p[1]+.032],[p[0]+length*Math.cos(angle),p[1]+.085],13),
      appear*(.29+rand(i+83)*.44)*stemGain);
  }

  const crest=[x-.045,y-.322];
  const roof=cubic(L,[x-F.rx*.98,y-.20],[x-.22,y-.404],crest,34)
    .concat(cubic(crest,[x+.157,y-.300],[x+F.rx*.86,y-.291],R,34).slice(1))
    .map(([X,Y],i)=>[X,Y+.010*Math.sin(i*.26)*Math.sin(i/68*Math.PI)]);
  const underside=seq(82,u=>capRim(F,u*.5));
  const body=roof.concat(underside);
  mask(body,.98*appear);
  pen(roof,appear*(1.22+.22*ship));

  for(let j=0;j<12;j++){
    const p=(j+1)/13;
    pen(roof.map(([X,Y],i)=>[mix(X,mix(L[0],R[0],i/(roof.length-1)),p*.12),
      mix(Y,y-.052,p*.89)+.009*Math.sin(i*.14+j*.73)*p]),appear*(.20+.34*rand(j+79))*(1-ship*.50));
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
    const shadow=side>=0?1-.15*ship:.49-.29*ship;
    pen(contour.slice(0,n),appear*shadow*(.23+.46*r)*(.82+m.mid*.31)*(1-ship*.55));
    if(i%5===0)pen(contour.slice(0,n).map(([x,y],j)=>[x+.004*Math.sin(j/20*Math.PI),y+.008]),appear*shadow*.28*(1-ship*.55));
  }
  const seal=ease(t,44.28,46.36);
  for(let i=0;i<9;i++){
    const r=(.023+.0022*i)*(.84+.16*seal);
    pen(seq(55,u=>{
      const a=TAU*u, wr=.004*Math.sin(a*5+i*.62+t*.77);
      return [collar[0]+(r+wr)*Math.cos(a),collar[1]+(r*.23+.004*i/9)*Math.sin(a)];
    }),appear*seal*(.18+.28*rand(i+31)));
  }
  for(let i=0;i<8;i++)pen(seq(94,u=>capRim(F,u,(i-3.5)*.31)),appear*outline*(i===3?.92:.30+.23*rand(i+74))*(1-ship*.45));
  if(ship>0)pen(seq(76,u=>capRim(F,u*.52)),appear*ship*1.62);
  return stem;
}

export function paintUnderstory(m,stroke,mask,drawTunnel){
  const {t}=m, settle=ease(t,EXIT_START,45.13), shift=ease(t,43.82,46.45);
  const view=ease(t,55.05,56.40);
  if(view===1)return shipInterior(m,stroke,mask,1);
  const ship=ease(t,49.42,50.60);
  const enter=ease(t,54.62,56.16);
  const tilt=ship*(.048*Math.sin(t*.92)+.017*m.kick);
  const F={t,x:.50+.032*Math.sin((t-44.10)*.94)*shift,
    y:mix(.465,.393,shift)+.018*Math.sin((t-45)*.78)*shift-.117*ship+.18*enter,
    rx:.421+.021*Math.sin((t-44)*.71)+.008*m.kick,
    ry:.127+.018*Math.sin((t-45)*.74)};
  const glide=ease(t,44.6,48.55)-ease(t,49.12,51.25);
  const scale=1+.088*glide+enter*1.79;
  const C=Math.cos(tilt)*scale,S=Math.sin(tilt)*scale;
  const track=ease(t,54.22,55.94);
  const px=mix(.50,F.x+.061,track),py=mix(.50,F.y+.049,track),oy=mix(.50,.325,track);
  const world=([x,y])=>[.5+C*(x-px)-.75*S*(y-py),oy+C*(y-py)+(4/3)*S*(x-px)];
  const pen=(p,w)=>stroke(p.map(world),w*(1-view));
  const cut=(p,w)=>mask(p.map(world),w*(1-view));
  const ground=ease(t,43.72,45.3)*(1-ship*.67);
  for(let i=0;i<41&&ground>0;i++){
    const q=rand(i*17+1), x=rand(i*23+14), y=.79+q*.204;
    pen([[x-.04*q,y],[x,y-.006],[x+.014+.062*q,y+.013*rand(i+6)]],ground*(.12+.30*q));
  }
  const stem=mushroom(m,pen,cut,F,settle,1-.75*ease(t,45.30,47.12)-.25*ship,ship);
  const hatch=exteriorDeck(m,pen,F,ship);
  if(stem)exteriorHero(m,pen,cut,F,stem,hatch);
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
  if(view>0){
    shipInterior(m,stroke,mask,view);
    // The projected hatch widens into the operating lamp on the same axis.
    const blend=ease(t,55.05,56.36), rim=seq(92,u=>{
      const a=TAU*u, P=world([hatch[0]+.087*Math.cos(a),hatch[1]+.052*Math.sin(a)]);
      return [mix(P[0],.5+.270*Math.cos(a),blend),mix(P[1],.31+.197*Math.sin(a),blend)];
    });
    stroke(rim,.92*Math.sin(Math.PI*view)**.50);
  }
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
