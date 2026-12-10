// Depth-sorted actor mesh. Black faces occlude far limbs; the few marks on
// each face are etched into its plane, rather than a screen-space wire grid.
const TAU=Math.PI*2, mix=(a,b,u)=>a+(b-a)*u;
const unit=v=>Math.max(0,Math.min(1,v));
const blend=(a,b,u)=>a.map((x,j)=>mix(x,b[j],u));
const rand=i=>{const x=Math.sin(i*81.71+8.2)*43261.539;return x-Math.floor(x);};
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const norm=p=>{const d=Math.hypot(...p)||1;return p.map(x=>x/d);};
const loop=p=>[...p,p[0]];
export function inkHero(m,pen,mask,cfg){
  const {x,y,k,yaw=0,roll=0,gait=0,reach=0,climb=0,light=1,face=1,thread=0,stem,grips,
    trace=1,offset=0,watch=0,lean=0,pose=0}=cfg;
  if(light<.001)return;
  const t=m.t,c=Math.cos(yaw),s=Math.sin(yaw),cr=Math.cos(roll),sr=Math.sin(roll);
  const rotate=([a,b,d=0])=>[a*c+d*s+(b+.30)*lean,b,.80*(d*c-a*s)];
  const camera=V=>{
    const [a,b,d]=rotate(V), q=1/(1+.40*d);
    return [x+k*(a*cr-b*sr*.75)*q,y+k*(a*sr*1.333+b*cr+.044*d)*q];
  };
  const emit=(p,w)=>{
    if(w<.005)return;
    const A=p.map(camera);
    pen(thread>0?A.map((v,j)=>blend(v,stem(.62+.37*j/Math.max(1,A.length-1),(v[0]-x)*8),thread)):A,w*light);
  };
  const pts=[];
  const surface=(A,key=0,w=1,marks=0)=>{
    pts.push({A,key,w,marks,d:A.reduce((v,p)=>v+rotate(p)[2],0)/A.length});
  };
  const rings=(a,b,count,key,style)=>{
    for(let i=0;i<count;i++)surface([a[i],a[(i+1)%count],b[(i+1)%count],b[i]],key+i,style,(i%3===0?1:0));
  };
  function piece(A,B,r0,r1,id,style=1){
    const Y=norm(sub(B,A)), X=norm(cross(Y,[0,0,1])), Z=norm(cross(X,Y));
    const lat=(p,r)=>Array.from({length:6},(_,i)=>{
      const a=i/6*TAU+.36;return p.map((v,j)=>v+r*(Math.cos(a)*X[j]+Math.sin(a)*Z[j]*.76));
    });
    const F=lat(A,r0),G=lat(B,r1);
    rings(F,G,6,id,style);
    surface(G,id+8,style*.88);
  }
  const stride=t*(gait>.78?10.4:11.7)+offset;
  const swing=Math.sin(stride)*gait, phase=Math.cos(stride)*gait;
  const push=pose*(.42+.18*Math.sin(t*2.9));
  const wind=.142*Math.sin(t*3.1)+.11*(m.kick??0)+.115*gait;
  const sway=-.09*swing+.063*pose;
  const belt=[sway,-.284,.033], chest=[sway*.56,-.63,.011];
  piece(chest,belt,.224,.165,502,.94);
  const wrists=[],boots=[];
  for(const sign of [-1,1]){
    const p=sign*swing, q=sign*phase;
    const flex=.15*reach+.28*climb+pose*.11;
    const hip=[belt[0]+sign*.123,-.27,.02];
    const knee=[sway+sign*(.155+.12*push),.017+p*.060-flex,.016+p*.29-push*.23];
    const foot=[sway+sign*(.163+.13*reach+.11*pose),.334+p*.112-flex+pose*.074*sign,q*.22+p*.12+.095];
    piece(hip,knee,.091,.063,140+sign*13);piece(knee,foot,.062,.047,201+sign*9);
    const toe=[foot[0]+sign*.016,foot[1]+.073,foot[2]-.126];
    piece([foot[0],foot[1]-.029,foot[2]-.01],toe,.059,.067,251+sign*8,1.13);
    boots.push(camera(toe));
    const arm=[chest[0]+sign*.245,-.609,.018];
    const elbow=[sign*(.294+.18*reach+.21*pose)+sway,-.41-.16*reach+sign*.09*push,-p*.18+.03];
    const hand=[sign*(.231+.154*reach+.24*pose)+sway,-.25-.46*reach+sign*.23*push,-p*.25-.033-.11*reach];
    piece(arm,elbow,.096,.073,91+sign*11);piece(elbow,hand,.067,.042,110+sign*7);
    piece(hand,[hand[0]+sign*.018,hand[1]+.06,hand[2]-.024],.054,.043,119+sign*8,1.13);
    wrists[sign<0?0:1]=camera(hand);
    if(sign<0&&trace>0)for(let i=0;i<3;i++){
      const A=blend(elbow,hand,.61+i*.12);
      surface([sub(A,[.054,0,.052]),sub(A,[-.039,.014,.055]),sub(A,[-.035,.030,.055]),sub(A,[.048,.025,.052])],890+i,1.3*trace);
    }
  }
  // An uneven coat of five broad cloth panels, with a split tail.
  const cloak=(u,j)=>{
    const a=TAU*j/12, flare=.210+.106*u+.298*u*u*(.57+.43*Math.cos(a)**2);
    const z=.108+Math.sin(a)*(.133+.167*u)+u*u*(.073+.25*gait+.08*pose);
    const hem=u**2*(-.096+rand(j%12+41)*.221)+.083*u*u*Math.sin(t*3+j*.80);
    return [sway*u+flare*Math.cos(a)+wind*u*u*Math.sin(a),-.673+.76*u+hem,z];
  };
  for(let j=0;j<12;j++){
    const a=cloak(0,j),b=cloak(0,j+1),d=cloak(.55,j+1),e=cloak(.55,j),f=cloak(1,j),g=cloak(1,j+1);
    if(j!==8&&j!==9){surface([a,b,d,e],610+j,.87,2);surface([e,d,g,f],642+j,.97,2);}
    else if(j===8){
      surface([a,b,e],610+j,.98,2);
      surface([e,blend(e,d,.35),f],642+j,.83,2);
    }else{
      surface([a,b,d],610+j,.98,2);
      surface([d,g,blend(d,e,.30)],642+j,.83,2);
    }
  }
  // Hood is a sculpted wedge, narrow at the neck and swept back at the crown.
  const hoodRing=(Y,RX,RZ,center,tilt)=>Array.from({length:14},(_,i)=>{
    const a=i/14*TAU;
    return [chest[0]+RX*Math.sin(a)+tilt,Y+(Math.cos(a)*.033),center-RZ*Math.cos(a)];
  });
  const a=hoodRing(-.648,.198,.155,.029,0),b=hoodRing(-.787,.278,.231,.028,-.014),
    d=hoodRing(-.948,.247,.182,.087,-.022),e=hoodRing(-1.127,.075,.075,.171,-.046);
  rings(a,b,14,701,1.10);rings(b,d,14,730,1.08);rings(d,e,14,759,1.034);
  surface(e,800,.97);
  let visor=null;
  if(c>.12&&face){
    const faceZ=-.224-.019*Math.abs(s);
    visor=[[-.225,-.768,faceZ+.031],[-.190,-.864,faceZ-.032],[-.081,-.932,faceZ-.061],
      [.117,-.899,faceZ-.058],[.239,-.815,faceZ+.002],[.199,-.746,faceZ-.006],
      [-.067,-.717,faceZ-.020]];
    visor=visor.map(([u,v,z])=>[u+chest[0],v,z]);
    surface(visor,901,1.39);
  }
  pts.sort((a,b)=>b.d-a.d);
  for(const {A,key,w,marks} of pts){
    const Q=A.map(camera);
    if(thread<.995)mask(Q,light*(1-thread)*.986);
    const N=norm(cross(sub(A[1],A[0]),sub(A[2],A[0]))), Qn=rotate(N);
    const shade=unit(.35+.43*N[1]+.54*Qn[0]-.32*Qn[2]);
    const special=key>=890;
    const cloth=key>=610&&key<670;
    const lit=(.17+shade*.71)*w;
    if(cloth){
      emit([A[0],A[1]],lit*.67);
      emit([A[1],A[2]],lit*(key%3===0?1.18:.56));
      emit([A[2],A.at(-1),A[0]],lit*(key>=642?1.34:.69));
    }else emit(loop(A),special?w:lit);

    if(!special&&k>.16&&shade>.25){
      const U=A[0],V=A[1],D=A.at(-1),E=A[2];
      if(marks){
        for(let i=0;i<(marks===2?9:4);i++){
          const v=.11+.073*i, r=.18+.49*rand(key+i);
          emit([blend(blend(U,D,v),blend(V,E,v),.08),blend(blend(U,D,v+.062),blend(V,E,v+.062),r)],
            lit*(.17+.48*shade)*(.54+.46*rand(key+i+35)));
        }
      }
      if(shade>.54)emit([A[0],blend(A[0],A[1],.29+.48*rand(key+4))],lit*1.16);
    }
  }
  // Tight bright brow and visor glints. No expression printed on the face.
  const pupils=[];
  if(visor){
    const Z=-.303;
    emit([visor[1],visor[2],visor[3],blend(visor[3],visor[4],.52)],1.48);
    for(const dir of [-1,1]){
      const xn=dir*.092+chest[0]+.018*watch;
      const E=[xn,-.823+dir*.016,Z];pupils.push(camera(E));
      emit([[xn-.044,E[1]-.010,Z],[xn-.022,E[1]+.003,Z],[xn+.028,E[1]+.004,Z]],.95+.51*(m.snap??0));
      if(k>.25)emit([[xn-.006,E[1]+.020,Z],[xn+.016,E[1]+.025,Z]],.36);
    }
  }
  if(grips)for(const [i,p] of grips.entries())if(wrists[i]){
    const W=wrists[i];pen([W,blend(W,p,.46),p],light*1.1);
  }
  return {P:camera,pupils,wrists,boots};
}
