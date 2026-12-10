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
  const fly=step(t,86.20,89.94), turn=step(t,88.82,92.34), stack=step(t,95.82,99.54);
  const exit=step(t,106.98,112.0);
  const y=.5-.034*(1-fly)-.02*turn;
  const zoom=mix(1,1.59,fly)-.42*stack+.35*exit;
  const yaw=.32*Math.sin((t-89)*.48)*turn*(1-stack)-.62*stack*exit;
  const pitch=.87*turn*(1-stack)-.16*stack;
  const Proj=p=>look(p,yaw,pitch,zoom,.5,y);
  const pull=step(t,86.20,89.70);
  if(pull<1){
    const R=relay();
    const transform=p=>p.map(([x,y0])=>[.5+(x-.5)*(1+3.6*fly),.5+(y0-.5)*(1+3.6*fly)]);
    R.draw((p,w)=>pen(transform(p),w*(1-pull)),(p,w)=>mask(transform(p),w*(1-pull)));
    for(let i=0;i<9;i++){
      const target=poly(4,mix(.077,.24,i/8),Math.PI*.25).map(([x,y])=>Proj([x,y,.013*i]));
      const init=transform(R.face(i));
      pen(target.map((p,j)=>line(init[j],p,pull)),.72*pull+hits(t,[86.32,87.10],.4)*.5);
    }
  }
  const life=step(t,87.7,91.54), beat=.48+.53*m.kick+.44*m.snap;
  for(let i=0;i<32&&life>0;i++){
    const path=trace(i,t).map((p,j)=>line(p,archiveRail(i,t)[j],stack));
    const a=fract((t-89)*(.37+.14*rand(i))+rand(i+20))*5, z=Math.floor(a);
    const q=line(path[z],path[z+1],a-z);
    pen(path.map(Proj),life*(1-exit)*(.42+.40*rand(i+57)));
    pen([line(path[z],q,.75),q].map(Proj),life*(1-exit)*beat*1.45);
    if(i%3===0)pen(poly(4,.011).map(([x,y])=>Proj([q[0]+x,q[1]+y,q[2]])),life*beat*(1-exit));
  }
  const centre=window(t,88.78,90.88,96.24,99.54);
  for(let i=0;i<8;i++){
    const w=.083-i*.007,z=i*.023, a=.018*Math.sin(t*1.58+i*.2)+.34*(1-turn);
    pen(poly(4,w*Math.SQRT2,a+Math.PI*.25).map(([x,y])=>Proj([x,y,z])),
      centre*(.5+.8*beat*(1-i/9)));
    for(const s of [-1,1]){
      const d=(i-3.5)*.017;
      pen([[d,.084*s,z],[d,.11*s,z],[d+.006,.12*s,z]].map(Proj),centre*.7);
    }
  }
  if(stack<=0)return;
  // Cabinets are black at the faces. The silhouettes are people, not icons.
  const pan=.13*Math.sin((t-99)*.36)*stack;
  const hall=step(t,99.54,104.64);
  for(let j=7;j>=0;j--){
    for(const s of [-1,1]){
      const d=.18+j*.245-.98*hall, f=.40/(Math.max(.26,.64+d)), w=.19*f;
      const x=.5+s*.46*f-pan*(1-exit), y=.48-.025*f;
      const visible=stack*(1-exit)*(1-step(f,1.11,1.52))*step(t,96.98+j*.20,98.06+j*.24);
      if(visible<.005)continue;
      capsule(m,pen,mask,hero,x,y,w,.32*f,s*.23,visible, j===4&&s===1);
    }
  }
  const dock=step(t,104.64,110.8);
  if(dock>0){
    const enter=stack*dock, w=mix(.055,.242,dock), rise=step(t,109.65,112.64);
    capsule(m,pen,mask,hero,.5,.49,w,.37*dock+.08,-.24+.48*dock,enter*(1-rise),true);
  }
  if(exit>0)hoodMemory(m,pen,mask,hero,exit);
}

