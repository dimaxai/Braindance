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
  const t=m.t,hatch=[F.x+.061,F.y+.049];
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

// Articulated character. Every limb has depth and is projected from the
// current orbit; the opposite shoe and shoulder really foreshorten.
function human(m,paint,mask,{x,y,k,yaw=0,roll=0,gait=0,reach=0,climb=0,light=1,face=1,thread=0,stem,grips,trace=1,offset=0,watch=0}){
  if(light<.001)return;
  const t=m.t, c=Math.cos(yaw), s=Math.sin(yaw);
  const cr=Math.cos(roll), sr=Math.sin(roll);
  const P=([X,Y,Z=0])=>{
    const a=X*c+Z*s, b=Y+.075*Z, d=Z*c-X*s;
    const z=1/(1+.38*d);
    return [x+k*(a*cr-b*sr*.75)*z,y+k*(a*sr*4/3+b*cr)*z];
  };
  const emit=(pts,w)=>{
    const l=pts.map(P);
    const shape=thread>0?l.map((p,j)=>{
      const i=j/Math.max(1,l.length-1), q=stem(.61+i*.38,(p[0]-x)*8);
      return [mix(p[0],q[0],thread),mix(p[1],q[1],thread)];
    }):l;
    paint(shape,w*light);
  };
  const black=(pts,w=.92)=>mask(pts.map(P),w*light*(1-thread));
  const limb=(A,B,D,wide,low,w=1)=>{
    const side=sign=>[A,[B[0]+sign*wide,B[1],B[2]],[D[0]+sign*low,D[1],D[2]],D];
    const l=side(-1).concat(side(1).reverse());
    black(l);emit(l,w);emit([A,B,D],w*.45);
  };
  const wrists=[], boots=[];
  const a=gait*Math.sin(t*14.35+offset), b=gait*Math.cos(t*14.35+offset);
  for(const sign of c>0?[-1,1]:[1,-1]){
    const q=sign*a, close=sign*b, flex=.19*reach+.32*climb;
    limb([sign*.20,-.26,.03],[sign*(.23+flex*.51),.05+q*.17-flex,.06+close*.34],
      [sign*(.25+reach*.11),.40+q*.16-flex,.17+close*.48],.080,.051,.90);
    const heel=[sign*(.25+reach*.11),.40+q*.16-flex,.17+close*.48];
    boots.push(P([heel[0],heel[1]+.086,heel[2]]));
    emit([heel,[heel[0]+sign*.116,heel[1]+.027,heel[2]-.11],
      [heel[0]+sign*.112,heel[1]+.093,heel[2]-.145],[heel[0]+sign*.012,heel[1]+.073,heel[2]+.086],heel],1.16);
    const A=[sign*.29,-.58,0], B=[sign*(.41+reach*.065),-.31-.46*reach,.05-q*.28];
    const W=[sign*(.34+reach*.11),-.20-.90*reach,-.04-q*.34];
    limb(A,B,W,.070,.046,.98);
    wrists[sign<0?0:1]=P(W);
    if(grips){const pp=P(W), target=grips[sign===-1?0:1];
      paint([pp,[mix(pp[0],target[0],.70)+sign*.013,mix(pp[1],target[1],.72)],target],light*1.15);
      for(let j=0;j<4;j++)paint([[target[0]-.008+j*.004,target[1]-.010],[target[0]-.008+j*.004,target[1]+.012]],light*.84);
    }
  }
  const cape=path([-.27,-.63,.02],[-.34,-.49,.07],[-.33,-.21,.19],[-.51-a*.23,-.047,.30],
    [-.18,-.087,.24],[-.052,.055,.33],[.11,-.065,.27],[.30,-.015,.34],[.39-a*.17,-.190,.21],
    [.28,-.43,.10],[.26,-.64,0],[-.27,-.63,.02]);
  const top=path([-.26,-.64,0],[-.33,-.77,-.015],[-.23,-.99,.04],[-.071,-1.18,.105],
    [.097,-1.08,.08],[.26,-.88,.02],[.29,-.72,-.035],[.16,-.65,-.05],[-.26,-.64,0]);
  for(const pts of [cape,top]){const edge=round(pts);black(edge,.99);emit(edge,1.55);}
  const fold=bez([-.312,-.509,.045],[-.358,-.37,.095],[-.373,-.201,.21],[-.481-a*.15,-.057,.30],21);
  emit(fold,.78);
  if(trace>0){
    for(let i=0;i<3;i++){
      const d=i*.039;
      emit([[-.320-d*.095,-.49+d,.038+d*.21],[-.376-d*.11,-.475+d,.071+d*.28]],1.73*trace);
    }
  }
  for(let i=0;i<5;i++){
    const d=(i/4)-.5;
    emit(bez([.40*d,-.61,.043],[.55*d,-.40,.11],[.65*d,-.20,.26],[.76*d-a*.14,.018-.12*rand(i),.31],19),
      .23+.24*rand(i+69));
  }
  for(let i=0;i<7;i++){
    const q=i/7,r=.20+q*.17, f=(i%2===0?-1:1);
    emit(bez([f*(.078+.14*q),-.59+q*.26,.08],[f*r,-.50+q*.31,.11],
      [f*(r+.033),-.40+q*.23,.19],[f*(r+.061)-a*.07,-.36+q*.17,.25],12),
      (.13+.32*rand(i+40))*(1-thread*.70));
  }
  for(let i=0;i<4;i++){
    const u=i/4;
    emit(bez([-.20+.34*u,-.67,-.05],[-.19+.38*u,-.77,.013],
      [-.17+.37*u,-.91,.079],[-.066+.16*u,-1.052,.101],12),.34+.31*u);
  }
  const pupils=[];
  if(c>.12&&face){
    const dark=path([-.245,-.75,-.10],[-.202,-.89,-.113],[-.059,-.98,-.151],
      [.124,-.94,-.142],[.222,-.853,-.112],[.177,-.715,-.101],[-.245,-.75,-.10]);
    black(round(dark),1);emit(round(dark),.73);
    for(const sig of [-1,1]){
      const eyes=[sig*.091+watch*.038,-.846,-.157];pupils.push(P(eyes));
      emit([[eyes[0]-.055,-.857,-.146],[eyes[0]-.016,-.840,-.155],[eyes[0]+.019,-.842,-.159],
        [eyes[0]+.047,-.856,-.148]],.71+.97*ease(t,71.94,72.92));
      const latch=ease(t,70.84,71.94)*(1-ease(t,72.92,73.30));
      if(latch>0)paint(imprint(...P(eyes),k*.027,1.18),light*latch*1.42);
    }
    emit([[.015,-.835,-.151],[.025,-.785,-.171],[-.017,-.775,-.137]],.55);
  }
  return {P,pupils,wrists,boots};
}

