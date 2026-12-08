
// A vector-only portal: approach the moving pupil, then emerge in the destination.
export function portalAt(markers,t,f,eye,sceneGenerators){
 const m=markers.find(m=>m.label==='Дроп'&&t>=m.time-2.8&&t<m.time+1.5);
 if(!m)return null;
 const d=t-m.time,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 if(d<0){
 const u=smooth((d+2.8)/2.8),zoom=Math.exp(u*Math.log(28));
 const x=.065*Math.sin(t*.83),y=.025*Math.sin(t*1.3);
 return {lines:eye(t,f),camera:{zoom,roll:.18*u,x:-x*zoom*u,y:-y*zoom*u},mix:smooth((d+2.8)/.45)};
 }
 const u=smooth(d/1.5);
 return {lines:sceneGenerators[m.scene](t,f),camera:{zoom:.08+.92*u,roll:.45*(1-u),x:0,y:0},mix:1};
}
