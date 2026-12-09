// Eye geometry from the live Pages build (commit eb06d5e).
// The sole animation addition is the hold-open flag for the end of this edit.
const TAU=Math.PI*2;
const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const ellipse=(x,y,rx,ry)=>curve(80,u=>[x+rx*Math.cos(u*TAU),y+ry*Math.sin(u*TAU)]);
export function eye(t,f){
 const lines=[], blink=Math.pow(Math.max(0,Math.cos(t*TAU/4.7)),100),open=f.portalFocus?1:1-.96*blink;
 const gx=.065*Math.sin(t*.83),gy=.025*Math.sin(t*1.3);
 const lid=(x)=>.19*open*Math.sqrt(Math.max(0,1-((x-.5)/.37)**2));
 for(let k=0;k<12;k++)for(const s of [-1,1])lines.push(curve(100,u=>{const x=.13+.74*u;return [x,.5+s*(lid(x)+k*.006*Math.sin(Math.PI*u))]}));
 const clip=p=>Math.abs(p[1]-.5)<=lid(p[0]);
 const add=p=>{let run=[];for(const q of p){if(clip(q))run.push(q);else{if(run.length>1)lines.push(run);run=[]}}if(run.length>1)lines.push(run)};
 const r=.115+.025*f.bass;
 for(let k=0;k<8;k++)add(ellipse(.5+gx,.5+gy,r+k*.004,r+k*.004));
 for(let k=0;k<100;k++){const a=k*TAU/100;add(curve(12,u=>{const d=r*(.45+.55*u);const b=a+.07*Math.sin(u*8+k);return [.5+gx+d*Math.cos(b),.5+gy+d*Math.sin(b)]}))}
 for(let k=0;k<7;k++)add(ellipse(.5+gx,.5+gy,r*.39+k*.001,r*.39+k*.001));
 for(let k=0;k<24;k++)lines.push(curve(120,u=>{const a=u*TAU;const d=.39+k*.006+.012*Math.sin(a*7+t*.4+k*.2);return [.5+d*Math.cos(a),.5+d*.72*Math.sin(a)]}));
 return lines;
}
export function camera(t,f,amount){
 const roll=amount*(.045*Math.sin(t*.37)+.15*f.bass*Math.sin(t*1.7));
 return {roll,zoom:1+amount*(.09+.07*Math.sin(t*.43)+.13*f.bass),x:amount*.035*Math.sin(t*.53),y:amount*.025*Math.cos(t*.41)};
}
export function transform(lines,c){const co=Math.cos(c.roll),si=Math.sin(c.roll);return lines.map(l=>l.map(([x,y])=>{x=(x-.5)*c.zoom;y=(y-.5)*c.zoom;return [.5+c.x+x*co-y*si,.5+c.y+x*si+y*co]}))}
