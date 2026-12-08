// Compare sustained post-onset energy with the preceding breakdown.
export function detectDrops(frames,dt,beats){
 const n=frames.length,p=[[0,0,0]];
 for(const f of frames){const q=p.at(-1);p.push([q[0]+f.energy*f.energy,q[1]+f.bands[0],q[2]+f.flux]);}
 const avg=(a,b,k)=>(p[b][k]-p[a][k])/Math.max(1,b-a);
 const before=Math.round(2/dt),after=Math.round(1.2/dt),c=[];
 for(let i=before;i<n-after;i++){
 const e=avg(i,i+after,0),old=avg(i-before,i,0),bass=avg(i,i+after,1)-avg(i-before,i,1),flux=avg(i,i+after,2)-avg(i-before,i,2);
 const ratio=(e+.003)/(old+.003);
 if(e>.025&&ratio>1.65&&bass>.3&&flux>0)c.push({time:frames[i].time,score:Math.log(ratio)+bass*.5+Math.min(1,flux/20)});
 }
 const out=[];
 for(const x of c.sort((a,b)=>b.score-a.score)){if(out.some(y=>Math.abs(y.time-x.time)<12))continue;const near=beats.reduce((b,t)=>Math.abs(t-x.time)<Math.abs(b-x.time)?t:b,x.time+.5);out.push({...x,time:Math.abs(near-x.time)<.3?near:x.time});}
 return out.sort((a,b)=>a.time-b.time);
}
