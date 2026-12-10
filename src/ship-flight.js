import { inkHero as human } from './ink-hero.js';
import { badge, imprint } from './film-motifs.js';
import { FINALE_START, paintFinale } from './finale.js';
const TAU=Math.PI*2;
const unit=x=>Math.max(0,Math.min(1,x));
const frac=x=>x-Math.floor(x);
const rand=i=>frac(Math.sin(i*81.71+8.2)*43261.539);
const mix=(a,b,u)=>a+(b-a)*u;
const ease=(t,a,b)=>{
  const u=unit((t-a)/(b-a));
  return u*u*u*(10+u*(-15+6*u));
};
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const ellipse=(x,y,r,s,n=70)=>seq(n,u=>[x+r*Math.cos(TAU*u),y+s*Math.sin(TAU*u)]);
const bez=(A,B,C,D,n=30)=>seq(n,u=>{
  const v=1-u;
  return A.map((a,i)=>a*v**3+3*B[i]*v*v*u+3*C[i]*v*u*u+D[i]*u**3);
});
const path=(...p)=>p;
const round=(pts,detail=6)=>{
  const out=[], length=pts.length;
  for(let i=0;i<length-1;i++){
    const [a,b,c,d]=[pts[Math.max(0,i-1)],pts[i],pts[i+1],pts[Math.min(length-1,i+2)]];
    for(let n=0;n<detail;n++){
      const u=n/detail, u2=u*u, u3=u*u*u;
      out.push([0,1,2].map(k=>{
        const A=a[k]??0,B=b[k]??0,C=c[k]??0,D=d[k]??0;
        return B+.44*((-A+C)*u+(2*A-5*B+4*C-D)*u2+(-A+3*B-3*C+D)*u3);
      }));
    }
  }
  out.push(pts.at(-1));return out;
};
export const SHIP_CUES=Object.freeze({
  reveal:49.42, lift:50.02, grip:53.10, inside:55.80, pov:56.16, flyIn:61.18,
  chip:67.34, front:70.02, rays:72.92,
});
export const SIGNAL_CUES=Object.freeze({
  start:74.44, bend:75.78, street:78.48, fly:81.94, relay:85.98,
});
export const SHIP_END=86.20;

