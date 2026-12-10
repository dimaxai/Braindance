import { badge, imprint, engrave } from './film-motifs.js';
// Final acts of Shatter the Silence. All cues are absolute seconds.
// Geometry is evaluated directly at a timestamp, independent of render order.
const T=2*Math.PI, clamp=(x)=>Math.max(0,Math.min(1,x));
const mix=(a,b,u)=>a+(b-a)*u;
const step=(t,a,b)=>{
  const u=clamp((t-a)/(b-a));
  return u*u*u*(10+u*(-15+6*u));
};
const fract=x=>x-Math.floor(x);
const rand=i=>fract(Math.sin(i*81.71+8.2)*43261.539);
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const line=(A,B,u)=>A.map((a,i)=>mix(a,B[i],u));
const bez=(A,B,C,D,n=22)=>seq(n,u=>{
  const v=1-u;
  return A.map((a,i)=>a*v*v*v+3*B[i]*u*v*v+3*C[i]*v*u*u+D[i]*u*u*u);
});
const ring=(r,k=1,n=48)=>seq(n,u=>[r*Math.cos(T*u),k*r*Math.sin(T*u)]);
const poly=(n,r,rot=0)=>seq(n,u=>[r*Math.cos(T*u+rot),r*Math.sin(T*u+rot)]);
const smoothPoly=(p,n=32)=>seq(n,u=>{
  const j=u*(p.length-1), i=Math.min(p.length-2,Math.floor(j));
  return line(p[i],p[i+1],j-i);
});
const hits=(t,cues,life=.4)=>Math.max(0,...cues.map(c=>t<c?0:Math.exp(-(t-c)/life)));
const map=(pts,f)=>pts.map(f);
const look=([x,y,z=0],yaw,pitch=0,zoom=1,ox=.5,oy=.5)=>{
  const ca=Math.cos(yaw),sa=Math.sin(yaw), cp=Math.cos(pitch),sp=Math.sin(pitch);
  const x1=ca*x-sa*z,z1=sa*x+ca*z,y1=cp*y-sp*z1,z2=sp*y+cp*z1;
  const f=zoom/(1+Math.max(-.55,z2)*.7);
  return [ox+x1*f,oy+y1*f*1.33333];
};
const window=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d));
const at=(x,y)=>([u,v])=>[x+u,y+v];

export const FINALE_START=86.20;
export const FINALE_END=289.16;
export const FINALE_CUES=Object.freeze({
  relay:86.32, archive:98.06, hood:110.8, seed:124.0, wake:137.9,
  machine:149.24, rupture:159.06, flock:174.82, wings:183.86,
  valley:196.94, rise:208.96, canopy:221.38, release:233.78,
  walk:247.8, horizon:259.18, home:278.30
});

// The front face of the relay remains centered while the perspective rolls
// into the board plane. Each side becomes a bank of traces and moving current.
function trace(i,t){
  const s=i%2?1:-1, j=(i>>1)%16, y=(j-7.5)*.021;
  const z=.21+rand(i+61)*.52;
  const angle=.06*Math.sin(i*.89)+.018*Math.sin(t*.81+i*.34);
  return [[.10*s,y,0],[(.16+.014*(j%3))*s,y,0],
    [(.23+.012*(j%4))*s,y+angle,z*.23],[(.32+.025*(j%5))*s,y+angle,z*.45],
    [(.38+.012*(j%5))*s,y*1.6,z*.66],[(.48+.18*rand(i))*s,y*2.15,z]];
}
function archiveRail(i,t){
  const s=i%2?1:-1,j=(i>>1)%16,r=.25+(j%4)*.078,y=-.51+(j>>2)*.28;
  return [[s*r,y,-.55],[s*r,y,-.22],[s*r,y,.14],[s*r,y,.43],[s*r,y,.77],[s*r,y,1.20]];
}
function relayArchive(m,pen,mask,hero,relay){
  const t=m.t;
  const fly=step(t,86.20,88.18), turn=step(t,89.86,92.34), stack=step(t,95.82,99.54);
  const exit=step(t,109.70,112.62);
  const y=.5-.034*(1-fly)-.02*turn, zoom=mix(1,1.57,fly)-.42*stack+.35*exit;
  const yaw=.32*Math.sin((t-89)*.48)*turn*(1-stack)-.62*stack*exit;
  const pitch=.87*turn*(1-stack)-.16*stack;
  const Proj=p=>look(p,yaw,pitch,zoom,.5,y);
  const pull=step(t,86.20,88.60);
  if(pull<1){
    const R=relay();
    const transform=p=>p.map(([x,v])=>[.5+(x-.5)*(1+2.35*fly),.5+(v-.5)*(1+2.35*fly)]);
    R.draw((p,w)=>pen(transform(p),w*(1-pull)),(p,w)=>mask(transform(p),w*(1-pull)));
    for(let i=0;i<8;i++){
      const target=badge.map(([x,y])=>Proj([x*mix(.080,.250,i/8),y*mix(.080,.218,i/8),.013*i]));
      const init=transform(R.face(i));
      pen(target.map((p,j)=>line(init[j],p,pull)),.70*pull+hits(t,[86.32,87.10],.4)*.43);
    }
  }
  const life=step(t,89.16,91.54), beat=.48+.53*m.kick+.44*m.snap;
  for(let i=0;i<32&&life>0;i++){
    const path=trace(i,t).map((p,j)=>line(p,archiveRail(i,t)[j],stack));
    const a=fract((t-89)*(.37+.14*rand(i))+rand(i+20))*5, z=Math.floor(a);
    const q=line(path[z],path[z+1],a-z);
    pen(path.map(Proj),life*(1-exit)*(.31+.36*rand(i+57))*(1-.69*stack));
    pen([line(path[z],q,.75),q].map(Proj),life*(1-exit)*beat*(1.38-.81*stack));
  }
  const centre=window(t,88.78,90.88,96.24,99.54);
  for(let i=0;i<8;i++){
    const r=.092-i*.007,z=i*.023, a=.018*Math.sin(t*1.58+i*.2)+.34*(1-turn);
    pen(badge.map(([x,y])=>Proj([r*(x*Math.cos(a)-y*Math.sin(a)),r*(x*Math.sin(a)+y*Math.cos(a)),z])),
      centre*(.5+.8*beat*(1-i/9)));
    for(const s of [-1,1]){
      const d=(i-3.5)*.017;
      pen([[d,.084*s,z],[d,.11*s,z],[d+.006,.12*s,z]].map(Proj),centre*.7);
    }
  }
  // Lettering lives on an engraved front face, normal to the camera for the hold.
  // Its endpoints run out into the same plane from which the traces grow.
  const plate=window(t,86.66,88.42,89.80,92.26);
  if(plate>0){
    const fold=step(t,86.57,88.28), roll=turn*.24, kl=1+.22*fly;
    const P=(x,y,z)=>look([x*kl,y*kl,z],roll+.53*turn-.54*(1-fold),.08+.67*turn+.31*(1-fold),.98,.50,.506);
    const face=[[-.320,-.111],[.247,-.111],[.32,-.068],[.32,.104],[-.266,.104],[-.32,.063],[-.32,-.111]];
    const corners=[[-.185,.0],[0,-.183],[.146,-.061],[.185,.0],[0,.183],[-.148,.045],[-.185,0]];
    const shape=face.map((p,j)=>line(corners[j],p,fold));
    for(let i=3;i>=0;i--){
      const surface=shape.map(([x,y])=>P(x,y,i*.024));
      if(i===0)mask(surface,plate*.99);
      pen(surface,plate*(i===0?1.32:.29+.14*i));
    }
    const show=window(t,87.80,88.32,90.46,92.16);
    const flow=step(t,90.08,92.16);
    engrave('SHATTER',pen,P,{y:-.068,advance:.062,height:.048,opacity:show,flow});
    engrave('THE SILENCE',pen,P,{y:.008,advance:.040,height:.043,opacity:show,flow});
    for(const sx of [-1,1]){
      for(let j=0;j<4;j++){
        const d=(j-1.5)*.031;
        pen([P(sx*.316,d,0),P(sx*.347,d,0),P(sx*.39,d+.012*sx,.036)],plate*(.58+.21*m.kick));
      }
    }
  }
  if(stack<=0)return;
  // The bright edge of the relay is carried into the first window. The
  // other caskets answer later and are dimmer: there is one destination.
  const near=step(t,96.64,100.34);
  const come=step(t,104.64,110.8);
  const traceTime=step(t,95.82,99.22)*(1-step(t,102.2,106.34));
  if(traceTime>0){
    const pts=bez(Proj([.03,-.078,.014]),[.614,.425],[.501,.615],[.5,.796],24);
    pen(pts,traceTime*1.16);
    const U=fract((t-96)*.67);
    const a=pts[Math.floor(U*24)], b=pts[Math.min(24,Math.floor(U*24)+2)];
    pen([a,b],traceTime*(1.37+.42*m.snap));
  }
  for(let j=6;j>=0;j--){
    for(const s of [-1,1]){
      const d=.23+j*.239-.65*step(t,100.34,105.22);
      const f=.39/(Math.max(.26,.65+d)), w=.19*f;
      const x=.5+s*.52*f-.07*Math.sin((t-100)*.36), y=.48-.025*f;
      const visible=near*(1-exit)*(1-step(f,1.05,1.49))*step(t,98.78+j*.26,100.2+j*.25)*(.64-.055*j);
      if(visible<.005)continue;
      capsule(m,pen,mask,hero,x,y,w,.32*f,s*.23,visible,false);
    }
  }
  const approach=step(t,97.80,105.22), nearFace=window(t,97.80,100.34,110.10,112.62);
  capsule(m,pen,mask,hero,.5,.49,mix(.058,.258,approach*.46+come*.54),.08+.241*approach+.056*come,
    -.13+.70*come,nearFace,true);
  if(exit>0)hoodMemory(m,pen,mask,hero,exit);
}

