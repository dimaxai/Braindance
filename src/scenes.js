const TAU=Math.PI*2;
const wrap=x=>((x%1)+1)%1;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const line=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const val=(f,k)=>Number.isFinite(f[k])?f[k]:0;
const project=(x,y,z)=>[.5+x*.38/z,.5+y*.38/z];
function city(t,f){
 const out=[],travel=val(f,"travel")*.30,kick=val(f,"kick"),mel=val(f,"melody");
 const proj=(x,y,z)=>[.5+(x+.10*Math.sin(t*.6))*.32/z,.54+y*.32/z];
 const box=(x,z,w,h,d)=>{const a=[proj(x,0,z),proj(x+w,0,z),proj(x+w,-h,z),proj(x,-h,z)],b=[proj(x,0,z+d),proj(x+w,0,z+d),proj(x+w,-h,z+d),proj(x,-h,z+d)];out.push([...a,a[0]],[...b,b[0]]);for(let i=0;i<4;i++)out.push([a[i],b[i]]);for(let j=1;j<7;j++){const y=-h*j/7;out.push([proj(x,y,z),proj(x+w,y,z)]);if(j%2===0)out.push([proj(x,y,z),proj(x,y,z+d)]);}for(let j=1;j<4;j++)out.push([proj(x+w*j/4,0,z),proj(x+w*j/4,-h,z)]);};
 for(let k=0;k<12;k++){const z=.65+wrap(k/12-travel*.11)*10;for(const s of [-1,1])box(s<0?-2.1:1.0,z,1.05,1.2+.65*(1+Math.sin(k*17+s)),.65);}
 for(let k=-6;k<=6;k++)out.push([proj(k*.28,.80,.35),proj(k*.28,.80,13)]);
 for(let k=0;k<20;k++){const z=.4+wrap(k/20-travel*.16)*10;out.push([proj(-2,.80,z),proj(2,.80,z)]);}
 // Runner: shoulder, hip, bent limbs, layered contours.
 const p=t*8+mel*.3,bob=.016*Math.cos(p*2),x=.5+.032*Math.sin(t*1.2),y=.73+bob;
 const joint=(a,b)=>[x+a,y+b];const hip=joint(0,0),shoulder=joint(.018,-.13);
 out.push(line(40,u=>{const a=u*TAU;return joint(.023+.027*Math.cos(a),-.17+.036*Math.sin(a));}));
 out.push([joint(-.025,-.11),joint(-.018,-.04),hip,joint(.04,-.04),joint(.048,-.11),shoulder,joint(-.025,-.11)]);
 for(const s of [-1,1]){const a=p+(s===1?Math.PI:0),knee=joint(.044*Math.sin(a),.06-.025*Math.cos(a)),foot=joint(.087*Math.sin(a-.65),.14-.035*Math.max(0,Math.cos(a)));out.push([hip,knee,foot,joint(foot[0]-x+.018,foot[1]-y)]);out.push([shoulder,joint(-.05*Math.sin(a),-.075),joint(-.075*Math.sin(a),-.12+.012*kick)]);}
 return out;
}

function forest(t,f){
 const out=[],travel=val(f,"travel")*.12;
 for(let k=0;k<22;k++){const z=.75+wrap(k/22-travel*.12)*7;const side=k%2?1:-1;const x=side*(.8+.46*Math.sin(k*13)**2),base=.5+.32/z,h=.9/z,xx=.5+x*.46/z;
 for(let q=0;q<5;q++)out.push(line(18,u=>[xx+(q-2)*.012/z+.035*Math.sin(u*3+t*.9+k)*u/z,base-h*u]));
 for(let j=0;j<7;j++)for(const s of [-1,1])out.push(line(12,u=>[xx+s*u*(.19+j*.01)/z+.03*Math.sin(t+j+u*3)*u/z,base-h*(.42+j*.075)+u*.10/z]));
 }
 for(let k=0;k<15;k++){const z=.4+wrap(k/15-travel*.15)*8;out.push(line(32,u=>[.5+(u-.5)*1.6/z,.5+.28/z+.015*Math.sin(u*12+t)/z]));}
 return out;
}

