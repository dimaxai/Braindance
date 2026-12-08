const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function choreograph(map,t,base,amount){
 if(!map||!amount)return base;
 const markers=map.markers.filter(m=>m.time>0);
 const next=markers.find(m=>m.time>t),prev=markers.filter(m=>m.time<=t).at(-1);
 const lead=next? smooth(1-(next.time-t)/1.5):0;
 const age=prev?t-prev.time:Infinity;
 const hit=age<2.4?Math.exp(-age*2.2):0;
 const turn=age<2.4?Math.sin(Math.PI*clamp(age/2.4)):0;
 const direction=prev&&markers.indexOf(prev)%2===0?1:-1;
 const quiet=prev?.label==='Затишье';
 return {...base,zoom:base.zoom+amount*(.42*lead+(quiet?-.08:1.0)*hit),roll:base.roll+amount*(.12*lead+direction*.85*turn*(quiet?.25:1)),x:base.x+amount*.08*turn*direction};
}