function capsule(m,pen,mask,hero,x,y,w,h,yaw,opacity,alive){
  if(opacity<.003)return;
  const t=m.t, mark=alive?step(t,103.72,107.20):0;
  const response=alive?window(t,106.16,107.56,109.50,111.04):0;
  const f=([a,b])=>[x+a*w,y+b*h];
  const shell=[[-.59,-1], [.62,-1],[1,-.69],[1,.72],[.58,1],[-.61,1],[-1,.70],[-1,-.69],[-.59,-1]];
  mask(shell.map(f),opacity*.99);pen(shell.map(f),opacity*(alive?1.63:1.04));
  for(let j=0;j<2;j++){
    const d=.76+j*.058;pen(shell.map(([a,b])=>f([a*d,b-dot(a,b)*j*.019])),opacity*(.33+j*.14));
  }
  const p=hero(m,pen,mask,{x,y:y+h*.47,k:h*.79,yaw,roll:.021*Math.sin(t*2+y*12),reach:response*.66,
    light:opacity*(alive?1.03:.56),trace:alive?(.65+.85*mark):0,watch:.65*response});
  for(const s of [-1,1]){
    const V=bez(f([s*.72,-.99]),f([s*.65,-1.23]),f([s*1.37,-1.04]),f([s*1.46,-1.29]),14);
    pen(V,opacity*.69);
    for(let i=0;i<5;i++){
      const H=-.61+i*.25;
      pen([f([s*.72,H]),f([s*.91,H])],opacity*(.43+.4*m.hat));
    }
  }
  if(!alive)return;
  // A registered reverse reflection and the same three stitches establish
  // identity; only the centre figure moves in response.
  if(response>0&&p?.wrists?.[0]){
    const Q=p.wrists[0], dx=w*.78, dy=h*.09;
    const A=[Q[0]-dx,Q[1]+dy], D=[Q[0]-.008,Q[1]+.006];
    const hand=bez(A,[A[0]+dx*.29,A[1]+dy*.53],[D[0]-.041,D[1]+.018],D,18);
    pen(hand,response*opacity*1.29);
    for(let j=0;j<3;j++){
      const a=hand[10+j*2];
      pen([a,[a[0]-.017,a[1]-.018]],response*opacity*1.35);
    }
    for(let j=0;j<4;j++)pen(ring(.013+j*.012,.63,28).map(at(D[0],D[1])),
      response*opacity*(.91-.17*j)*(.67+.34*m.mid));
  }
}
function dot(a,b){return Math.sin(a*Math.PI)*b;}