function capsule(m,pen,mask,hero,x,y,w,h,yaw,opacity,alive){
  if(opacity<.003)return;
  const f=([a,b])=>[x+a*w,y+b*h];
  const shell=[[-.59,-1], [.62,-1],[1,-.69],[1,.72],[.58,1],[-.61,1],[-1,.70],[-1,-.69],[-.59,-1]];
  mask(shell.map(f),opacity*.97);pen(shell.map(f),opacity*1.17);
  for(let j=0;j<3;j++){
    const d=.76+j*.058;pen(shell.map(([a,b])=>f([a*d,b-dot(a,b)*j*.019])),opacity*(.33+j*.14));
  }
  hero(m,pen,mask,{x,y:y+h*.68,k:h*.73,yaw,roll:.021*Math.sin(m.t*2+y*12),light:opacity*(alive?.94:.60)});
  for(const s of [-1,1]){
    const V=bez(f([s*.72,-.99]),f([s*.65,-1.23]),f([s*1.37,-1.04]),f([s*1.46,-1.29]),14);
    pen(V,opacity*.69);
    for(let i=0;i<5;i++){
      const H=-.61+i*.25;
      pen([f([s*.72,H]),f([s*.91,H])],opacity*(.43+.4*m.hat));
    }
  }
  if(alive){
    const A=fract(m.t*.46)*2-1;
    pen([f([-.89,A]),f([-.62,A-.022]),f([.62,A-.022]),f([.89,A])],opacity*.48);
  }
}
function dot(a,b){return Math.sin(a*Math.PI)*b;}

function hoodMemory(m,pen,mask,hero,v){
  const t=m.t, B=FINALE_CUES;
  if(v<.002)return;
  const palm=step(t,114.08,120.14), close=step(t,120.14,125.42);
  const release=step(t,134.84,138.28);
  const forward=step(t,110.8,116.64), bend=step(t,121.62,128.68);
  const x=mix(.50,.325,palm*(1-release)), scale=mix(.32,.68,forward)*mix(1,.79,palm);
  const aura=step(t,111.04,116.12)*(1-release);
  const hood=hero(m,pen,mask,{x,y:.85+.23*forward+.18*release,k:scale,
    yaw:.17+palm*.81-bend*.42,roll:-.08*palm,reach:.24*palm,light:v*(1-release)});
  const z=.5+.13*palm;
  const y=.585-.12*close;
  const seed=.033+close*.089+release*.066;
  const plant=step(t,118.88,125.42);
  if(palm>0){
    const a=bez([.395,.96],[.60,.92],[.45,.78],[z-.046,y+.15]);
    const b=bez([z-.046,y+.15],[z-.032,y+.124],[z-.009,y+.13],[z+.082,y+.142]);
    const c=bez([z+.082,y+.142],[z+.25,y+.24],[.76,.94],[.62,1.1]);
    const hand=p=>line([.44,.95],p,palm);
    const outline=[...a,...b.slice(1),...c.slice(1)];
    pen(outline.map(hand),v*palm*1.32*(1-release));
    for(let j=0;j<9;j++){
      const d=j/9;
      pen(bez([.43+d*.17,1.04],[.58+d*.08,.90],[z-.08+d*.20,y+.18],
        [z-.041+d*.13,y+.149],16).map(hand),v*palm*(.42+.4*d)*(1-release));
    }
  }
  if(palm>0){
    const show=v*palm*(1-release)*(1-close*.20);
    const fold=step(t,118.88,123.02)-step(t,129.90,133.72)*.66;
    for(let i=0;i<4;i++){
      const n=i/3,tuck=.053*fold*(1-n*.60);
      const A=[z+.076-n*.027,y+.159+n*.010];
      const C=[z+.109-n*.033-tuck,y+.105-n*.012-.015*Math.sin(t*.51+i)];
      const D=[C[0]-.028+.004*n,C[1]-.016];
      pen(bez(A,[A[0]+.018,A[1]-.018],[C[0]+.027,C[1]+.017],D,16),show*(.72-.11*n));
      pen(bez(D,[C[0]-.011,C[1]-.003],[A[0]+.003,A[1]-.031],[A[0]-.008,A[1]-.006],13),show*.42);
    }
  }
  for(let j=0;j<11&&plant>0;j++){
    const d=(j-5)/10, a=t*.22+d*.6;
    const P=([x0,y0])=>[z+x0,y+y0];
    const pod=bez([0,seed*.79],[seed*(.42+d*.43),seed*.30],[seed*(.48+d*.65),-seed*.18],[0,-seed*.81],25);
    const other=pod.map(([x,y])=>[x*(j%2?-1:1)+.004*Math.sin(y*19+a),y]).map(P);
    const stem=bez(other[0],[z+seed*d*.5,y+seed],[z+seed*d*.68,y+seed*1.21],[z+seed*d,y+seed*1.43],9);
    pen(other,v*plant*(.68+.46*Math.cos(j*.8))*(1-release*.49));
    pen(stem,v*plant*.39*(1-release));
  }
  const rooting=step(t,124.0,133.72);
  for(let j=0;j<47&&rooting>0;j++){
    const k=rand(j+76), a=rand(j+31)*T+t*(.04+rand(j+15)*.065);
    const r=seed*(.26+1.53*k)*(1+.83*release), A=[z+r*Math.cos(a),y+r*Math.sin(a)*.81];
    pen([A,[A[0]+.014*Math.cos(a),A[1]+.017*Math.sin(a)]],v*rooting*(.17+.59*k)*(1-release*.35));
  }
  if(hood?.pupils?.length&&aura>0)for(const p of hood.pupils)
    pen([[p[0]-.009,p[1]],[p[0]+.009,p[1]-.001]],v*aura*(.48+.34*m.mid));
}

