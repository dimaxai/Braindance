// Pupil focus, radial perspective tunnel, and destination reveal.
import {tunnel} from './scenes.js';
export function portalAt(markers,t,f,eye,sceneGenerators){
 const m=markers.find(m=>m.label==='Дроп'&&t>=m.time-1.6&&t<m.time+1.15);
 if(!m)return null;
 const d=t-m.time,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 if(d<-.12){
 const u=smooth((d+1.6)/1.48),zoom=Math.exp(u*Math.log(15)),roll=.20*u;
 const x=.065*Math.sin(t*.83),y=.025*Math.sin(t*1.3);
 return {lines:eye(t,{...f,portalFocus:true}),camera:{zoom,roll,x:-(x*Math.cos(roll)-y*Math.sin(roll))*zoom*u,y:-(x*Math.sin(roll)+y*Math.cos(roll))*zoom*u},mix:smooth((d+1.6)/.45)};
 }
 if(d<.48)return {lines:tunnel(t*1.7,f),camera:{zoom:1.1+.4*(f.kick||0),roll:d*1.7,x:0,y:0},mix:1};
 const u=smooth((d-.48)/.67);return {lines:sceneGenerators[m.scene](t,f),camera:{zoom:.35+.65*u,roll:.32*(1-u),x:0,y:0},mix:1};
}