export const PALM_CUE=149.24, FIRST_CONTACT=159.06;
function seedContour(x,y,r,motion=0){
  return seq(44,u=>{
    const a=T*u, k=Math.sin(a);
    return [x+r*.69*Math.cos(a)*(1-.19*k),y+r*k+motion*(.006*Math.sin(a*4))];
  });
}
function hoodMemory(m,pen,mask,hero,v){
  const t=m.t;
  if(v<.002)return;
  const spot=step(t,113.22,118.88), close=step(t,120.14,125.42), tilt=step(t,127.20,133.72);
  const release=step(t,134.84,138.28), macro=window(t,118.88,124.90,132.16,137.70);
  const turn=step(t,112.0,116.64), x=mix(.50,.288,spot)*(1-.16*tilt), scale=mix(.37,.72,turn)*mix(1,.79,tilt);
  hero(m,pen,mask,{x,y:.83+.23*turn+.18*release,k:scale,yaw:.14+spot*.91,
    roll:-.10*spot,reach:.64*close,trace:1,watch:close,light:v*(1-release)*(1-.87*macro)});
  const z=.5+.13*spot-.116*macro, y=.57-.12*close-.048*macro;
  // The seed is beyond the glass. Perspective and the masked hand make the
  // distance visible, instead of making it appear on top of the glove.
  const R=.024+close*.079+macro*.07;
  const appeared=step(t,114.72,119.72), seedVis=v*appeared*(1-.51*release);
  for(let j=0;j<9;j++){
    const a=(j-4)*.012;
    const contour=seedContour(z,y,R,1).map(([x0,y0])=>[z+(x0-z)*(.92+j*.012)+a*Math.sin((y0-y)*8),y0]);
    if(j===0)mask(contour,seedVis*.98);
    pen(contour,seedVis*(j===0?1.16:.22+.032*j));
  }
  const sprout=step(t,121.22,130.44);
  pen(bez([z,y],[z+.026,y+R*.38],[z+.008,y-R*.64],[z+.046,y-R*1.16],23),seedVis*sprout*1.34);
  for(const s of [-1,1]){
    const a=[z+s*.009,y-R*.48+s*.015];
    const end=[z+s*.094,y-R*.81-s*.023];
    const veins=bez(a,[a[0]+s*.012,a[1]-.041],[end[0]-s*.021,end[1]-.020],end,14)
      .concat(bez(end,[end[0]-s*.046,end[1]+.038],[a[0]-s*.01,a[1]+.011],a,13));
    pen(veins,seedVis*sprout*(s<0?.85:1.30));
  }
  const pane=window(t,117.40,124.32,135.20,139.32);
  if(pane>0){
    const cx=.64-.075*macro,cy=.49;
    for(let j=-4;j<=4;j++){
      const a=j*.089, wob=.009*Math.sin(t*.68+j)*tilt;
      pen(bez([cx+a-.028,.09],[cx+a+.021,.33],[cx+a+.05,.65],[cx+a+wob,.95]),v*pane*(j%4===0?.37:.16));
      if(j%2===0)pen(bez([.218,cy+a-.04],[.40,cy+a],[.66,cy+a+.01],[.884,cy+a+.072]),v*pane*.21);
    }
  }
  const touch=window(t,125.34,129.90,135.54,138.30);
  if(touch>0){
    const Z=[z+.118,y+.072], A=[.89,1.14];
    const near=step(t,125.34,130.44)-.32*step(t,132.16,135.20);
    const F=[mix(.89,Z[0],near),mix(.86,Z[1],near)];
    const D=[F[0]+.12,F[1]+.018];
    const rim=bez(A,[.82,.85],[.82,F[1]+.15],[F[0]-.038,F[1]+.080],20)
      .concat(bez([F[0]-.038,F[1]+.080],[F[0]-.062,F[1]+.009],[F[0]-.017,F[1]-.031],F,16))
      .concat(bez(F,[F[0]+.060,F[1]+.041],D,[1.12,1.05],23));
    mask(rim,v*touch*.97);pen(rim,v*touch*1.45);
    for(let i=0;i<3;i++){
      const dx=i*.026;
      const U=[F[0]+.021+dx,F[1]+.040-dx*.29];
      pen(bez([U[0]+.028,U[1]+.12],[U[0]+.014,U[1]+.055],[U[0]-.022,U[1]-.019],U,14),v*touch*.66);
      pen([[.786+i*.021,.866-i*.017],[.819+i*.021,.879-i*.017]],v*touch*1.55);
    }
    for(let j=0;j<4;j++){
      const r=.02+j*.021;
      pen(ring(r,.64,28).map(at(...F)),v*touch*near*(.56-j*.09));
    }
  }
}