// The rails and buildings use one camera and one coordinate system. The first
// two silhouettes are inherited from the eye rays instead of drawn over them.
function signalCity(t){
  const u=ease(t,76.66,85.98), push=ease(t,81.94,85.98);
  const height=mix(.38,.57,push), horizon=mix(.50,.40,u);
  const offset=-.06*ease(t,77.24,79.74)*(1-push);
  const z0=.20*ease(t,76.66,81.94)+1.23*push;
  return {P:([x,y,z])=>{
    const f=(.84+.19*ease(t,78.10,81.56))/Math.max(.15,.80+z-z0);
    return [.5+(x-offset)*f,horizon+(height-y)*f];
  }};
}
function tower(s,j){
  const z=.52+j*.137+.071*rand(j*7+s), k=rand(j*17+s*29);
  return {z,x:s*(.17+.115*(j%3)+.067*rand(j+s)),h:.17+k*.54+(j%8===0?.080:0),w:.079+k*.062+(j%8===0?.035:0),
    d:.145+.041*rand(j+s*31)};
}
function towerEdge(B,row){
  const {x,z,h,w,d}=B, r=w*.5, l=x-r, R=x+r;
  const roof=[[l,h,z],[R,h,z],[R,h,z+d],[l,h,z+d]];
  const base=roof.map(([X,Y,Z])=>[X,0,Z]);
  if(row<4)return [base[row],roof[row],roof[(row+1)%4]];
  if(row<8)return [roof[row-4],base[row-4],base[(row-3)%4]];
  return roof.concat([roof[0]]);
}
function stretched(p,n=25){
  return seq(n,u=>{
    const k=u*(p.length-1), a=Math.min(p.length-2,Math.floor(k)), q=k-a;
    return p[a].map((x,i)=>mix(x,p[a+1][i],q));
  });
}
const sinusoidalPulse=z=>Math.sin(z*Math.PI/4);
function conduit(m,pen,mask,city,ink){
  if(ink<=0)return;
  const t=m.t,{P}=city, speed=ease(t,81.94,85.98);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(.053+i*.018);
      pen([[x,.013,-.6],[x,.013,3.8]].map(P),ink*(i===0?1.52:.28+i*.08));
    }
    for(let j=19;j>=0;j--){
      const B=tower(s,j);
      const born=ease(t,76.48+(.082*j),78.48+(.074*j));
      if(!born)continue;
      const opacity=ink*born*(1-ease(t,82.69+B.z*.88,83.75+B.z*.94))*(.42+.58*rand(j*13+s));
      if(opacity<.004)continue;
      const rise= .18+.82*born;
      const project=([x,y,z])=>P([x,y*rise,z]);
      const {x,z,h,w,d}=B, r=w*.5, near=x-s*r;
      const frontFace=[[x-r,0,z],[x-r,h,z],[x+r,h,z],[x+r,0,z],[x-r,0,z]];
      const sideFace=[[near,0,z],[near,h,z],[near,h,z+d],[near,0,z+d],[near,0,z]];
      mask(sideFace.map(project),opacity*.91);
      mask(frontFace.map(project),opacity*.98);
      pen(frontFace.map(project),opacity*1.43);
      pen(sideFace.map(project),opacity*.51);
      if(j%3===0){
        pen([[x-r,0,z],[x-r,h*.42,z],[x-r+.016,h*.42,z],[x-r+.016,h,z]].map(project),opacity*.78);
        pen([[x+r,h*.81,z],[x-r,h*.81,z]].map(project),opacity*.46);
      }
      if(j%3!==1){
        const crown=[[x-r*.65,h,z+.018],[x-r*.65,h+.072,z+.018],[x+r*.65,h+.072,z+.018],[x+r*.65,h,z+.018]];
        mask(crown.map(project),opacity*.83);pen(crown.map(project),opacity*.92);
        pen([[x-r*.38,h+.072,z+.018],[x-r*.38,h+.104,z+.018],[x+r*.38,h+.104,z+.018],[x+r*.38,h+.072,z+.018]].map(project),opacity*.51);
      }
      for(let k=1;k<7;k++){
        if(rand(j*19+k+s)>.83)continue;
        const v=k/7, y=B.h*v, front=B.z-.002, a=B.x-B.w*.49, b=B.x+B.w*.49;
        const steps=3;
        for(let l=0;l<steps;l++){
          if(rand(j*31+k*11+l+s)>.77)continue;
          const x=mix(a,b,(l+.14)/steps), d=B.w*.25;
          pen([[x,y,front],[x+d,y,front]].map(project),opacity*(.45+.50*m.hat));
        }
      }
      if(j%4===0){
        pen([[B.x,B.h,B.z+B.d*.5],[B.x,B.h+.078,B.z+B.d*.5]].map(project),opacity*.9);
      }
    }
    const age=t-78.48;
    for(let i=0;i<15;i++){
      const z=frac(i/15+age*(.13+.065*speed))*4;
      const p=sinusoidalPulse(z)*(.20+.34*m.hat);
      pen([[s*.111,.002,z],[s*.17,.002,z],[s*.205,.002,z+.07]].map(P),ink*p);
    }
    for(let i=0;i<8;i++){
      const z=frac(i/8+age*(.165+.060*speed))*4, x=s*.059;
      pen([[x,.016,z],[x,.016,z+.12+.11*m.kick]].map(P),
        ink*Math.sin(z*Math.PI/4)*(.62+.57*m.kick));
    }
  }
  for(let i=0;i<54;i++){
    const z=.1+i*.074;
    const a=rand(i*172), r=rand(i*53);
    const x=(a-.50)*1.80,y=.06+.48*r;
    const v=ease(t,76.48,79.54);
    pen([[x,y,z],[x+.012,y-.001,z+.045]].map(P),ink*v*(.16+.38*m.hat)*rand(i+24));
  }
  // An echo of the implanted diamond, built into the avenue itself.
  const gate=ease(t,81.94,84.64), charge=ease(t,84.16,85.90);
  const impact=.85*ease(t,85.90,85.98)*(1-ease(t,85.98,86.18));
  for(let j=0;j<9&&gate>0;j++){
    const z=2.0+j*.092, r=.076+j*.019+.009*charge;
    const diamond=badge.map(([u,v])=>[u*r,.38-v*r,z]);
    pen(diamond.map(P),gate*ink*(.38+.10*j+(.34+m.kick)*charge+impact));
    if(j>0)for(const d of [1,-1]){
      pen([[d*r,.38,z],[d*(r+.023),.38-.12,z+.14],[d*(.077+j*.009),.021,z+.36]].map(P),
        gate*ink*(.54+.4*charge));
    }
  }
  if(charge>0){
    const c=P([0,.38,2.0]), v=charge*(.48+.38*m.kick+impact);
    pen([[c[0]-.011,c[1]],[c[0]+.011,c[1]]],v);
    pen([[c[0],c[1]-.016],[c[0],c[1]+.016]],v);
    for(let k=0;k<24;k++){
      const a=TAU*rand(k+96), rr=.022+frac(rand(k*5)+t*.75)*.14;
      const Y=(R)=>[c[0]+Math.cos(a)*R,c[1]+.74*Math.sin(a)*R];
      pen([Y(rr),Y(rr+.011+.014*m.snap)],v*.58*Math.sin(Math.PI*rr/.166));
    }
  }
}

