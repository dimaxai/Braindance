const W=720,H=540,START=151,DURATION=24;
const lanes={"kick":[0.01,0.599,1.317,1.606,2.035,2.265,2.514,2.873,3.293,3.562,3.871,4.35,4.649,5.148,5.507,5.747,6.016,6.236,6.515,6.904,7.303,7.543,7.792,8.052,8.431,8.72,9.01,9.279,9.588,9.967,10.366,10.656,10.905,11.125,11.394,11.703,12.093,12.382,12.661,12.971,13.25,13.539,13.819,14.208,14.477,14.786,15.106,15.365,15.744,16.024,16.323,16.812,17.281,17.67,17.969,18.249,18.528,18.917,19.206,19.595,19.975,20.294,20.553,20.893,21.322,21.601,21.9,22.12,22.569,22.958,23.247,23.527,23.906],"snare":[0.01,0.359,0.738,1.317,1.606,1.896,2.185,2.474,2.854,3.143,3.432,4.011,4.39,4.779,5.158,5.448,5.737,6.316,6.705,7.473,8.241,8.62,9.01,9.399,9.778,10.067,10.356,10.676,10.935,11.314,11.604,11.893,12.472,12.851,13.14,13.619,13.908,14.198,14.677,14.966,15.205,15.535,15.934,16.313,16.702,17.081,17.47,18.049,18.428,18.688,19.007,19.386,19.775,20.064,20.354,20.743,21.122,21.361,22.08,22.469,22.868,23.237,23.527,23.816],"hat":[0.06,0.349,0.539,0.828,1.117,1.307,1.507,1.696,1.886,2.175,2.464,2.654,2.854,3.143,3.432,3.622,3.911,4.2,4.39,4.59,4.769,4.969,5.158,5.348,5.547,5.737,5.927,6.116,6.316,6.505,6.695,6.984,7.273,7.473,7.852,8.042,8.241,8.431,8.62,8.81,9.01,9.588,9.778,10.067,10.356,10.935,11.125,11.314,11.514,11.703,11.893,12.083,12.482,12.661,12.851,13.05,13.24,13.529,13.819,14.008,14.208,14.387,14.587,14.776,14.966,15.166,15.734,15.924,16.123,16.313,16.512,16.742,17.081,17.281,17.47,17.66,17.949,18.139,18.338,18.528,19.007,19.196,19.396,19.585,19.775,19.975,20.154,20.354,20.543,20.733,20.932,21.122,21.322,21.89,22.08,22.279,22.469,22.659,22.858,23.237,23.437,23.616,23.816],"riff":[0.01,0.349,0.738,1.317,1.606,1.896,2.474,2.854,3.143,3.432,4.011,4.39,4.779,5.158,5.448,5.737,6.316,6.705,6.984,7.473,7.852,8.231,8.62,9.01,9.399,9.778,10.067,10.356,10.935,11.314,11.604,11.893,12.472,12.851,13.14,13.619,13.918,14.198,14.587,14.966,15.934,16.313,16.792,17.081,17.47,18.039,18.428,19.007,19.386,19.775,20.064,20.354,20.733,21.122,21.361,22.08,22.379,22.659,23.237,23.527,23.816]};
const shots=[{"t":0,"id":"weightlessness","name":"Невесомость"},{"t":4.35,"id":"eye","name":"Глаз"},{"t":8.052,"id":"rupture","name":"Разрыв"},{"t":11.125,"id":"labyrinth","name":"Лабиринт"},{"t":14.208,"id":"tunnel","name":"Падение"},{"t":17.281,"id":"face","name":"Лицо"},{"t":20.893,"id":"vortex","name":"Коллапс"}];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function hit(list,t,decay=.14){
 let lo=0,hi=list.length;
 while(lo<hi){const m=(lo+hi)>>1;if(list[m]<=t)lo=m+1;else hi=m;}
 const last=list[lo-1]??-100,next=list[lo]??100,age=t-last;
 const fall=Math.exp(-Math.max(0,age)/decay);
 const attack=1-smooth((next-t)/.025);
 return {v:Math.max(fall,attack),sign:(attack>fall?lo:lo-1)%2===0?1:-1,age};
}
function feature(t){
 const k=hit(lanes.kick,t,.115),s=hit(lanes.snare,t,.105),h=hit(lanes.hat,t,.055),r=hit(lanes.riff,t,.19);
 return {k:k.v,s:s.v,h:h.v,r:r.v,ks:k.sign,ss:s.sign,rs:r.sign,heavy:smooth((t-7.75)/.302),drop:t>=8.052?Math.exp(-(t-8.052)/.48):0};
}
function groupMotion(id,g,t,f){
 const x=g.x-W/2,y=g.y-H/2,rx=x/(W/2),ry=y/(H/2),r=Math.hypot(rx,ry),sign=g.id%2?1:-1;
 const k=f.k,s=f.s,rr=f.r,a=f.heavy,quiet=.28+.72*a;
 let dx=0,dy=0,sx=1,sy=1,rot=0;
 switch(id){
 case "weightlessness":{const core=1-clamp(r);dx=9*Math.sin(t*.85+ry)*core+3*f.rs*rr*rx;dy=-13*Math.sin(t*1.1)*core+8*k*ry;sx=1-.04*k*core;sy=1-.08*k*core;break;}
 case "eye":{const iris=Math.exp(-r*r*5);dx=14*Math.sin(t*1.6)*iris+rx*11*k;dy=3*Math.sin(t*2)*iris+ry*8*k;sx=1-.08*k*iris;sy=1-.11*k*iris;break;}
 case "rupture":{const exp=78*f.drop+34*s-23*k;dx=rx*exp+sign*f.ss*s*18+f.rs*rr*rx*15;dy=ry*exp+sign*k*12;rot=sign*(.09*s+.13*f.drop);sx=1-.10*k+.09*f.drop;sy=1-.13*k+.12*f.drop;break;}
 case "labyrinth":{dx=sign*f.ss*31*s+rx*18*rr;dy=-24*k*(.35+Math.abs(ry))+sign*f.rs*17*rr;rot=sign*.04*s;sx=1+.09*s;sy=1-.16*k;break;}
 case "face":{const row=Math.floor(g.y/90),dir=row%2?1:-1;dx=dir*(28*s*f.ss+19*rr*f.rs)*(1-.3*Math.abs(rx));dy=ry*(18*s-25*k);sx=1-.10*k;sy=1-.08*k;rot=dir*.026*s;break;}
 case "vortex":{const force=-52*k+65*s;dx=rx*force-ry*f.rs*rr*21;dy=ry*force+rx*f.rs*rr*21;rot=sign*.10*s;sx=1-.15*k+.08*s;sy=sx;break;}
 default:dx=rx*10*k;dy=ry*10*k;
 }
 return {dx:dx*quiet,dy:dy*quiet,sx:1+(sx-1)*quiet,sy:1+(sy-1)*quiet,rot:rot*quiet};
}
function shotIndex(t){let i=0;while(i+1<shots.length&&t>=shots[i+1].t)i++;return i;}
function travel(t){let v=Math.max(0,t-14.208)*.92;for(const x of lanes.kick){if(x>=14.208&&x<t)v+=.23*(1-Math.exp(-(t-x)/.12));}return v;}
const $=id=>document.getElementById(id);
const canvas=$('stage'),ctx=canvas.getContext('2d',{alpha:false});
const audio=new Audio(new URL('../Shatter the Silence (1).mp3',import.meta.url));audio.preload='auto';
const art=new Map();let ready=false,ended=false,rendered=-1,frameCost=0;
async function load(id){
 const res=await fetch(new URL(`../groove-art/${id}.json`,import.meta.url));if(!res.ok)throw Error(id+' / HTTP '+res.status);
 const a=await res.json();
 if(id==='tunnel'){a.paths=a.paths.map(d=>new Path2D(d));}
 else a.groups=a.groups.map(([id,x,y,main,fine])=>({id,x:x*W,y:y*H,main:new Path2D(main),fine:new Path2D(fine)}));
 art.set(id,a);
}
function resize(){const box=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5),w=Math.max(1,Math.round(box.width*dpr)),h=Math.max(1,Math.round(box.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}}
function base(){const s=Math.min(canvas.width/W,canvas.height/H);ctx.setTransform(s,0,0,s,(canvas.width-W*s)/2,(canvas.height-H*s)/2);}
function camera(id,t,f,extra=0){
 const a=f.heavy,amp=.22+.78*a,k=f.k,s=f.s,r=f.r;
 let zoom=1.045+amp*(.075*k+.035*s),x=amp*(f.ss*s*9+f.rs*r*5),y=amp*(k*11-6*s),roll=amp*(.022*f.ss*s+.012*f.rs*r);
 if(id==='rupture'){zoom+=.20*f.drop;x*=1.6;roll*=1.7;}
 if(id==='vortex')zoom+=.05*s-.07*k;
 if(id==='weightlessness'){x+=4*Math.sin(t*.6);y+=5*Math.cos(t*.8);}
 ctx.translate(W/2+x,H/2+y);ctx.rotate(roll);ctx.scale(zoom+extra,zoom+extra);ctx.translate(-W/2,-H/2);
}
function paintArt(id,t,f,opacity=1,extra=0){
 const a=art.get(id);if(!a||opacity<=.001)return;
 ctx.save();ctx.globalAlpha=opacity;camera(id,t,f,extra);
 const scaleX=W/a.w,scaleY=H/a.h;
 for(const g of a.groups){
 const m=groupMotion(id,g,t,f);
 ctx.save();ctx.translate(g.x+m.dx,g.y+m.dy);ctx.rotate(m.rot);ctx.scale(m.sx,m.sy);ctx.translate(-g.x,-g.y);ctx.scale(scaleX,scaleY);
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle='#eee';ctx.lineWidth=(.63+.20*f.k)/scaleX;ctx.globalAlpha=opacity;
 ctx.stroke(g.main);
 ctx.strokeStyle='#b9b9b9';ctx.lineWidth=(.52+.08*f.h)/scaleX;ctx.globalAlpha=opacity*(.77+.13*f.h);ctx.stroke(g.fine);
 ctx.restore();
 }
 ctx.restore();
}
function ringClip(r0,r1){ctx.beginPath();ctx.arc(W/2,H/2,r1,0,Math.PI*2);ctx.arc(W/2,H/2,r0,0,Math.PI*2,true);ctx.clip('evenodd');}
function engrave(a,alpha){ctx.globalAlpha*=alpha;ctx.fillStyle='#777';ctx.fill(a.paths[0],'evenodd');ctx.fillStyle='#eee';ctx.fill(a.paths[1],'evenodd');}
function paintTunnel(t,f,opacity=1,extra=0){
 const a=art.get('tunnel');if(!a||opacity<=.001)return;
 const phase=((travel(t)%1)+1)%1,bank=.08*Math.sin((t-14.208)*2.1)+.07*f.ss*f.s;
 ctx.save();ctx.globalAlpha=opacity;ctx.translate(W/2+f.rs*f.r*12,H/2+f.k*9);ctx.rotate(bank);ctx.scale(1+extra+.09*f.k,1+extra+.09*f.k);ctx.translate(-W/2,-H/2);
 ctx.save();ctx.translate(W/2,H/2);ctx.scale(.28,.28);ctx.translate(-W/2,-H/2);engrave(a,.9);ctx.restore();
 for(let i=0;i<8;i++){const depth=i-3+phase,sc=Math.pow(1.86,depth);if(sc*225<8||sc*110>500)continue;const fade=smooth((sc*225-8)/28)*(1-smooth((sc*110-390)/110));if(fade<=.005)continue;
 ctx.save();ctx.translate(W/2,H/2);ctx.rotate(depth*.065+f.ss*f.s*.05);ctx.scale(sc,sc*(1-.09*f.k));ctx.translate(-W/2,-H/2);ringClip(110,225);engrave(a,fade);ctx.restore();}
 ctx.restore();
}
function drawShot(id,t,f,a=1,z=0){if(id==='tunnel')paintTunnel(t,f,a,z);else paintArt(id,t,f,a,z);}
function render(t){
 resize();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);base();
 t=clamp(t,0,DURATION);const f=feature(t),i=shotIndex(t),s=shots[i],age=t-s.t;
 if(i>0&&i!==2&&age<.24){
 const u=smooth(age/.24);drawShot(shots[i-1].id,t,f,1-u,-.12*u);drawShot(s.id,t,f,u,.13*(1-u));
 }else drawShot(s.id,t,f,1,i===2?.18*Math.exp(-age/.20):0);
 $('shot').textContent=String(i+1).padStart(2,'0')+' / '+s.name;
 $('seek').value=t;
 $('time').textContent=(START+t).toFixed(2)+' s';
 $('beat').textContent=(f.k>.6?'KICK  ':'')+(f.s>.6?'SNARE  ':'')+(f.r>.6?'RIFF  ':'')+(f.h>.6?'HAT':'');
 for(const b of document.querySelectorAll('[data-t]'))b.classList.toggle('active',Number(b.dataset.t)===s.t);
}
async function play(){if(!ready)return;try{if(ended||audio.currentTime<START||audio.currentTime>=START+DURATION){audio.currentTime=START;ended=false;}if(audio.paused)await audio.play();else audio.pause();}catch(e){$('status').textContent=e.message;}}
function seek(t){ended=false;audio.currentTime=START+clamp(t,0,DURATION);render(clamp(t,0,DURATION));rendered=performance.now();}
$('play').onclick=play;$('drop').onclick=()=>{seek(7.5);if(audio.paused)play();};
$('restart').onclick=()=>seek(0);$('seek').oninput=e=>seek(Number(e.target.value));
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else $('screen').requestFullscreen?.();};
audio.onplay=()=>$('play').textContent='Ⅱ Пауза';audio.onpause=()=>$('play').textContent='▶ Старт';
for(const s of shots){const b=document.createElement('button');b.textContent=s.name;b.dataset.t=s.t;b.onclick=()=>seek(s.t);$('shots').append(b);}
window.addEventListener('resize',()=>{if(ready)render(clamp(audio.currentTime-START,0,DURATION));});
function tick(now){if(ready&&!audio.paused&&now-rendered>28){if(audio.currentTime>=START+DURATION){audio.pause();audio.currentTime=START+DURATION;ended=true;render(DURATION);}
 else{const start=performance.now();render(Math.max(0,audio.currentTime-START));frameCost=.9*frameCost+.1*(performance.now()-start);rendered=now;}}requestAnimationFrame(tick);}
async function init(){
 try{await Promise.all([...new Set(shots.map(s=>s.id))].map(load));if(audio.readyState<1)await new Promise((ok,bad)=>{audio.addEventListener('loadedmetadata',ok,{once:true});audio.addEventListener('error',()=>bad(Error('MP3 не загрузился')),{once:true});if(audio.readyState>=1)ok();});if(audio.duration<START+DURATION)throw Error('Аудиофайл короче тестового фрагмента');audio.currentTime=START;ready=true;$('play').disabled=false;$('drop').disabled=false;$('status').textContent='Готово · 24 секунды · 7 сцен · четыре дорожки акцентов';render(0);requestAnimationFrame(tick);}
 catch(e){$('status').textContent='Ошибка: '+e.message;}
}
window.grooveRender=render;window.grooveAudio=audio;window.grooveFeature=feature;init();