const CUT_HITS=[159.06,159.44,160.02,161.18,163.10,164.64,164.82,165.02,166.56,168.10,171.18,172.72];
function sawProject(t){
  const approach=step(t,143.84,PALM_CUE), tilt=step(t,150.78,158.86);
  const yaw=mix(-.51,.21,tilt)+.045*Math.sin(t*2)*(1-tilt)+hits(t,CUT_HITS,.20)*.012;
  const a=-.23-tilt*.36, ready=step(t,PALM_CUE,155.60);
  return ([x,y,z=0])=>look([x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z],yaw,.32-.21*tilt,
    .95+tilt*.14,.55+(1-approach)*.17+(1-ready)*.23,.46-.04*tilt+(1-ready)*.06);
}
const BITE=[-.410,.013,-.034];
export const firstSpark=t=>sawProject(t)(BITE);
const cutAxis=(x,tip)=>tip[1]-.46*(x-tip[0]);
function latticePoint(i,j,t){
  const u=(i-11)/11,v=(j-10)/10;
  const pan=.21*Math.sin((t-137.9)*.35);
  const a=step(t,135.88,149.24);
  const x=.5+u*.58+Math.sin(v*4+t*.58)*.07*(1-a);
  const y=.50+v*.54+.04*Math.sin(u*4+t*.47)*(1-a);
  return look([x-.5,y-.5,.19*Math.cos(u*2.7)*Math.sin(v*2)+.32*a],pan*(1-a),.28*a,1.14+.15*a,.5,.5);
}
function mesh(m,pen,v){
  if(v<.002)return;
  const t=m.t, unfold=step(t,134.84,141.20);
  const rip=.34*step(t,FIRST_CONTACT,160.04)+.35*step(t,160.04,164.64)+.31*step(t,164.64,168.10);
  const shards=step(t,170.80,175.02);
  const impact=hits(t,CUT_HITS,.16), L=step(t,159.06,165.02), tip=firstSpark(t);
  const edge=x=>step(L,clamp(Math.abs(x-tip[0])/.91)*.82,clamp(Math.abs(x-tip[0])/.91)*.82+.14);
  const tear=(p,s)=>{
    const u=edge(p[0])*rip;
    return [p[0]+u*s*.054,p[1]+u*s*(.109+.033*Math.sin(p[0]*12+t*1.7))];
  };
  const filament=(a,b,w)=>{
    if(rip<=0){pen([a,b],w);return;}
    const A=a[1]-cutAxis(a[0],tip),B=b[1]-cutAxis(b[0],tip),x=(a[0]+b[0])/2;
    const spread=(.009+.047*rip)*edge(x);
    if(spread<.002){pen([a,b],w);return;}
    for(const s of [-1,1]){
      const a0=s*A-spread,b0=s*B-spread;
      if(a0<=0&&b0<=0)continue;
      const c=a0>0?a:line(a,b,a0/(a0-b0)),d=b0>0?b:line(a,b,a0/(a0-b0));
      pen([tear(c,s),tear(d,s)],w);
    }
  };
  for(let i=0;i<23;i++){
    const u=i/22, opening=step(t,135.30+u*1.6,137.9+u*2.8);
    for(let j=0;j<20;j++){
      const A=latticePoint(i,j,t), C=latticePoint(i,j+1,t);
      const shell=[.63+(.058+rand(i)*.08)*Math.cos(u*T),.465+.023*Math.sin(u*T+j*.12)];
      const a=line(shell,A,unfold), b=line(shell,C,unfold);
      const weight=(.095+.28*rand(i+j*19)+.10*m.mid)*opening*(1-shards);
      filament(a,b,v*weight*(i%4===0?1.8:1));
      if(i<22&&(j%3===0||rip>0))
        filament(a,line(shell,latticePoint(i+1,j,t),unfold),v*weight*(j%6===0?1.55:.85));
    }
  }
  if(rip>0){
    for(let s of [-1,1])for(let i=0;i<5;i++){
      const e=.017+rip*.048+.014*i, end=mix(tip[0]+.01,1.14,L);
      const p=seq(35,u=>{
        const x=mix(tip[0],end,u);
        return tear([x,cutAxis(x,tip)+s*e+.012*Math.sin(u*29+i+t*4)*(1+.7*impact)],s);
      });
      pen(p,v*(.32+.69*impact)*(1-i/7)*(1-shards));
    }
  }
}
function bladeStage(m,pen,mask,hero){
  const t=m.t, entrance=step(t,135.30,140.20);
  const cage=step(t,136.72,141.2), unfold=step(t,143.84,149.24);
  const rip=step(t,159.06,171.18), leave=step(t,170.80,174.82);
  const free=window(t,166.56,168.90,171.18,174.82);
  if(free>0){
    for(const dir of [-1,1]){
      const x=.53+dir*.153,y=.50-dir*.064,push=step(t,166.56+dir*.13,171.18);
      const V=[[-.037,-.096],[.036,-.096],[.056,-.069],[.056,.063],[.033,.089],[-.038,.089],[-.055,.058],[-.055,-.067],[-.037,-.096]];
      pen(V.map(([a,b])=>[x+a-dir*push*.083,y+b+.041*push]),free*.75);
      capsule(m,pen,mask,hero,x+dir*.077*push,y,.060,.094,dir*.44,free*.52,false);
    }
  }
  mesh(m,pen,entrance);
  // A quiet image of the captive. As the grid straightens, the arm is
  // revealed to be on the other side of the glass.
  const alive=cage*(1-step(t,150.70,154.84)), reach=step(t,141.74,146.40);
  const figure=alive>0?hero(m,pen,mask,{x:mix(.48,.257,unfold),y:.84+.04*reach,
    k:.53,yaw:.49-Math.sin(t*.38)*.17,reach:.78*reach,light:alive*.97,watch:.65}):null;
  if(figure?.wrists?.[1]){
    const p=figure.wrists[1];
    const decide=window(t,143.22,146.40,150.64,154.84);
    const Q=sawProject(t)([.118,.014,-.067]);
    const glint=step(t,146.30,PALM_CUE);
    const cord=bez(p,[p[0]+.076,p[1]-.09],[Q[0]-.10,Q[1]+.163],Q,29);
    pen(imprint(...p,.023,1.27),decide*1.52);
    pen(cord.slice(0,Math.max(2,Math.floor(glint*cord.length))),decide*.77);
    const q=cord[Math.min(28,Math.max(0,Math.floor(glint*29)))];
    pen(imprint(...q,.015,1.18),decide*(1.08+m.snap*.87));
  }
  if(unfold<=0)return;
  const beat=hits(t,CUT_HITS,.20);
  const alpha=unfold*(1-leave), P=sawProject(t);
  const emit=(p,w)=>pen(p.map(P),w*alpha);
  const black=(p,w)=>mask(p.map(P),w*alpha);
  const hull=[[-.083,-.094], [.105,-.095], [.149,-.038],[.151,.064],[.107,.11],[-.073,.107],[-.134,.064],[-.138,-.036],[-.083,-.094]];
  const blade=[[-.049,-.041],[-.345,-.042],[-.383,-.035],[-.409,-.012],[-.415,.013],[-.408,.036],[-.386,.055],[-.353,.062],[-.048,.058],[-.049,-.041]];
  const atDepth=(p,z)=>p.map(([x,y])=>[x,y,z]);
  const armLift=step(t,147.44,155.30);
  for(let i=0;i<7;i++){
    const q=(i-3)*.016;
    emit(bez([.60+q,.20,-.041],[.346+q,.16,-.024],[.27+q,-.03,.024],
      [.123, q+.025,.045],19),(.32+.32*rand(i))*armLift);
  }
  for(const z of [.10,.066,-.042,-.067]){
    const face=atDepth(hull,z);black(face,.91);emit(face,z<0?1.32:.55);
  }
  for(let i=0;i<6;i++){
    const p=hull[i];emit([[p[0],p[1],.10],[p[0],p[1],-.067]],.81);
  }
  for(const z of [.035,-.028]){
    const edge=atDepth(blade,z);black(edge,.7);emit(edge,1.29);
    for(let j=0;j<7;j++){
      emit([[-.386+j*.048,-.029,z],[-.376+j*.048,-.018,z],[-.35+j*.048,-.018,z]],.53);
    }
  }
  for(const y of [-.04,.057]){
    const shift=fract(t*(1.3+2.9*m.mid));
    for(let i=0;i<20;i++){
      const d=(i+shift)/20,x=mix(-.376,-.119,d);
      emit([[x,y,-.035],[x+.008,y+Math.sign(y)*.011,-.043],[x+.015,y,-.035]],.65+.65*beat);
    }
  }
  for(let i=0;i<5;i++){
    const yt=-.064+i*.029;
    emit([[-.018,yt,-.084],[.067,yt,-.084],[.112,yt+.01,-.060]],.40);
  }
  for(let i=0;i<3;i++){
    const rad=.019+i*.009;
    emit(badge.map(([x,y])=>[x*rad+.042,y*rad+.017,-.09]),.49+.15*i+.44*hits(t,[PALM_CUE,155.32,FIRST_CONTACT],.37));
  }
  // Screen-space spark projection comes from the same vertex as the drawn
  // blade tip. The black mesh opens from that coordinate on the first hit.
  const bite=firstSpark(t), flash=hits(t,CUT_HITS,.09);
  if(t>=FIRST_CONTACT&&flash>0&&leave<1){
    for(let i=0;i<14;i++){
      const a=i/14*T, r=.012+.038*rand(i+51)*flash;
      pen([bite,[bite[0]+Math.cos(a)*r,bite[1]+Math.sin(a)*r*1.3]],flash*(1-leave)*1.30);
    }
  }
  for(let j=0;j<154&&rip>0;j++){
    const idx=j%CUT_HITS.length, age=t-CUT_HITS[idx]-(j%11)*.014;
    if(age<0||age>2.9)continue;
    const c=rand(j+87), b=rand(j*3), s=j%2?1:-1;
    const S=firstSpark(CUT_HITS[idx]);
    const x0=S[0], y0=S[1];
    const x=x0+(b-.61)*age*(.16+c*.53), y=y0+s*age*(.070+b*.21)+age*age*.035;
    const w=(1-age/2.9)**1.85*(.52+c*1.12);
    pen([[x,y],[x+(b-.48)*.018*(1+c),y+s*.012]],w*(1-leave));
    if(j%8===0)pen([[x,y],[x+.007,y-.012],[x-.006,y-.003],[x,y]],w*.61*(1-leave));
  }
}

