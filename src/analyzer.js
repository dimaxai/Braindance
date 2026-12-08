import {musicalEvents} from './events.js';
import {detectDrops} from './drops.js';
/** Offline analysis: FFT band energy, spectral flux, tempo and section novelty. */
export function fft(real,imag){
 const n=real.length;
 for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[real[i],real[j]]=[real[j],real[i]];[imag[i],imag[j]]=[imag[j],imag[i]];}}
 for(let len=2;len<=n;len*=2){for(let j=0;j<len/2;j++){const a=-2*Math.PI*j/len,c=Math.cos(a),s=Math.sin(a);for(let i=j;i<n;i+=len){const k=i+len/2,r=real[k]*c-imag[k]*s,v=real[k]*s+imag[k]*c;real[k]=real[i]-r;imag[k]=imag[i]-v;real[i]+=r;imag[i]+=v;}}}
}
export async function analyze(buffer,progress=()=>{}){
 const rate=buffer.sampleRate,n=1024,hop=Math.round(rate*.03),channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
 const frames=[],wave=[],prev=new Float32Array(n/2),r=new Float32Array(n),im=new Float32Array(n);
 const window=Float32Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(n-1)));
 const edges=[0,150,400,1000,2500,6000,12000,24000];
 for(let pos=0;pos<buffer.length;pos+=hop){
  let peak=0;for(let i=0;i<hop&&pos+i<buffer.length;i++)peak=Math.max(peak,Math.abs(channels[0][pos+i]));wave.push(peak);
  for(let i=0;i<n;i++){let x=0;for(const c of channels)x+=c[pos+i]||0;r[i]=x/channels.length*window[i];im[i]=0;}
  fft(r,im);const bands=Array(7).fill(0);let flux=0;
  for(let k=1;k<n/2;k++){const m=Math.log1p(Math.hypot(r[k],im[k]));flux+=Math.max(0,m-prev[k]);prev[k]=m;const hz=k*rate/n;let b=0;while(b<6&&hz>=edges[b+1])b++;bands[b]+=m*m;}
  frames.push({time:pos/rate,flux,bands:bands.map(x=>Math.log1p(x)),energy:peak});
  if(frames.length%128===0){progress(pos/buffer.length);await new Promise(r=>setTimeout(r,0));}
 }
 const dt=hop/rate,beats=[];let last=-1;
 for(let i=8;i<frames.length-1;i++){const f=frames[i],avg=frames.slice(i-8,i).reduce((s,x)=>s+x.flux,0)/8;if(f.flux>avg*1.45+1&&f.flux>=frames[i+1].flux&&f.flux>=frames[i-1].flux&&f.time-last>.19){beats.push(f.time);last=f.time;}}
 let best=0,bpm=0;const flux=frames.map(f=>f.flux),mean=flux.reduce((a,b)=>a+b,0)/Math.max(1,flux.length);
 for(let lag=Math.round(60/180/dt);lag<=Math.round(60/65/dt);lag++){let score=0;for(let i=lag;i<flux.length;i++)score+=(flux[i]-mean)*(flux[i-lag]-mean);score/=Math.max(1,flux.length-lag);if(score>best){best=score;bpm=Math.round(60/(lag*dt));}}
 const span=Math.round(1.2/dt),prefix=[Array(8).fill(0)];
 for(const f of frames)prefix.push(prefix.at(-1).map((v,j)=>v+(j===7?f.energy*5:f.bands[j])));
 const novelty=[];
 for(let i=span;i<frames.length-span;i++){const a=prefix[i-span],b=prefix[i],c=prefix[i+span];const d=b.map((v,j)=>(c[j]-2*v+a[j])/span);novelty.push({time:frames[i].time,score:Math.hypot(...d),delta:d[7]});}
 const sorted=novelty.map(x=>x.score).sort((a,b)=>a-b),threshold=Math.max(.35,(sorted[Math.floor(sorted.length*.78)]||0));
 const markers=[{time:0,label:'Начало',scene:0}];
 for(const p of [...novelty].sort((a,b)=>b.score-a.score)){if(p.score<threshold||p.time<5||buffer.duration-p.time<3||markers.some(m=>Math.abs(m.time-p.time)<4.2))continue;const near=beats.reduce((best,t)=>Math.abs(t-p.time)<Math.abs(best-p.time)?t:best,p.time+1);markers.push({time:Math.abs(near-p.time)<.35?near:p.time,label:p.delta>.4?'Рост энергии':p.delta<-.4?'Затишье':'Смена тембра'});}
 for(const d of detectDrops(frames,dt,beats)){if(d.time<4||d.time>buffer.duration-2)continue;for(let i=markers.length-1;i>0;i--)if(Math.abs(markers[i].time-d.time)<4)markers.splice(i,1);markers.push({time:d.time,label:'Дроп',score:d.score});}
 markers.sort((a,b)=>a.time-b.time);markers.forEach((m,i)=>m.scene=i%5);progress(1);
 return {duration:buffer.duration,bpm,beats,markers,wave,events:musicalEvents(frames,dt,beats,bpm)};
}