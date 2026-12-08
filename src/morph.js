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