export function exteriorHero(m,pen,mask,F,stem,hatch){
  const t=m.t, form=ease(t,45.30,46.76), run=ease(t,46.40,49.52), lift=ease(t,50.02,53.10);
  const load=(ease(t,53.28,54.04)*.35+ease(t,54.44,55.40)*.65), fade=1-ease(t,55.18,55.80);
  const air=ease(t,50.02,50.74), reach=air*(1-.50*load), grip=ease(t,52.92,53.10)*(1-ease(t,54.60,55.04));
  const hang=.024*Math.sin(t*10.4)*lift*(1-load);
  const x=mix(F.x+.10,(F.x-.16+.319*ease(t,47.02,49.40)),run);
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
      k,yaw,roll:(Math.sin(yaw)*.35+.08*Math.sin(t*2.7))*air*(1-grip),
      gait:run*(1-lift),reach,climb:load,light:form*fade,thread:1-form,stem,
      grips:grip>.996?clench:null});
  if(throat>0&&t<56.2)pen(ellipse(hatch[0],hatch[1]-.010,.085-.022*ease(t,54.60,55.70),.045,70),throat*1.48);
}

function xenoface(m,pen,mask,s,light){
  if(light<.005)return;
  const t=m.t, u=ease(t,s<0?56.34:56.86,s<0?57.48:58.56);
  const x=.50+s*mix(.39,.237,u)+s*.018*Math.sin((t-56)*2.1),
    y=mix(.25,.36,u)+.025*Math.cos(t*1.85+s);
  const R=(s<0?.195:.168)+.029*u, H=(s<0?.30:.319)+.03*u, neck=.06+s*.048;
  const point=([a,b])=>[x+s*a*R,y+b*H];
  const draw=(p,w)=>pen(p.map(point),w*light*u);
  const outline=bez([-.74,.03],[-1.28,-.85],[-.64,-1.08],[.03,-.99],34)
    .concat(bez([.03,-.99],[.77,-.99],[1.13,-.65],[.78,.09],29).slice(1),
      bez([.78,.09],[.56,.64],[.19,.96],[neck,.93],24).slice(1),
      bez([neck,.93],[-.23,.90],[-.66,.53],[-.74,.03],25).slice(1));
  mask(outline.map(point),.98*light*u);draw(outline,1.28);
  for(let i=0;i<9;i++){
    const r=i/9;
    draw(bez([-.73+.10*r,-.23],[-.79+.24*r,-.77],[-.12+.20*r,-.94],[.56+.21*r,-.70],21),
      .23+.49*rand(i+6));
  }
  for(const v of [-1,1]){
    const cx=v*(s<0?.40:.33), cy=-.08+(s>0?v*.07:0), drawEye=(p,w)=>draw(p.map(([a,b])=>[cx+a*(s<0?1:.83),cy+b*(s<0?1:1.21)+v*a*.33]),w);
    const rim=bez([-.322,.02],[-.17,-.34],[.14,-.33],[.31,-.016],26)
      .concat(bez([.31,-.016],[.11,.34],[-.14,.20],[-.322,.02],26).slice(1));
    drawEye(rim,1.31);
    for(let k=0;k<8;k++)drawEye(ellipse(.02,.015,.020+k*.023,.029+k*.028,46),.20+.49*rand(k+v*7));
    drawEye(ellipse(.116,-.078,.032,.048,30),1.10);
  }
  draw(bez([-.049,.21],[.025,.22],[.092,.27],[.098,.39],14),.79);
  draw(bez([-.213,.53],[-.10,.46],[.12,.51],[.23,.56],17),1.08);
  draw(bez([-.177,.57],[-.053,.56],[.092,.56],[.181,.588],17),.61);
  for(let i=0;i<7;i++){
    const v=i/7;
    draw(bez([.71-.035*i,.11],[.70-.072*i,.39],[.45-.05*i,.69],[.19-.015*i,.87],16),.32+.25*v);
  }
  const arms=ease(t,57.56,59.68);
  for(let j=0;j<3;j++){
    const p=[x+s*.12,.91+.025*j], q=[.5-s*(.11+.045*j),.70+.056*Math.sin(t*3+j)];
    pen(bez(p,[x+s*.02,.70],[.50-s*.26,.60+j*.05],q,22),arms*light*(.60+.16*j));
    pen([q,[q[0]+s*.035,q[1]-.023],[q[0]+s*.085,q[1]-.035]],arms*light*.71);
  }
}
function room(m,pen,mask,light){
  if(light<.005)return;
  const t=m.t, hue=ease(t,55.18,56.55), mv=.017*Math.sin(t*1.2);
  for(let i=0;i<11;i++){
    const d=i/11, T=t*.20+TAU*d, r=.14+.032*i;
    pen(seq(72,u=>{
      const a=TAU*u+T;
      return [.5+mv+r*Math.cos(a),.31+r*.73*Math.sin(a)];
    }),light*(i%3===0?.81:.34)*hue);
  }
  for(const s of [-1,1])xenoface(m,pen,mask,s,light*hue);
  const scan=ease(t,58.4,60.78);
  for(let i=0;i<33&&scan>0;i++){
    const d=frac(t*.51+rand(i+178)), q=(i-16)/32;
    const y=.44+.45*d;
    pen([[.5+q*.23*(.21+d),y],[.5+q*.29*(.21+d),y+.033]],
      scan*light*Math.sin(d*Math.PI)*(.25+.55*m.hat));
  }
  const box=ease(t,58.7,60.78);
  for(const s of [-1,1]){
    pen([[.5+s*.15,.54],[.5+s*.21,.54],[.5+s*.21,.74],[.5+s*.15,.74]],light*box*.74);
    pen(ellipse(.50,.638,.082,.053),light*box*.61);
  }
}

