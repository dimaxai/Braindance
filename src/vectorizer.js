/** Raster line-art tracing. Threshold, thin to one-pixel strokes, trace graph edges. */
export async function vectorize(file,{threshold=128,invert=false}={}){
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1,640/Math.max(bitmap.width,bitmap.height));
 const w=Math.max(1,Math.round(bitmap.width*scale)),h=Math.max(1,Math.round(bitmap.height*scale));
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,w,h);bitmap.close();
 const rgba=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h);
 for(let i=0;i<mask.length;i++){const j=i*4,l=.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2];mask[i]=rgba[j+3]>64&&(invert?l<threshold:l>threshold)?1:0;}
 // Zhang-Suen thinning preserves stroke connectivity.
 const offsets=[-w,-w+1,1,w+1,w,w-1,-1,-w-1];
 for(let iteration=0;iteration<40;iteration++){
  let changed=false;
  for(let phase=0;phase<2;phase++){
   const remove=[];
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;if(!mask[i])continue;
    const p=offsets.map(o=>mask[i+o]),count=p.reduce((a,b)=>a+b,0);
    if(count<2||count>6)continue;
    let transitions=0;for(let k=0;k<8;k++)if(!p[k]&&p[(k+1)%8])transitions++;
    if(transitions!==1)continue;
    if(phase===0?(p[0]*p[2]*p[4]||p[2]*p[4]*p[6]):(p[0]*p[2]*p[6]||p[0]*p[4]*p[6]))continue;
    remove.push(i);
   }
   for(const i of remove)mask[i]=0;if(remove.length)changed=true;
  }
  if(!changed)break;
  if(iteration%4===0)await new Promise(r=>setTimeout(r,0));
 }
 const neighbors=i=>{
  const x=i%w,y=Math.floor(i/w),out=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;
   const j=yy*w+xx;if(!mask[j])continue;
   if(dx&&dy&&(mask[y*w+xx]||mask[yy*w+x]))continue;
   out.push(j);
  }return out;
 };
 const visited=new Set(),paths=[],key=(a,b)=>Math.min(a,b)*mask.length+Math.max(a,b);
 function trace(start,next){
  const points=[start];let a=start,b=next;
  while(!visited.has(key(a,b))){
   visited.add(key(a,b));points.push(b);
   const ns=neighbors(b);if(ns.length!==2)break;
   const c=ns.find(x=>x!==a);a=b;b=c;
  }
  if(points.length>=4)paths.push(points);
 }
 for(let i=0;i<mask.length;i++)if(mask[i]){const ns=neighbors(i);if(ns.length!==2)for(const j of ns)trace(i,j);}
 for(let i=0;i<mask.length;i++)if(mask[i])for(const j of neighbors(i))trace(i,j);
 const size=Math.max(w,h);
 const lines=paths.sort((a,b)=>b.length-a.length).slice(0,700).map(p=>p.map(i=>[.5+(i%w-w/2)/size,.5+(Math.floor(i/w)-h/2)/size]));
 if(!lines.length)throw Error('Контуры не найдены. Проверь полярность и порог.');
 return lines;
}
