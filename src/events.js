// Frequency-based event estimates, not isolated instrument stems.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function musicalEvents(frames,dt,beats,bpm){
 const lanes={kick:[],snare:[],hat:[],bass:[],melody:[]};
 const recent=Array(7).fill(0), last={};
 for(let i=1;i<frames.length;i++){
 const a=frames[i],b=frames[i-1],d=a.bands.map((v,j)=>Math.max(0,v-b.bands[j]));
 const values={kick:d[0]+.5*d[1],snare:.35*d[1]+d[3]+d[4],hat:d[5]+d[6],bass:.6*d[0]+d[1],melody:d[2]+d[3]};
 for(const [k,v] of Object.entries(values)){
 const avg=recent[Object.keys(values).indexOf(k)],j=Object.keys(values).indexOf(k);
 if(i>10&&v>Math.max(.22,avg*2.7)&&a.time-(last[k]??-10)>(k==='hat'?.10:.17)){lanes[k].push({time:a.time,strength:clamp(v/(avg+.25)/5)});last[k]=a.time;}
 recent[j]=avg*.94+v*.06;
 }
 }
 // Estimate beat phase from onset votes at the estimated period.
 const grid=[];if(bpm>0&&beats.length){const period=60/bpm,bins=Array(32).fill(0);for(const t of beats)bins[Math.floor((t%period)/period*32)%32]++;const phase=(bins.indexOf(Math.max(...bins))+.5)/32*period;for(let t=phase;t<frames.at(-1).time;t+=period)grid.push(t);}
 return {lanes,grid};
}
function ageAt(list,t){let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if((list[m].time??list[m])<=t)lo=m+1;else hi=m;}return lo? t-(list[lo-1].time??list[lo-1]):Infinity;}
export function performanceAt(map,t,f){
 const lanes=map?.events?.lanes||{},p=(k,tau)=>Math.exp(-ageAt(lanes[k]||[],t)/tau);
 const beat=Math.exp(-ageAt(map?.events?.grid||[],t)/.16);
 const drop=Math.exp(-ageAt(map?.markers?.filter(m=>m.label==='Дроп')||[],t)/.72);
 return {...f,kick:p('kick',.16),snare:p('snare',.13),hat:p('hat',.09),bassHit:p('bass',.35),melody:p('melody',.45),pulse:beat,drop};
}
export function arrange(map){
 const drops=map.markers.filter(m=>m.label==='Дроп'), markers=[{time:0,label:'Начало',scene:0}];
 const candidates=map.markers.filter(m=>m.time>0);
 const near=t=>{let best=t;for(const b of map.events.grid){if(Math.abs(b-t)<Math.abs(best-t)||best===t&&Math.abs(b-t)<.22)best=b;}return Math.abs(best-t)<.35?best:t;};
 for(let t=5.5;t<map.duration-1;t+=5.5){if(!candidates.some(m=>Math.abs(m.time-t)<2.2))candidates.push({time:near(t),label:'Музыкальная фраза'});}
 for(const m of [...drops,...candidates.filter(m=>m.label!=='Дроп')]){if(markers.some(x=>Math.abs(x.time-m.time)<2.4))continue;markers.push(m);}
 markers.sort((a,b)=>a.time-b.time);const cycle=[0,5,4,2,3,1,6];markers.forEach((m,i)=>m.scene=cycle[i%cycle.length]);map.markers=markers;return map;
}
