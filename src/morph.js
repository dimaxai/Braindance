/** Arc-length sampling and smooth point-to-point interpolation. */
export function sample(points,n){
  if(points.length<2) return Array.from({length:n},()=>points[0]||[.5,.5]);
  const lengths=[0];
  for(let i=1;i<points.length;i++) lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  const total=lengths.at(-1);
  let segment=1;
  return Array.from({length:n},(_,i)=>{
    const target=total*i/(n-1);
    while(segment<lengths.length-1 && lengths[segment]<target) segment++;
    const k=(target-lengths[segment-1])/(lengths[segment]-lengths[segment-1]||1);
    const a=points[segment-1],b=points[segment];
    return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
  });
}
export function normalize(lines){
  return Array.from({length:96},(_,i)=>sample(lines[i]||[lines[i%lines.length]?.[0]||[.5,.5]],32));
}
export function interpolate(a,b,t){
  const k=t*t*(3-2*t);
  return a.map((line,i)=>line.map((p,j)=>[p[0]+(b[i][j][0]-p[0])*k,p[1]+(b[i][j][1]-p[1])*k]));
}
/** Match nearby stroke centers; collapse unmatched strokes instead of connecting unrelated paths. */
export function morphPaths(a,b,t){
 if(t<=0)return a;if(t>=1)return b;
 const center=l=>l.reduce((s,p)=>[s[0]+p[0]/l.length,s[1]+p[1]/l.length],[0,0]);
 const ac=a.map(center),bc=b.map(center),used=new Set(),pairs=[];
 for(let i=0;i<a.length;i++){
  let best=-1,d=Infinity;
  for(let j=0;j<b.length;j++)if(!used.has(j)){const q=(ac[i][0]-bc[j][0])**2+(ac[i][1]-bc[j][1])**2;if(q<d){d=q;best=j;}}
  if(best>=0){used.add(best);pairs.push([a[i],b[best]]);}else pairs.push([a[i],[ac[i]]]);
 }
 for(let j=0;j<b.length;j++)if(!used.has(j))pairs.push([[bc[j]],b[j]]);
 const k=t*t*(3-2*t);
 return pairs.map(([x,y])=>{const n=Math.min(96,Math.max(12,x.length,y.length)),p=sample(x,n),q=sample(y,n);
 const dist=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2;
 if(dist(p[0],q[n-1])+dist(p[n-1],q[0])<dist(p[0],q[0])+dist(p[n-1],q[n-1]))q.reverse();
 return p.map((v,i)=>[v[0]+(q[i][0]-v[0])*k,v[1]+(q[i][1]-v[1])*k]);});
}
