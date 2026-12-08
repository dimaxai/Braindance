// Explicit eye -> tunnel shot. The tunnel remains a full timeline scene.
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
export function portalAt(markers,t,f,eye,sceneGenerators){
 const m=markers.find((m,i)=>m.scene===5&&markers[i-1]?.scene===9&&t>=m.time-1.45&&t<m.time);
 if(!m)return null;
 const d=t-m.time,u=smooth((d+1.45)/1.45),zoom=Math.exp(u*Math.log(9.8)),roll=.10*u;
 const x=.065*Math.sin(t*.83),y=.025*Math.sin(t*1.3);
 const focus={zoom,roll,x:-(x*Math.cos(roll)-y*Math.sin(roll))*zoom*u,y:-(x*Math.sin(roll)+y*Math.cos(roll))*zoom*u};
 const mix=smooth((d+1.45)/.28);
 const tunnelMix=smooth((d+.32)/.32);
 return {lines:eye(t,{...f,portalFocus:true}),camera:focus,mix,tunnelMix};
}