function wingPoint(m,s,u,v){
  const t=m.t, launch=step(t,183.86,185.54), glide=step(t,192.04,196.94);
  const x=.019+u*(.414-.072*v)+Math.sin(v*Math.PI)*u*.025;
  const edge=-.039-(.097+.12*(1-v))*Math.sin(u*Math.PI*.69);
  const y=edge+v*u*(.178+.095*Math.sin(Math.PI*u))-.088*u**4*v;
  const flap=(.26+.54*Math.sin((t-182)*1.79)+.13*m.mid)*launch*(1-.65*glide);
  const tx=x*Math.cos(flap),tz=x*Math.sin(flap)+.036*Math.sin(v*Math.PI)*(u+.24);
  const yaw=.55*Math.sin((t-185)*.29)+.09*m.side;
  const shift=.055*Math.sin((t-184)*.44), lift=.025*Math.sin(t*.92);
  return look([s*tx,y,tz],yaw,.11,1.05+glide*.47,.49+shift,.49+lift);
}
function flockWings(m,pen,mask){
  const t=m.t;
  const take=step(t,170.80,176.98), gather=step(t,179.1,185.02);
  const shore=step(t,193.66,200.21), rise=step(t,190.44,196.94);
  if(take<.002)return;
  // 136 identifiable shards: they leave the seam and become veins, rather
  // than dissolving out as an unrelated animal appears.
  for(let i=0;i<136;i++){
    const r=rand(i+9), z=rand(i+73), a=z*T+t*(.15+.09*r);
    const s=i%2?1:-1,u=.12+.86*rand(i*3+27),v=rand(i*7+90);
    const contact=firstSpark(FIRST_CONTACT);
    const sx=contact[0]-.028+r*.83;
    const seed=[sx,cutAxis(sx,contact)+s*(.026+.077*r)];
    const swirl=[.50+(.16+.39*r)*Math.cos(a)+s*.065*(1-gather),.51+(.12+.24*r)*Math.sin(a)+.045*Math.sin(i+t*.53)];
    const P=line(seed,swirl,take);
    const A=line(P,wingPoint(m,s,u,v),gather);
    const B=line([P[0]+.021*Math.cos(a+.62),P[1]+.025*Math.sin(a+.62)],wingPoint(m,s,Math.min(1,u+.075),v+.03),gather);
    const ground=p=>[mix(p[0],.5+(p[0]-.49)*1.53,shore),mix(p[1],.53+(p[1]-.5)*.62,shore)];
    const qt=.27+.70*rand(i+20)+m.hat*.18;
    pen([A,B].map(ground),take*qt*(1-shore*.90));
    if(i%4===0){
      const C=line([P[0]+.032*Math.cos(a+1.35),P[1]+.021*Math.sin(a+1.35)],wingPoint(m,s,Math.min(1,u+.045),v+.11),gather);
      pen([A,C,B].map(ground),take*qt*.52*(1-shore));
    }
  }
  for(let i=0;i<2;i++){
    const s=i===0?-1:1, U=step(t,174.82,184.20), att=step(t,181.5,184.20);
    const bite=firstSpark(FIRST_CONTACT), x=bite[0]+.12+i*.25,y=cutAxis(x,bite);
    const v=seq(26,u=>{
      const start=[x+s*.22*u,y+.085*u*Math.sin(u*Math.PI)+s*.027];
      const lift=[.5+s*(.082+u*.36),.54-(.15+u*.11)*Math.sin((.2+.65*u)*Math.PI)];
      const wing=wingPoint(m,s,u,0);
      return line(line(start,lift,U),wing,att);
    });
    pen(v,window(t,171.18,174.82,185.02,187.12)*(1.26+.27*m.kick));
  }
  const life=step(t,182.32,185.02);
  if(life<.001)return;
  for(const s of [-1,1]){
    const perspective=(u,v)=>{
      const p=wingPoint(m,s,u,v);
      const H=terrainLine(2+v*11,s<0?.5*(1-u):.5+.5*u,t);
      return line(p,H,shore);
    };
    const contour=seq(40,u=>perspective(u,0)).concat(seq(38,u=>perspective(1-u,1)));
    mask(contour,life*.81*(1-shore));
    pen(contour,life*(1.60-.85*shore));
    for(let i=0;i<7;i++){
      const v=i/7;
      const pts=seq(35,u=>perspective(u,v+.022*Math.sin(u*19+i)));
      pen(pts,life*(.38+.48*rand(i*19+s))*(1-.77*shore));
      if(i%2===0)pen(seq(21,u=>perspective(.21+u*.46,v+u*.17)),life*.58*(1-shore));
    }
    const spot=.56+.035*Math.sin(t*.61);
    for(let j=0;j<6;j++){
      const r=.021+j*.023;
      pen(seq(36,u=>perspective(spot+r*Math.cos(T*u),.47+r*2.7*Math.sin(T*u))),
        life*(.94-j*.10)*(1-shore)*(.65+.31*m.mid));
    }
  }
  const bodyVis=life*(1-shore);
  const fx=.49+.055*Math.sin((t-184)*.44),fy=.49+.025*Math.sin(t*.92);
  for(let j=0;j<9;j++){
    const v=j/9,r=.020*(.42+.58*Math.sin(Math.PI*v));
    pen(ring(r,.56,22).map(at(fx,fy+.11*v-.041)),bodyVis*(.66+.48*rand(j)));
  }
  for(const s of [-1,1]){
    const A=[fx+s*.009,fy-.048], end=[fx+s*.043,fy-.146-rise*.022];
    pen(bez(A,[fx+s*.013,fy-.082],[fx+s*.052,fy-.113],end),bodyVis*.94);
    pen(ring(.009,.98,19).map(at(...end)),bodyVis*(.41+.57*m.hat));
  }
}
function terrainLine(i,u,t){
  const x=mix(-.11,1.1,u);
  const climb=step(t,196.94,200.62), z=i*.020;
  const wave=Math.sin(u*7.7+z*2.4)*.078+Math.sin(u*16.1+i*.36)*.032+Math.sin(u*27+i*.51)*.013;
  return [x,.51+z*.43+wave*(.40+climb)+.018*Math.cos(t*.32+i*.34)];
}
function mountain(m,pen,mask){
  const t=m.t,V=window(t,195.40,200.21,210.70,221.38);
  if(V<.003)return;
  const drift=step(t,204.14,213.20), glide=step(t,198,203.02), zoom=1+1.49*drift+.25*glide;
  const mapLandscape=([x,y])=>[.5+(x-.5)*zoom-.062*drift,.5+(y-.5)*zoom+.12*drift];
  for(let j=0;j<18;j++){
    const pts=seq(74,u=>terrainLine(j,u,t)).map(mapLandscape);
    if(j%4===0)mask([...pts,[1.11,1.18],[-.11,1.18]],.71*V);
    pen(pts,V*(j%4===0?.97:.34+.27*rand(j*7)));
  }
  for(let i=0;i<40;i++){
    const x=rand(i*8)*1.09-.045,z=rand(i+80);
    const p=mapLandscape([x,.69+z*.23+.034*Math.sin(x*13)]);
    const k=.009+.024*z;
    pen(bez(p,[p[0]+k*.35,p[1]-k],[p[0]+k*.10,p[1]-k*2],[p[0]+k*.52,p[1]-k*3],9),
      V*step(t,199.52+i*.021,202.26+i*.027)*(.31+.51*z));
  }
  const moon=window(t,197.70,203.72,208.30,218.76);
  for(let j=0;j<13;j++){
    const rr=.071+j*.0092,a=t*.006+j*.12;
    pen(seq(54,u=>{
      const A=T*u+a;
      const X=.72+Math.cos(A)*rr, Y=.260+Math.sin(A)*rr*1.333+.009*Math.sin(A*11+j);
      return [X,Math.min(Y,terrainLine(1,(X+.11)/1.21,t)[1]-.018)];
    }),moon*V*(j%4===0?.79:.19+.18*rand(j+50)));
  }
}