function cathedral(t,f){
 const out=[],travel=val(f,"travel")*.18,mel=val(f,"melody");
 const P=(x,y,z)=>project(x,y,z);
 for(let k=0;k<15;k++){
 const z=.65+wrap(k/15-travel*.10)*9;
 for(let q=0;q<3;q++){const w=.78+q*.055;out.push(line(48,u=>{const a=Math.PI*u;return P(w*Math.cos(a),-.40-(1.03+.04*q)*Math.sin(a)**1.35,z);}));
 for(const s of [-1,1])out.push([P(s*w,-.4,z),P(s*w,.85,z)]);}
 for(const s of [-1,1]){out.push([P(s*.98,-.38,z),P(s*.98,.85,z),P(s*1.14,.85,z)]);for(let j=0;j<5;j++)out.push([P(s*.8,.62-j*.24,z),P(s*.96,.62-j*.24,z+.15)]);}
 }
 for(let k=0;k<11;k++){const a=Math.PI*k/10;out.push(line(26,u=>P(.8*Math.cos(a),-.4-Math.sin(a)+.045*mel*Math.sin(u*8+t),.6+u*9)));}
 for(let k=-5;k<=5;k++)out.push([P(k*.23,.85,.5),P(k*.23,.85,11)]);
 return out;
}

function jelly(t,f){
 const out=[],x=.5+.095*Math.sin(t*.65),y=.39+.045*Math.cos(t*1.2),pulse=.82+.17*Math.sin(t*2.7)+.21*val(f,"kick"),mel=val(f,"melody");
 for(let j=0;j<24;j++)out.push(line(65,u=>{const a=Math.PI*u;return [x+.29*pulse*Math.cos(a),y-(.23-j*.008)*Math.sin(a)+.018*Math.cos(a*7+t)];}));
 for(let j=0;j<44;j++){const s=(j/43-.5);out.push(line(46,u=>[x+s*.52*pulse*(1-u*.32)+.06*Math.sin(u*7-t*1.8+j*.27)*(u+.1)*(1+mel*.4),y+.49*u+.026*Math.sin(u*9+j+t)*u]));}
 for(let k=0;k<16;k++){const z=wrap(k/16-t*.07);const xx=.12+.76*wrap(k*.618),yy=.08+.84*z;out.push(line(14,u=>[xx+.009*Math.cos(u*TAU),yy+.017*Math.sin(u*TAU)]));}
 return out;
}

function terrain(t,f){
 const out=[],travel=val(f,"travel")*.36,bass=val(f,"bassHit"),mel=val(f,"melody");
 const surf=(x,z)=>{const w=z+travel;const y=.70+.26*Math.sin(x*2.6+w*.7)+.15*Math.sin(x*5-w*1.1)+.15*bass*Math.sin(x*4+w*2);return project(x,y,z);};
 const zs=Array.from({length:29},(_,i)=>.35+(i+1-wrap(travel))*.25);
 for(const z of zs)out.push(line(64,u=>surf((u-.5)*5,z)));
 for(let j=0;j<36;j++)out.push(zs.map(z=>surf((j/35-.5)*5,z)));
 for(let k=0;k<7;k++)out.push(line(80,u=>{const x=(u-.5)*1.4;return [.5+x,.32-k*.034+.055*Math.sin(x*11+t*.5+k*.6)*(1+.4*mel)];}));
 return out;
}

function tunnel(t,f){
 const out=[],travel=Number.isFinite(f.travel)?f.travel:t*1.3;
 const phase=wrap(travel),kick=val(f,"kick"),bass=val(f,"bassHit"),mel=val(f,"melody"),drop=val(f,"drop"),hat=val(f,"hat");
 const section=(z,a)=>{
  const w=z+travel*1.8,twist=.38*Math.sin(w*.47)+.10*w;
  const r=.66*(1-.18*kick+.10*Math.sin(w*1.4)+.09*bass*Math.cos(3*a+w))*(1+.07*Math.cos(8*a+w*.8));
  const cx=.25*Math.sin(w*.56)-.25*Math.sin(travel*1.8*.56),cy=.18*Math.cos(w*.39)-.18*Math.cos(travel*1.8*.39);
  const ang=a+twist;
  return project(cx+r*Math.cos(ang),cy+r*Math.sin(ang),z);
 };
 const zs=Array.from({length:25},(_,i)=>.20+(i+1-phase)*.30);
 for(let i=0;i<zs.length;i++){
  const z=zs[i],gap=.035+.16*drop;
  for(let k=0;k<8;k++)out.push(line(10,u=>section(z,TAU*(k+gap/2+(1-gap)*u)/8)));
 }
 for(let k=0;k<24;k++)out.push(zs.map(z=>section(z,TAU*k/24)));
 // Longer etched lines follow the wall; the small gaps travel rather than flash.
 for(let k=0;k<16;k++)out.push(line(28,u=>section(.24+u*7.1,TAU*k/16+.12*Math.sin(u*11+travel+mel))));
 if(hat>.1)for(let k=0;k<12;k++)out.push(line(7,u=>section(1.0+k*.38+.15*phase,TAU*(k/12+u*.026))));
 return out;
}