export function exteriorDeck(m,pen,F,ship){
  const t=m.t,hatch=[F.x,F.y+.055];
  const open=ease(t,49.42,51.18), shut=ease(t,54.44,55.80), hold=open*(1-shut);
  const dock=ease(t,54.44,56.16);
  if(ship<=0)return hatch;
  const [x,y]=hatch;
  // Panels grow out of the mushroom's surface along the same curvature.
  for(let i=0;i<32;i++){
    const u=i/32, a=TAU*u+t*.18, theta=a+.047*m.kick;
    const r=F.rx*(.84+.035*Math.sin(theta*8)), ry=F.ry*.87;
    const p=(a,scale)=>[F.x+r*Math.cos(a)*scale,F.y+ry*Math.sin(a)*scale+.025*Math.cos(a)];
    const ink=ship*(.42+.41*Math.max(0,Math.sin(theta+m.t))+.24*m.snap)*(1-dock*.55);
    pen([p(theta,1),p(theta+.071,1),p(theta+.103,.923),p(theta+.034,.918),p(theta,1)],ink);
    if(i%4===0)pen([p(theta,.35),p(theta+.082,.66),p(theta+.041,.922)],ink*.57);
    if(i%2===0)pen([p(theta,.95),p(theta+.035,.95)],ink*1.65);
  }
  for(let i=0;i<12;i++){
    const a=TAU*i/12, r=.060+.058*hold, v=(.022+.052*hold);
    const outer=([u,w])=>[x+r*u,y+v*w];
    const sector=seq(8,u=>outer([Math.cos(a+.44*u),Math.sin(a+.44*u)]));
    pen(sector,ship*(i%3===0?1.34:.80));
    pen([sector[0],outer([Math.cos(a)*.67,Math.sin(a)*.68])],ship*.73);
  }
  for(let i=0;i<5;i++){
    const f=i/5, w=.041+.071*hold+.005*i;
    pen(ellipse(x,y+f*.004,w,(.017+.046*hold)+f*.006),ship*(i===0?1.13:.37));
  }
  const beam=ease(t,50.02,50.80)*(1-ease(t,55.02,55.80));
  if(beam>.005){
    const W=.20+.058*m.kick;
    const edge=(u,a)=>[x+(.079+u*W)*Math.cos(a),y+(.042+u*.44)+(.030+u*.066)*Math.sin(a)];
    for(let i=0;i<21;i++){
      const a=i/21*TAU+t*.46;
      pen(seq(26,u=>edge(u,a+.29*u)),beam*(.17+.28*rand(i+8)+.20*m.snap));
    }
    for(let i=0;i<21;i++){
      const u=frac(rand(i+93)-(t-50.02)*(.27+.20*rand(i+8)));
      pen(seq(56,v=>edge(u,TAU*v)),beam*Math.sin(Math.PI*u)*(.20+.42*rand(i+45)+.31*m.hat));
    }
    for(let i=0;i<75;i++){
      const u=frac(rand(i+102)-(t-50.02)*(.36+.51*rand(i+84))), a=TAU*rand(i+38)+m.t*.76;
      const p=edge(u,a), q=edge(unit(u+.035+.022*m.hat),a-.062);
      pen([p,q],beam*(.21+.53*rand(i*17+2))*Math.sin(Math.PI*u));
    }
  }
  return hatch;
}