const roadX=z=>.38*Math.sin(z*.81)-.12*Math.sin(z*1.77);
const roadY=z=>.033*Math.sin(z*2.7)-.096*Math.sin(z*.66);
function gardenCam(t,m){
  const down=step(t,200.21,210.40), skim=step(t,208.96,218.10);
  const hush=step(t,220.78,229.74), jump=step(t,235.12,247.50);
  const travel=step(t,246.26,257.24);
  const retreat=step(t,260.62,275.64), land=step(t,275.42,284.70);
  const z=-2.3+2.10*down+5.25*skim+1.01*hush+3.46*jump+3.13*travel+1.8*retreat+.65*land;
  const h=mix(2.42,1.18,down)+.07*hush+.29*jump-.57*retreat-.38*land;
  const view=mix(.40,.27,skim)+.099*hush+.015*jump+.14*retreat-.17*land;
  return {z,P:([x,y,Z])=>{
    const d=Z-z;
    if(d<.165)return null;
    const k=1.03/(.32+d);
    return [.5+(x-roadX(z+1.8))*k,view+(h-.036*m.kick-y)*k];
  }};
}
function worldPen(pts,P,pen,w){
  if(w<.003)return;
  let previous=null,chain=[];
  for(const p of pts){
    const q=P(p);
    if(q){chain.push(q);previous=q;}
    else if(previous){if(chain.length>1)pen(chain,w);previous=null;chain=[];}
  }
  if(chain.length>1)pen(chain,w);
}
function fern(A,s,L,P,pen,life){
  const path=bez(A,[A[0]+s*.03,A[1]+L*.64,A[2]],[A[0]+s*L*.29,A[1]+L*.82,A[2]+L*.20],
    [A[0]+s*L*.83,A[1]+L*.86,A[2]+L*.37],10);
  worldPen(path,P,pen,.60*life);
  for(let j=2;j<=9;j++){
    const p=path[j], k=Math.sin(j/11*Math.PI)*L*.26, x=s*k;
    for(const dir of [-1,1]){
      worldPen(bez(p,[p[0]+x*.09,p[1]+k*.30,p[2]+dir*k*.38],
        [p[0]+x*.71,p[1]+k*.28,p[2]+dir*k*.76],[p[0]+x*.83,p[1]+k*.025,p[2]+dir*k],5),
        P,pen,life*(.38+.22*rand(j)));
    }
  }
}
function gardenTree(i,t,m,cam,pen,mask,life){
  const s=i%2?1:-1,z=1.35+(i>>1)*.84+.53*rand(i*19);
  const side=Math.abs(i%8===1?1.18:1.76+1.42*rand(i+67));
  const x=roadX(z)+s*side;
  if(z<cam.z-.32||z>cam.z+18)return;
  const birth=step(t,204.36+Math.min(i,16)*.24,207.20+Math.min(i,16)*.27);
  const breathe=.25*Math.sin(t*.75+z*.8)+.052*m.mid;
  const H=(1.87+2.81*rand(i+74))*birth, root=roadY(z);
  const lean=(rand(i+59)-.50)*1.24;
  const r=.052+rand(i+8)*.076;
  const trunk=(u,d=0)=>[x+lean*u*u+r*d*(1-u*.86)+breathe*u*u*u,
    root+H*u,z+Math.sin(u*2.56)*lean*.32];
  const depth=1/(1+Math.max(0,z-cam.z-1.6)*.241);
  const w=life*birth*(.43+.43*rand(i*5))*depth;
  const shadow=seq(16,u=>trunk(u,-1.23)).concat(seq(16,u=>trunk(1-u,1.23))).map(cam.P);
  if(shadow.every(Boolean))mask(shadow,w*.81);
  for(let j=0;j<3;j++)worldPen(seq(16,u=>trunk(u,(j-1)*1.23)),cam.P,pen,w*(j===0?1.19:j===1?.24:.67));
  for(let j=0;j<5;j++){
    const b=[x+(j-2)*r*3,root-.014,z+.20*(j-2)];
    worldPen(bez(trunk(.10+(j%3)*.016),trunk(.032,j*.52),[x+s*.08,root+.016,z+.13],b,9),
      cam.P,pen,w*.76);
  }
  const swell=step(t,209.06,221.38)+.27*step(t,233.78,242.68);
  for(let j=0;j<6;j++){
    const u=.30+j*.112, R=(.55+rand(j*7+i)*.96)*(1-u*.64)*(.40+.77*swell);
    for(const p of [-1,1]){
      const ss=p*Math.cos(j*2.37+i*.59), ds=p*Math.sin(j*2.37+i*.59)*.72;
      const A=trunk(u), Z=[A[0]+ss*R,A[1]+.28*R,A[2]+ds*R];
      const b=bez(A,[A[0]+ss*R*.46,A[1]-.17*R,A[2]+ds*.31*R],
        [Z[0]-ss*.20*R,Z[1]-.29*R,Z[2]-ds*.15*R],Z,8);
      worldPen(b,cam.P,pen,w*(.39+.34*rand(j+i)));
      for(let d=0;d<3;d++){
        const Q=b[3+d], G=d/4;
        const L=(.32+.25*rand(i*14+j+d))*R*(1-G*.40);
        worldPen(bez(Q,[Q[0]+ss*L*.35,Q[1]+L*.2,Q[2]+L*ds],
          [Q[0]+ss*L*.61,Q[1]+L*.31,Q[2]+L*.94*ds],[Q[0]+ss*L,Q[1]+L*.65,Q[2]+L*ds*.82],5),
          cam.P,pen,w*(.28+.32*(1-G)));
      }
    }
  }
}
const DEPART=[233.78,234.34,235.36,236.34,237.12,237.88,238.64,239.40,240.56,241.30,242.12,243.26,244.02,245.54,
  246.66,247.80,248.48,249.24,250.02,251.16,252.32,253.02,254.22,255.38,257.30,259.18];