function stairs(t,f){
 const out=[],turn=.55*Math.sin(t*.5),travel=val(f,"travel")*.12;
 const P=(x,y,z)=>{const xx=x*Math.cos(turn)-y*Math.sin(turn),yy=x*Math.sin(turn)+y*Math.cos(turn);return project(xx,yy,z);};
 for(let i=0;i<30;i++){const u=wrap(i/30-travel*.08),a=u*TAU*1.6+t*.13,z=1+u*5,rad=.7+.2*Math.sin(u*4),x=rad*Math.cos(a),y=rad*Math.sin(a),w=.35,h=.14;
 const c=[P(x-w,y-h,z),P(x+w,y-h,z),P(x+w,y+h,z),P(x-w,y+h,z)],d=[P(x-w,y-h,z+.19),P(x+w,y-h,z+.19),P(x+w,y+h,z+.19),P(x-w,y+h,z+.19)];
 out.push([...c,c[0]],[...d,d[0]]);for(let j=0;j<4;j++)out.push([c[j],d[j]]);
 for(let j=1;j<5;j++)out.push([P(x-w+j*w*.4,y-h,z),P(x-w+j*w*.4,y+h,z)]);
 }return out;
}

function manta(t,f){
 const out=[],flap=Math.sin(t*2.4),mel=val(f,"melody"),kick=val(f,"kick");
 const surf=(u,v)=>{const x=.5+u*.43*(1-.38*v),y=.40+v*.32-Math.abs(u)*.20*(1-v)+.09*flap*Math.abs(u)**1.4+.025*kick*Math.sin(u*4);return [x+.025*Math.sin(t+v*3),y];};
 for(let i=0;i<30;i++)out.push(line(64,u=>surf(u*2-1,i/29)));
 for(let i=0;i<44;i++)out.push(line(35,u=>surf(i/43*2-1,u)));
 out.push(line(60,u=>[.5+.075*Math.sin(u*8-t*2)*(u+.1)*(1+mel*.3),.70+u*.27]));
 for(let i=0;i<12;i++)out.push(line(44,u=>[.5+(u-.5)*1.2,.12+i*.07+.027*Math.sin(u*7+t+i*.3)]));
 return out;
}

function fracture(t,f){
 const out=[],drop=val(f,"drop"),travel=val(f,"travel")*.15;
 for(let i=0;i<34;i++){const a=i*2.39996+t*.22,z=.65+wrap(i/34-travel*.09)*6,r=.8+.42*Math.sin(i*12),x=Math.cos(a)*r*(1+.8*drop),y=Math.sin(a)*r*(1+.8*drop),w=.23+.15*Math.sin(i*3)**2;
 const p=[project(x-w,y,z),project(x+w,y-w,z),project(x+w*.6,y+w,z),project(x,y+w*.3,z+.24)];out.push([...p,p[0]],[p[0],p[2]],[p[1],p[3]]);for(let j=1;j<7;j++){const u=j/7;out.push([[p[0][0]+(p[1][0]-p[0][0])*u,p[0][1]+(p[1][1]-p[0][1])*u],[p[3][0]+(p[2][0]-p[3][0])*u,p[3][1]+(p[2][1]-p[3][1])*u]]);}
 }return out;
}
export const sceneNames=["Ночной мегаполис","Живой лес","Бесконечный собор","Медуза / глубина","Ландшафт волн","Пространственный тоннель","Невозможные лестницы","Подводный полёт","Распад пространства"];
export const sceneGenerators=[city,forest,cathedral,jelly,terrain,tunnel,stairs,manta,fracture];
export {tunnel};