const CUT_HITS=[159.06,159.44,160.02,161.18,163.10,164.64,164.82,165.02,166.56,168.10,171.18,172.72];
const slash=([x,y])=>y-.48+.36*(x-.5);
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
  const rip=step(t,159.06,171.18), shards=step(t,170.80,175.02);
  const impact=hits(t,CUT_HITS,.16), L=step(t,159.06,165.02);
  const edge=x=>step(L,clamp((.88-x)/.77),clamp((.88-x)/.77)+.12);
  const tear=(p,s)=>{
    const u=edge(p[0])*rip;
    return [p[0]+u*s*.054,p[1]+u*s*(.109+.033*Math.sin(p[0]*12+t*1.7))];
  };
  const filament=(a,b,w)=>{
    if(rip<=0){pen([a,b],w);return;}
    const A=slash(a),B=slash(b),x=(a[0]+b[0])/2;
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
      const weight=(.13+.34*rand(i+j*19)+.13*m.mid)*opening*(1-shards);
      filament(a,b,v*weight*(i%4===0?1.8:1));
      if(i<22&&(j%3===0||rip>0))
        filament(a,line(shell,latticePoint(i+1,j,t),unfold),v*weight*(j%6===0?1.55:.85));
    }
  }
  if(rip>0){
    for(let s of [-1,1])for(let i=0;i<5;i++){
      const e=.021+rip*.037+.014*i, tip=mix(.88,.09,L);
      const p=seq(35,u=>{
        const x=mix(.89,tip,u);
        return tear([x,.48-.36*(x-.5)+s*e+.012*Math.sin(u*29+i+t*4)*(1+.7*impact)],s);
      });
      pen(p,v*(.32+.69*impact)*(1-i/7)*(1-shards));
    }
  }
}
function bladeStage(m,pen,mask,hero){
  const t=m.t, entrance=step(t,135.30,140.20);
  const cage=step(t,136.72,141.2), unfold=step(t,143.84,149.24);
  const rip=step(t,159.06,171.18), leave=step(t,170.80,174.82);
  mesh(m,pen,entrance);
  // A quiet image of the captive. As the grid straightens, the arm is
  // revealed to be on the other side of the glass.
  const alive=cage*(1-step(t,148.20,154.84)), reach=step(t,141.74,146.40);
  if(alive>0)hero(m,pen,mask,{x:mix(.51,.29,unfold),y:.88+.04*reach,
    k:mix(.53,.43,unfold),yaw:.49-Math.sin(t*.38)*.17,reach:.24*reach,light:alive*.87});
  if(unfold<=0)return;
  const tilt=step(t,150.78,158.86), beat=hits(t,CUT_HITS,.20);
  const yaw=mix(-.51,.21,tilt)+.045*Math.sin(t*2)*(1-tilt)+beat*.025;
  const turn=-.23-tilt*.36;
  const alpha=unfold*(1-leave), off=(1-unfold)*.24;
  const P=([x,y,z=0])=>{
    const a=turn; return look([x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z],yaw,.32-.21*tilt,
      .95+tilt*.14,.55+off,.46-.04*tilt);
  };
  const emit=(p,w)=>pen(p.map(P),w*alpha);
  const black=(p,w)=>mask(p.map(P),w*alpha);
  const hull=[[-.083,-.094], [.105,-.095], [.149,-.038],[.151,.064],[.107,.11],[-.073,.107],[-.134,.064],[-.138,-.036],[-.083,-.094]];
  const blade=[[-.049,-.041],[-.345,-.042],[-.383,-.035],[-.409,-.012],[-.415,.013],[-.408,.036],[-.386,.055],[-.353,.062],[-.048,.058],[-.049,-.041]];
  const atDepth=(p,z)=>p.map(([x,y])=>[x,y,z]);
  const armLift=step(t,147.44,155.30);
  for(let i=0;i<14;i++){
    const q=(i-6.5)*.011;
    emit(bez([.60+q,.20,-.041],[.346+q,.16,-.024],[.27+q,-.03,.024],
      [.123, q+.025,.045],19),(.5+.32*rand(i))*armLift);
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
  for(let i=0;i<10;i++){
    const yt=-.064+i*.016;
    emit([[-.024,yt,-.084],[.101,yt,-.084],[.124,yt+.01,-.060]],.63);
  }
  for(let i=0;i<4;i++){
    const rad=.012+i*.005;
    emit(ring(rad,.85,28).map(([x,y])=>[x+.042,y+.017,-.09]),.53+.15*i);
  }
  // The lens stays locked to the housing. The mesh peels behind the blade.
  for(let j=0;j<154&&rip>0;j++){
    const idx=j%CUT_HITS.length, age=t-CUT_HITS[idx]-(j%11)*.014;
    if(age<0||age>2.9)continue;
    const c=rand(j+87), b=rand(j*3), s=j%2?1:-1;
    const x0=mix(.78,.15,step(CUT_HITS[idx],159.06,168.10)), y0=.48-.36*(x0-.5);
    const x=x0+(b-.46)*age*(.13+c*.54), y=y0+s*age*(.038+b*.17)+age*age*.026;
    const w=(1-age/2.9)**1.85*(.44+c*.84);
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
    const seed=[.90-.81*r,.48-.36*(.4-.81*r)+.033*s];
    const swirl=[.50+(.18+.41*r)*Math.cos(a),.51+(.12+.23*r)*Math.sin(a)+.045*Math.sin(i+t*.53)];
    const P=line(seed,swirl,take);
    const A=line(P,wingPoint(m,s,u,v),gather);
    const B=line([P[0]+.021*Math.cos(a+.62),P[1]+.025*Math.sin(a+.62)],wingPoint(m,s,Math.min(1,u+.075),v+.03),gather);
    const ground=p=>[mix(p[0],.5+(p[0]-.49)*1.53,shore),mix(p[1],.53+(p[1]-.5)*.62,shore)];
    const qt=.31+.76*rand(i+20)+m.hat*.18;
    pen([A,B].map(ground),take*qt*(1-shore*.90));
    if(i%4===0){
      const C=line([P[0]+.032*Math.cos(a+1.35),P[1]+.021*Math.sin(a+1.35)],wingPoint(m,s,Math.min(1,u+.045),v+.11),gather);
      pen([A,C,B].map(ground),take*qt*.52*(1-shore));
    }
  }
  const life=step(t,182.32,185.02);
  if(life<.001)return;
  for(const s of [-1,1]){
    const perspective=(u,v)=>{
      const p=wingPoint(m,s,u,v);
      const H=terrainLine(2+s,u*.5+(s===1?.5:0),t);
      return line(p,[H[0],H[1]+.011*v],shore);
    };
    const contour=seq(40,u=>perspective(u,0)).concat(seq(38,u=>perspective(1-u,1)));
    mask(contour,life*.81*(1-shore));
    pen(contour,life*(1.60-.85*shore));
    for(let i=0;i<15;i++){
      const v=i/15;
      const pts=seq(35,u=>perspective(u,v+.022*Math.sin(u*19+i)));
      pen(pts,life*(.38+.48*rand(i*19+s))*(1-.77*shore));
      if(i%3===0)pen(seq(21,u=>perspective(.21+u*.46,v+u*.17)),life*.58*(1-shore));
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
  const t=m.t,V=window(t,194.90,199.40,213.20,222.12);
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
  const moon=window(t,196.94,202.44,210.40,220.66);
  for(let j=0;j<13;j++){
    const rr=.071+j*.0092,a=t*.006+j*.12;
    pen(seq(54,u=>{
      const A=T*u+a;
      return [.72+Math.cos(A)*rr,.260+Math.sin(A)*rr*1.333+.009*Math.sin(A*11+j)];
    }),moon*V*(j%4===0?.88:.26+.22*rand(j+50)));
  }
}

const roadX=z=>.38*Math.sin(z*.81)-.12*Math.sin(z*1.77);
const roadY=z=>.033*Math.sin(z*2.7)-.096*Math.sin(z*.66);
function gardenCam(t,m){
  const down=step(t,200.21,210.40), skim=step(t,208.96,218.10);
  const hush=step(t,220.78,229.74), jump=step(t,233.78,245.54);
  const travel=step(t,246.26,257.24);
  const retreat=step(t,260.62,275.64), land=step(t,275.42,284.70);
  const z=-2.3+2.10*down+5.25*skim+1.01*hush+3.46*jump+3.13*travel+1.8*retreat+.65*land;
  const h=mix(2.42,1.18,down)+.35*hush+.70*jump-.81*retreat-.44*land;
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
function gardenTree(i,t,m,cam,pen,life){
  const s=i%2?1:-1,z=1.35+(i>>1)*.84+.53*rand(i*19);
  const side=Math.abs(i%8===1?.96:1.55+1.24*rand(i+67));
  const x=roadX(z)+s*side;
  if(z<cam.z-.32||z>cam.z+18)return;
  const birth=step(t,204.36+Math.min(i,16)*.24,207.20+Math.min(i,16)*.27);
  const breathe=.25*Math.sin(t*.75+z*.8)+.052*m.mid;
  const H=(1.87+2.81*rand(i+74))*birth, root=roadY(z);
  const lean=(rand(i+59)-.50)*1.24;
  const r=.052+rand(i+8)*.076;
  const trunk=(u,d=0)=>[x+lean*u*u+r*d*(1-u*.86)+breathe*u*u*u,
    root+H*u,z+Math.sin(u*2.56)*lean*.32];
  const depth=1/(1+Math.max(0,z-cam.z-1.6)*.134);
  const w=life*birth*(.48+.45*rand(i*5))*depth;
  for(let j=0;j<5;j++)worldPen(seq(16,u=>trunk(u,(j-2)*.49)),cam.P,pen,w*(j%4===0?1.06:.34+.11*j));
  for(let j=0;j<5;j++){
    const b=[x+(j-2)*r*3,root-.014,z+.20*(j-2)];
    worldPen(bez(trunk(.10+(j%3)*.016),trunk(.032,j*.52),[x+s*.08,root+.016,z+.13],b,9),
      cam.P,pen,w*.76);
  }
  const swell=step(t,209.06,221.38)+.27*step(t,233.78,242.68);
  for(let j=0;j<8;j++){
    const u=.29+j*.082, R=(.52+rand(j*7+i)*.89)*(1-u*.64)*(.40+.77*swell);
    for(const p of [-1,1]){
      const ss=p*Math.cos(j*2.37+i*.59), ds=p*Math.sin(j*2.37+i*.59)*.72;
      const A=trunk(u), Z=[A[0]+ss*R,A[1]+.28*R,A[2]+ds*R];
      const b=bez(A,[A[0]+ss*R*.46,A[1]-.17*R,A[2]+ds*.31*R],
        [Z[0]-ss*.20*R,Z[1]-.29*R,Z[2]-ds*.15*R],Z,8);
      worldPen(b,cam.P,pen,w*(.48+.38*rand(j+i)));
      for(let d=0;d<4;d++){
        const Q=b[3+d], G=d/4;
        const L=(.32+.25*rand(i*14+j+d))*R*(1-G*.40);
        worldPen(bez(Q,[Q[0]+ss*L*.35,Q[1]+L*.2,Q[2]+L*ds],
          [Q[0]+ss*L*.61,Q[1]+L*.31,Q[2]+L*.94*ds],[Q[0]+ss*L,Q[1]+L*.65,Q[2]+L*ds*.82],5),
          cam.P,pen,w*(.42+.37*(1-G)));
      }
    }
  }
}
const WALK_HITS=[247.80,248.10,248.48,249.24,250.02,250.40,251.16,252.32,253.02,254.22,255.38,257.30,259.18];
function footprints(m,cam,pen,life){
  const t=m.t;
  for(let i=0;i<76;i++){
    const j=i%26, which=i%2, take=Math.floor(i/26), s=which?1:-1;
    const Z=2.3+.50*j+.20*take, x=roadX(Z)+s*.147+(take-1)*.42+rand(i*73)*.055;
    const end=step(t,233.78,248.10);
    const awake=245.54+.34*j+take*.51;
    const stamp=take===1?step(t,209.06+.31*j,209.46+.33*j):step(t,awake,awake+.26);
    if(stamp<.002||Z<cam.z+.17)continue;
    const y=roadY(Z)+.013;
    for(let k=0;k<8;k++){
      const v=k/7, d=.031+.045*Math.sin(v*Math.PI)+.011*rand(i+k);
      const h=Z+(v-.41)*.30, E=x+s*.025*v;
      worldPen([[E-d,y,h-.018],[E,y+.001,h+.005],[E+d,y+.008,h+.017]],
        cam.P,pen,life*stamp*(.51+.65*end)*(1+.61*hits(t,[take===1?awake:WALK_HITS[j%WALK_HITS.length]],.25)));
    }
  }
}
function forestReturn(m,pen,mask,hero){
  const t=m.t;
  const life=step(t,200.0,208.96);
  if(life<.001)return;
  const cam=gardenCam(t,m), open=step(t,238.60,251.16), end=step(t,276.20,287.62);
  for(let j=9;j>=0;j--){
    for(const s of [-1,1]){
      const w=j/9;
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
  for(let i=53;i>=0;i--){
    gardenTree(i,t,m,cam,pen,life*(1-end*.99)*(1-open*.38*rand(i+13)));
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
  const souls=window(t,232.10,238.60,252.34,258.84);
  for(let j=3;j>=0;j--){
    const b=step(t,233.78+j*.80,239.18+j*.62);
    if(souls*b<.005)continue;
    const X=.49+(j-1.6)*(.11+.03*Math.sin(t*.22)),y=.76-.038*j+.019*b;
    hero(m,pen,mask,{x:X,y,k:.27-j*.026,yaw:3.02-.14*j,gait:.60,
      light:souls*b*(1-.12*j),face:0});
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
  finalSeed(m,pen);
}

function finalSeed(m,pen){
  const t=m.t, arrive=step(t,270.80,279.64);
  if(arrive<.002)return;
  const germ=step(t,278.30,283.86), close=step(t,285.03,289.16);
  const x=.5+.035*(1-arrive), y=.713-.18*arrive;
  const a=.12*arrive, R=.030+.028*arrive;
  const conf=1-close;
  // The last glint is the same diamond, now trapped in a seed coat.
  const sprout=([X,Y])=>[x+X,y+Y];
  for(let j=0;j<10;j++){
    const u=j/9;
    const D=poly(4,R*(.37+u*.57),a+.15*u).map(([X,Y])=>[X,Y*1.39]);
    const F=smoothPoly(D,30), G=seq(30,s=>{
      const A=s*T+a+.15*u;
      return [R*(.55+u*.33)*Math.cos(A),R*1.42*Math.sin(A)];
    });
    pen(F.map((p,i)=>sprout(line(p,G[i],germ))),arrive*conf*(.29+u*.93));
  }
  const stem=step(t,279.40,283.08);
  const A=[x,y+.067], D=[x+.051,y-.25*stem];
  const curve=bez(A,[x+.044,y-.012],[x-.006,y-.19*stem],D,36);
  pen(curve,stem*arrive*conf*1.68);
  for(let i=0;i<4;i++){
    const u=i/4,p=curve[16+i*4], s=i%2?1:-1,ll=(.040+.02*u)*stem;
    pen(bez(p,[p[0]+s*ll*.23,p[1]-.068],[p[0]+s*ll*.58,p[1]-.055],[p[0]+s*ll,p[1]-.023])
      .concat(bez([p[0]+s*ll,p[1]-.023],[p[0]+s*ll*.81,p[1]+.001],[p[0]+s*ll*.40,p[1]+.011],p,13)),
      stem*arrive*conf*(1.12-.10*i));
  }
  const title=window(t,281.48,283.18,285.26,289.12);
  if(title>0)etchTitle(pen,title, y+.227, .0011*m.mid);
}
const LETTERS={
  A:[[0,1,.5,0,1,1],[.24,.57,.76,.57]], C:[[.96,.14,.67,0,.24,.09,.04,.45,.10,.80,.41,1,.74,.98,.98,.83]],
  E:[[.99,0,.06,0,.06,1,1,1],[.06,.49,.79,.49]], H:[[.06,0,.06,1],[.94,0,.94,1],[.05,.48,.96,.48]],
  I:[[.11,0,.89,0],[.5,0,.5,1],[.11,1,.89,1]],
  L:[[.09,0,.09,1,.96,1]], N:[[.09,1,.09,0,.93,1,.93,0]],
  R:[[.08,1,.08,0,.74,0,.92,.16,.87,.40,.73,.47,.08,.47],[.48,.47,.98,1]],
  S:[[.95,.13,.69,0,.27,.055,.09,.25,.23,.42,.76,.53,.94,.70,.78,.92,.48,1,.10,.86]],
  T:[[.03,0,.97,0],[.50,0,.50,1]],
};
function etchTitle(pen,v,y,d){
  const label='SHATTER THE SILENCE', unit=.023;
  for(let i=0;i<label.length;i++){
    const x=.5-(label.length-.2)*unit/2+i*unit;
    for(const L of LETTERS[label[i]]??[]){
      const pt=Array.from({length:L.length/2},(_,j)=>[x+L[2*j]*unit*.66,y+L[2*j+1]*.031+Math.sin(i+j)*d]);
      pen(pt,v*.89);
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