const ZERO={kick:0};
function walkersWorld(t,j){
  const cam=gardenCam(t,ZERO), shift=step(t,233.22,235.36), p=step(t,238.60,247.80);
  const z=cam.z+2.32+.41*j+.50*shift+.14*Math.sin(t*.51+j);
  const x=roadX(z)-.62*shift+(j===0?0:(j%2?1:-1)*(.36+.24*p))+j*.052;
  return {x,z};
}
function walkMarks(m,cam,pen,life){
  const t=m.t;
  for(let j=0;j<3;j++)for(let i=0;i<DEPART.length;i++){
    const cue=DEPART[i]+j*.68;
    if(t<cue||cue<233.78+j*1.9)continue;
    const g=walkersWorld(cue,j);
    if(g.z<cam.z+.25)continue;
    const s=i%2?-1:1,x=g.x+s*.142,y=roadY(g.z)+.020;
    const pulse=.98*hits(t,[cue],.27), v=life*(.60+1.13*pulse), toe=.16-j*.022;
    for(let k=0;k<8;k++){
      const d=k/7, r=.033+.038*Math.sin(d*Math.PI);
      const z=g.z+toe*(2*d-.87);
      const X=x+s*.038*d;
      worldPen([[X-r,y,z-.012],[X-r*.18,y+.005,z+.004],[X+r,y,z+.016]],cam.P,pen,v*(j===0?1:.59));
    }
  }
}
function footprints(m,cam,pen,life){
  const t=m.t;
  for(let i=0;i<26;i++){
    const s=i%2?1:-1;
    const Z=2.3+.50*i, x=roadX(Z)+s*.122+rand(i*73)*.055;
    const awake=209.06+.31*i;
    const stamp=step(t,awake,awake+.26);
    if(stamp<.002||Z<cam.z+.17)continue;
    const y=roadY(Z)+.013;
    for(let k=0;k<8;k++){
      const v=k/7, d=.031+.045*Math.sin(v*Math.PI)+.011*rand(i+k);
      const h=Z+(v-.41)*.30, E=x+s*.025*v;
      worldPen([[E-d,y,h-.018],[E,y+.001,h+.005],[E+d,y+.008,h+.017]],
        cam.P,pen,life*stamp*(.67+.55*hits(t,[awake],.26)));
    }
  }
  walkMarks(m,cam,pen,life);
}

function forestReturn(m,pen,mask,hero){
  const t=m.t;
  const life=step(t,200.0,208.96);
  if(life<.001)return;
  const cam=gardenCam(t,m), open=step(t,238.60,251.16), end=step(t,276.20,287.62);
  for(let j=6;j>=0;j--){
    for(const s of [-1,1]){
      const w=j/6;
      const line=seq(64,u=>{
        const Z=cam.z+.24+17*u;
        const bend=roadX(Z)+s*(.65+w*1.7+.044*Math.sin(u*17+j)+w*.03*Math.sin(u*113+j*17));
        return [bend,roadY(Z)-w*.025,Z];
      });
      worldPen(line,cam.P,pen,life*(.29+.4*(1-w)+.24*m.mid*j/10)*(1-end*.72));
    }
  }
  footprints(m,cam,pen,life*(1-end*.19));
  const vignette=step(t,220.78,226.18), dust=1-step(t,284.76,289.16);
  for(let i=49;i>=0;i--){
    gardenTree(i,t,m,cam,pen,mask,life*(1-end*.99)*(1-open*.38*rand(i+13)));
  }
  for(let i=0;i<25;i++){
    const Z=cam.z+.29+fract(rand(i+99)-cam.z*.35)*6.8;
    const s=i%2?1:-1,x=roadX(Z)+s*(.90+.88*rand(i+62)),y=roadY(Z);
    if(i%3===0)fern([x,y,Z],s,.14+.37*rand(i+30),cam.P,pen,life*dust*(1-end)*(.41+.44*rand(i)));
  }
  // The lens passes through the drifting spores, not a screen-space overlay.
  for(let i=0;i<76;i++){
    const a=rand(i*73+37)*T,d=rand(i+41),z=.22+fract(d-.067*t)*10;
    const x=roadX(cam.z+z)+Math.cos(a+t*.055)*(1.36+rand(i)*2.12);
    const y=.18+rand(i+5)*3.1+.19*Math.sin(t*.46+a);
    const root=cam.P([x,y,cam.z+z]);
    if(!root)continue;
    const f=z/(.5+z), l=.0045+.012*(1-f);
    pen([root,[root[0]+l*Math.cos(a),root[1]-l*1.45]],life*dust*(.25+.41*d+.25*m.hat)*(1-end*.65));
  }
  const moving=window(t,214.02,218.02,225.18,230.70);
  if(moving>0){
    hero(m,pen,mask,{x:.50-.032*Math.sin(t*.59),y:.70+.11*vignette,
      k:.25+.18*vignette,yaw:3.05+.28*Math.sin(t*.5),reach:.11*vignette,
      gait:1-.73*vignette,light:moving*.94,face:0});
  }
  const arrival=step(t,230.70,233.20), hold=1-step(t,254.80,259.18);
  for(let j=2;j>=0;j--){
    const join=j===0?arrival:step(t,234.34+j*.92,236.26+j*1.25);
    if(join*hold<.004)continue;
    const W=walkersWorld(t,j), foot=cam.P([W.x,roadY(W.z),W.z]);
    if(!foot)continue;
    const k=(.89-j*.041)/(W.z-cam.z+.80), p=(j===0?step(t,232.9,235.36):.92);
    const a=step(t,232.91,234.08), b=1-step(t,235.36,241.30);
    hero(m,pen,mask,{x:foot[0],y:foot[1]-.40*k,k,yaw:3.10-(j===0?a*b*.81:.17*j),
      roll:.062*p*Math.sin(t*7.12+j*2.3),gait:p*(j===0?.79:.56+.19*j),
      offset:j*2.41,trace:j===0?1:0,light:join*hold*(1-.12*j),face:0});
  }
  const dawn=step(t,251.16,260.28), dawnOut=step(t,268.20,278.36);
  if(dawn>0){
    const r=.039+.166*step(t,254.22,269.8), cx=.5-.031*Math.sin(t*.22),cy=.30+.046*dawnOut;
    for(let j=0;j<15;j++){
      const R=r*(.60+.026*j), k=.008+.006*rand(j+6);
      pen(seq(55,u=>{
        const A=T*u+.56*t+j*.16;
        return [cx+R*Math.cos(A)+k*Math.cos(A*7),cy+1.27*R*Math.sin(A)+k*Math.sin(A*5)];
      }),dawn*(1-dawnOut)*(.24+.54*rand(j+2))*(.84+.23*m.mid));
    }
  }
  finalSeed(m,pen,mask);
}