export function exteriorHero(m,pen,mask,F,stem,hatch){
  const t=m.t, form=ease(t,45.30,46.76), run=ease(t,46.40,49.52), lift=ease(t,50.02,53.10);
  const load=(ease(t,53.28,54.04)*.35+ease(t,54.44,55.40)*.65), fade=1-ease(t,55.18,55.80);
  const air=ease(t,50.02,50.74), reach=air*(1-.50*load), grip=ease(t,52.92,53.10)*(1-ease(t,54.60,55.04));
  const hang=.024*Math.sin(t*10.4)*lift*(1-load);
  const x=mix(F.x,(F.x-.125+.264*ease(t,47.02,49.40)),run);
  const y=mix(.76,.884,run);
  const targetY=hatch[1]+.246-.375*load;
  const yaw=mix(.58,-.12,run)+TAU*ease(t,50.34,53.10);
  const k=mix(.092,.176,run)*(1-.23*lift)*(1-.26*load);
  const clench=[[-.062,-.026],[.067,-.024]].map(([u,v])=>[hatch[0]+u,hatch[1]+v]);
  const throat=ease(t,53.42,54.29);
  const lip=([x,y])=>y-(hatch[1]+.018-.049*Math.exp(-(((x-hatch[0])/.108)**2))-.35*(1-throat));
  const traceVisible=(p,w)=>{
    if(!throat)return pen(p,w);
    let path=[p[0]];
    for(let i=1;i<p.length;i++){
      const A=p[i-1], B=p[i], a=lip(A), b=lip(B);
      if(a>=0&&b>=0){path.push(B);continue;}
      if(a<0&&b<0){path=[B];continue;}
      const q=A.map((x,j)=>mix(x,B[j],a/(a-b)));
      if(a>=0){path.push(q);if(path.length>1)pen(path,w);path=[B];}
      else path=[q,B];
    }
    if(path.length>1&&lip(p.at(-1))>=0)pen(path,w);
  };
  if(fade>.005&&form>.001)
    human(m,traceVisible,(p,a)=>mask(p,a*(1-throat)),{x:mix(x,hatch[0],lift)+hang*(1-grip),y:mix(y,targetY,lift)+hang*.5,
      k:k*(1+.18*run),yaw,pose:air*.90,lean:.10*run,roll:(Math.sin(yaw)*.41+.11*Math.sin(t*2.7))*air*(1-grip),
      gait:run*(1-lift),reach,climb:load,light:form*fade,thread:1-form,stem,
      grips:grip>.996?clench:null});
  if(throat>0&&t<56.2)pen(ellipse(hatch[0],hatch[1]-.010,.085-.022*ease(t,54.60,55.70),.045,70),throat*1.48);
}

function rays(m,pen,person){
  if(!person?.pupils?.length||m.t<SHIP_CUES.rays)return;
  const age=m.t-SHIP_CUES.rays, flare=ease(m.t,72.92,73.30);
  const L=.11+.98*ease(m.t,72.92,73.30), v=(.24+.55*m.kick+.38*m.snap);
  const morph=ease(m.t,SIGNAL_CUES.start,SIGNAL_CUES.street), city=morph>0?signalCity(m.t):null;
  const pass=ease(m.t,78.86,82.62);
  for(const [i,p] of person.pupils.entries()){
    const s=i===0?-1:1;
    for(let j=0;j<19;j++){
      const d=(j-9)/9, run=L*(.77+.22*rand(i*19+j));
      const q=seq(25,u=>[p[0]+s*u*run*(.12+.43*flare)+d*u*.085,p[1]+u*(d*.20-.68)*run+
        Math.sin(u*19+j)*u*.009*(1+m.hat)]);
      const W=v*(.55+.90*(1-Math.abs(d)))*(1-.22*Math.min(1,age));
      if(!city){pen(q,W);continue;}
      // Preserve every line's endpoint velocity at the start of the bend.
      const lead=j===9||j===8;
      const B=tower(s,Math.floor(j/3));
      const edge=lead?seq(25,u=>[s*(j===9?.053:.071),.013,mix(-.29,3.8,u)]):stretched(towerEdge(B,j%8));
      const Y=edge.map(city.P);
      pen(q.map(([x,y],k)=>[mix(x,Y[k][0],morph),mix(y,Y[k][1],morph)]),
        mix(W*(lead?1.38:.72),lead?1.43:.41,morph)*(lead?(1-ease(m.t,78.4,79.7)):(1-pass)*(1-.32*morph)));
    }
    for(let j=0;j<16;j++){
      const a=TAU*rand(j+i*47), r=frac(age*.84+rand(j+18))*.30;
      pen([[p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r],[p[0]+Math.cos(a)*(r+.018),p[1]+Math.sin(a)*(r+.013)]],
        flare*v*.78*(1-morph));
    }
  }
}