function chipArm(m,pen,mask,person,visible){
  const t=m.t;
  if(!person||visible<.003)return;
  const grab=ease(t,65.40,67.34), leave=ease(t,67.54,69.44);
  const p=person.P([.017,-.674,.134]);
  const w=.026-.008*grab;
  const tool=[mix(.89,p[0]+.045,grab)+leave*.51,mix(.24,p[1]+.005,grab)-leave*.17];
  for(let k=0;k<10;k++){
    const o=(k-4.5)*.0042;
    pen(bez([1.13,.14+o],[.97+o,.08],[tool[0]+.165,tool[1]-.108+o],[tool[0]+w,tool[1]+o],25),visible*(.46+.33*rand(k)));
  }
  const claw=[tool,[tool[0]+.025,tool[1]-.059],[tool[0]+.071,tool[1]-.047],[tool[0]+.059,tool[1]+.049],[tool[0]+.016,tool[1]+.043],tool];
  mask(claw,visible*.97);pen(claw,visible*1.13);
  for(const s of [-1,1])pen([[tool[0]+.037,tool[1]+s*.036],[tool[0]-.023,tool[1]+s*.026],[tool[0]-.039,tool[1]+s*.014]],visible*.97);
  const dock=ease(t,66.94,67.34);
  const x=mix(tool[0]-.041,p[0],dock), y=mix(tool[1],p[1],dock);
  const r=.032*(1+.07*m.kick);
  const chip=imprint(x,y,r,1.10);
  mask(chip,visible*.99);pen(chip,visible*1.78);
  pen(imprint(x,y,r*.54,1.1),visible*1.10);
  for(let i=0;i<9;i++){
    const n=(i-4)/4;
    pen([[x+r*n,y-r*.87],[x+r*n,y-r*1.32]],visible*.76);
  }
  const age=t-SHIP_CUES.chip;
  if(age>=0&&age<1.17){
    for(let i=0;i<37;i++){
      const a=TAU*rand(i+14), R=.029+age*(.07+.24*rand(i+84)), L=.009+.020*rand(i+74);
      pen([[x+R*Math.cos(a),y+R*Math.sin(a)],[x+(R+L)*Math.cos(a+.08),y+(R+L)*Math.sin(a+.08)]],
        visible*(1-age/1.17)*(.64+.60*rand(i+91)));
    }
  }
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

function shipInteriorBase(m,pen,mask,blend){
  const t=m.t;
  const orbit=ease(t,61.52,65.40), show=ease(t,61.94,63.48), turn=ease(t,67.72,70.54);
  const dive=ease(t,61.18,62.32);
  const zoom=1+1.86*dive, px=.50+.058*dive,py=.53-.05*dive;
  const forward=(P)=>P.map(([x,y])=>[.5+(x-px)*zoom,.5+(y-py)*zoom]);
  const vis=blend*(1-ease(t,61.88,62.96));
  room(m,(p,w)=>pen(forward(p),w),(p,w)=>mask(forward(p),w),vis);
  const hit=ease(t,61.80,62.32)*(1-ease(t,62.45,63.38));
  if(hit>0){
    const Q=forward(ellipse(.50,.37,.31,.14));
    const V=ellipse(.50+.009*Math.sin(t*2),.55,.37,.181);
    const migrate=ease(t,61.88,62.64);
    pen(Q.map(([x,y],j)=>[mix(x,V[j][0],migrate),mix(y,V[j][1],migrate)]),hit*blend*1.02);
  }
  for(let i=0;i<13&&hit>0;i++){
    const u=frac(rand(i*13+2)+dive*.70), a=TAU*rand(i*3+9);
    const r=.063+u*u*.62, len=.055+.21*rand(i+329);
    pen([[.5+r*Math.cos(a),.505+r*.88*Math.sin(a)],
      [.5+(r+len)*Math.cos(a+.02),.505+(r+len)*.88*Math.sin(a+.02)]],
      hit*blend*Math.sin(Math.PI*u)*(.20+.81*rand(i+9)));
  }
  if(show>.001){
    const light=show*blend;
    const scale=mix(.69,.39,ease(t,61.94,64.86))+.14*turn+.073*ease(t,70.60,72.92);
    const yaw=(orbit+turn)*Math.PI;
    const swap=ease(t,SIGNAL_CUES.start,78.48), lower=ease(t,75.78,78.10);
    if(swap>0)conduit(m,pen,mask,signalCity(t),ease(t,76.48,79.54));
    for(let j=0;j<13;j++){
      const v=j/13, r=.11+v*.54;
      const contour=ellipse(.50+.009*Math.sin(m.t*2),.55,r,r*.49);
      const p=swap?contour.map(([x,y],i)=>[
        mix(x,.5+(x-.5)*1.7,swap),mix(y,.43+v*v*.47+.015*Math.sin(i/70*TAU),swap)
      ]):contour;
      pen(p,light*(.12+.26*rand(j+56))*(1-turn*.72)*(1-.76*swap));
    }
    const fading=1-ease(t,75.40,77.70);
    const personPen=fading===1?pen:(p,w)=>pen(p,w*fading);
    const personMask=fading===1?mask:(p,w)=>mask(p,w*fading);
    const p=human(m,personPen,personMask,{x:.50-.032*Math.sin(yaw),y:.70+.106*turn+lower*.39,k:scale*(1+.18*lower),yaw,roll:.052*Math.sin(yaw*2.4),light});
    chipArm(m,pen,mask,p,light*ease(t,64.82,65.98)*(1-ease(t,68.18,69.82)));
    if(t<82.62)rays(m,pen,p);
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