function finalSeed(m,pen,mask){
  const t=m.t, arrive=step(t,270.80,280.96);
  if(arrive<.002)return;
  const hold=window(t,280.90,282.68,284.70,286.38);
  const germ=step(t,284.44,287.62), close=step(t,286.93,289.16);
  const encroach=step(t,277.42,282.68);
  const x=.5+.023*(1-arrive), y=mix(.312,.574,arrive), R=mix(.032,.137,arrive);
  const conf=1-close;
  // The cut-corner relay descends into a close view of the last footprint.
  // Its reverse face contains the credits before the shell becomes a seed.
  const markY=.72, foot=[
    [.006,-.144],[.062,-.129],[.098,-.055],[.077,.018],[.042,.039],
    [.041,.085],[-.016,.134],[-.065,.124],[-.081,.051],[-.055,.009],
    [-.083,-.036],[-.078,-.097],[.006,-.144],
  ].map(([a,b])=>[x+a*(.52+.48*arrive),markY+b*arrive]);
  mask(foot,encroach*.88);
  pen(foot,encroach*conf*1.23);
  for(let i=0;i<10;i++){
    const q=i/10, u=.027+.04*Math.sin(q*Math.PI), Y=markY+.207*(q-.52);
    pen([[x-u,Y],[x-u*.38,Y-.009],[x+u,Y+.011]],encroach*conf*(i%3===0?.92:.48));
  }
  const twist=step(t,278.36,282.68)*2.12;
  const P=(u,v,z)=>look([u,v,z],twist*(1-encroach),.32*(1-hold),1+.49*hold,x,y-.08*hold);
  const chip=window(t,270.80,275.46,284.44,286.94)*(1-.69*germ);
  for(let i=3;i>=0;i--){
    const D=badge.map(([u,v])=>P(u*R,v*R*.72,i*.018));
    if(i===0)mask(D,chip*.98);
    pen(D,chip*(i===0?1.48:.55));
  }
  const C=window(t,281.75,282.76,284.86,285.70);
  if(C>0){
    // Grounded plane, not a superimposed lower third.
    const flat=step(t,280.85,282.68);
    const outline=[[-.242,-.087],[.197,-.087],[.242,-.052],[.242,.077],[-.197,.077],[-.242,.038],[-.242,-.087]];
    const corners=[[-R,0],[0,-R*.72],[R*.72,-R*.22],[R,0],[0,R*.72],[-R*.76,.033],[-R,0]];
    const S=outline.map((p,j)=>line(corners[j],p,flat));
    const slab=S.map(([u,v])=>P(u,v,0));
    mask(slab,C*.98);pen(slab,C*.92);
    pen(S.map(([u,v])=>P(u,v,.018)),C*.43);
    engrave('MADE WITH',pen,P,{y:-.068,advance:.024,height:.017,opacity:C*.76,depth:.010});
    engrave('OPENAI DOTS',pen,P,{y:-.042,advance:.034,height:.038,opacity:C,depth:.016});
    engrave('SUNO',pen,P,{y:.021,advance:.053,height:.039,opacity:C,depth:.016});
  }
  if(germ>0){
    const sproutX=x+.003, sproutY=markY-.078;
    const skin=seedContour(sproutX,sproutY,.052,0);
    mask(skin,germ*conf*.85);pen(skin,germ*conf*1.48);
    pen(seedContour(sproutX+.005,sproutY+.002,.043,0),germ*conf*.73);
    const A=[sproutX,sproutY+.020], D=[sproutX+.036,sproutY-.229*germ];
    const curve=bez(A,[sproutX+.039,sproutY-.039],[sproutX-.026,sproutY-.177*germ],D,36);
    pen(curve,germ*conf*1.68);
    for(let i=0;i<3;i++){
      const u=i/3,p=curve[15+i*7],s=i%2?1:-1,ll=(.067+.02*u)*germ;
      pen(bez(p,[p[0]+s*ll*.23,p[1]-.090*germ],[p[0]+s*ll*.58,p[1]-.074*germ],[p[0]+s*ll,p[1]-.017])
        .concat(bez([p[0]+s*ll,p[1]-.017],[p[0]+s*ll*.81,p[1]+.001],[p[0]+s*ll*.40,p[1]+.011],p,13)),
        germ*conf*(1.03-.10*i));
    }
  }
}

export function paintFinale(m,pen,mask,hero,relay){
  const t=m.t;
  if(t<138.30)relayArchive(m,pen,mask,hero,relay);
  if(t>=135.30&&t<175.02)bladeStage(m,pen,mask,hero);
  if(t>=170.80&&t<200.21)flockWings(m,pen,mask);
  if(t>=194.90&&t<222.12)mountain(m,pen,mask);
  if(t>=200.00){
    const fade=1-step(t,286.38,289.16);
    forestReturn(m,(p,w)=>pen(p,w*fade),(p,w)=>mask(p,w*fade),hero);
  }
}