function gatePrint(m,pen,mask,blend){
  const t=m.t, carry=ease(t,55.70,57.66), slip=ease(t,58.16,62.76);
  const letGo=ease(t,69.46,74.88), own=ease(t,57.32,61.20)*(1-ease(t,72.54,76.32));
  const A=.28*Math.sin((t-56)*1.14)*carry+.65*slip;
  const R=Math.sin(A), C=Math.cos(A);
  const cam=ease(t,58.38,62.26)+ease(t,63.02,66.84)*.34+ease(t,68.46,72.92)*.51;
  const haste=.055*(t-56)*carry+cam*.43;
  const mount=(a,d,exp)=>{
    const x=Math.cos(a)*exp, y=Math.sin(a)*exp*.78;
    const r=1/(.61+d);
    return [.5+(x*C-y*R+.09*Math.sin(t*1.4)*slip)*r,.31+.19*carry+
      (x*R+y*C+.02*Math.sin(t*2)*carry)*r];
  };
  // The saucer opening becomes the first deep aperture. Slit light and
  // near arcs pan past the lens at different rates.
  for(let i=11;i>=0;i--){
    const q=(i/12-haste-Math.floor(i/12-haste));
    const P=(u,r=.235)=>mount(u*TAU+q*.17+t*.023,q*q*3.4,r);
    const v=Math.sin(q*Math.PI)*blend*(1-letGo)*(.71+.31*m.mid);
    if(v<.008)continue;
    for(let j=0;j<4;j++)pen(seq(70,u=>P(u,.227+j*.009)),v*(j===0?1.30:.26+.15*j));
    for(let j=0;j<15;j++){
      const a=j/15;
      const K=[P(a,.234),P(a+.008,.258),P(a+.030,.275),P(a+.044,.249)];
      pen(K,v*(.32+.54*rand(i*29+j)));
      if(j%3===0)pen([P(a,.282),P(a+.019,.31)],v*.58);
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const f=i/8, h=.04+.047*i;
      pen(seq(26,u=>{
        const z=1.14*u+.13, x=.052+s*(.05+h*.44+.38*u*u);
        return [.5+x+s*.046*Math.sin(t*1.65+u)*slip,.48+u*.36+f*.08-.05*z*Math.sin(t*2.19)];
      }),blend*carry*(1-letGo)*(.22+.39*rand(i*8+s)));
    }
  }
  const theta=carry*(t-56)*.86+TAU*.68*slip;
  const in0=ease(t,58.02,61.20), up=ease(t,62.44,65.48)-ease(t,67.26,71.88);
  const fig=own>0?human(m,pen,mask,{
    x:.49+.17*Math.sin(theta)*in0,y:.66-.14*up+.15*Math.sin(theta*.65)*in0,k:.13+.29*in0+.11*up,
    yaw:theta-1.6,roll:.21*Math.sin(theta)+.19*up,lean:.16*Math.sin(theta*.91),
    climb:.14+.60*up,pose:.62,reach:.40+.31*up,gait:.13,light:blend*own*1.10,
  }):null;
  const sparks=ease(t,56.35,57.48)*(1-ease(t,71.82,75.12));
  for(let i=0;i<92;i++){
    const u=(rand(i+182)-(t-56)*(.12+.26*rand(i))+.06*Math.sin(t*2.30))%1;
    const q=u-Math.floor(u), a=TAU*rand(i*11+57);
    const k=.102+.66*q*q,P=mount(a,q*.95,k),Q=mount(a+.028,q*.95-.059,k+.023+m.snap*.033);
    pen([P,Q],blend*sparks*(.16+.63*rand(i*19))*Math.sin(q*Math.PI));
  }
  return fig;
}

function shipInteriorBase(m,pen,mask,blend){
  const t=m.t;
  const city=ease(t,75.28,78.96);
  if(city>0)conduit(m,pen,mask,signalCity(t),city*blend);
  if(t<76.34)gatePrint(m,pen,mask,blend);
  const leave=ease(t,71.58,73.30);
  if(t<82.62&&leave>0){
    // There is no operation. Two reflected strands from the hatch bend
    // forward into the same pair of city rails.
    const C=.49+.052*Math.sin(t*2.26)*(1-leave), y=.48-.115*leave;
    const gap=.048+.073*leave;
    rays(m,(p,w)=>pen(p,w*blend*leave),{pupils:[[C-gap,y],[C+gap,y]]});
  }
}

export function shipInterior(m,pen,mask,blend){
  if(m.t<FINALE_START)return shipInteriorBase(m,pen,mask,blend);
  return paintFinale(m,pen,mask,human,()=>{
    const {P}=signalCity(m.t), charge=ease(m.t,84.16,85.90);
    return {
      draw:(s,d)=>shipInteriorBase(m,s,d,blend),
      face:j=>{
        const z=2.0+j*.092,r=.076+j*.019+.009*charge;
        return badge.map(([u,v])=>[u*r,.38-v*r,z]).map(P);
      },
    };
  });
}
