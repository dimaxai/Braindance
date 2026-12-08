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
 // Integrate a smoothed travel velocity; seeking always reproduces the same geometry.
 const motion=[0];let speed=.8,distance=0;
 for(let i=1;i<frames.length;i++){const f=frames[i];const target=.70+2.3*Math.min(1,f.energy)+.4*Math.min(1,f.flux/18);speed+=Math.min(1,dt*6)*(target-speed);distance+=speed*dt;motion.push(distance);}
 return {lanes,grid,motion,dt};
}
function ageAt(list,t){let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if((list[m].time??list[m])<=t)lo=m+1;else hi=m;}return lo? t-(list[lo-1].time??list[lo-1]):Infinity;}
export function performanceAt(map,t,f){
 const lanes=map?.events?.lanes||{},p=(k,tau)=>Math.exp(-ageAt(lanes[k]||[],t)/tau);
 const beat=Math.exp(-ageAt(map?.events?.grid||[],t)/.16);
 const drop=Math.exp(-ageAt(map?.markers?.filter(m=>m.label==='Дроп')||[],t)/.72);
 const motion=map?.events?.motion||[],dt=map?.events?.dt||.03,idx=Math.max(0,t/dt),i=Math.min(Math.floor(idx),Math.max(0,motion.length-1)),travel=motion.length?(motion[i]+((motion[i+1]??motion[i])-motion[i])*(idx-Math.floor(idx))):t*1.3;
 // Continuous distance boost through drops, not a phase discontinuity.
 const boost=(map?.markers||[]).filter(m=>m.label==='Дроп'&&m.time<=t).reduce((s,m)=>s+1.6*(1-Math.exp(-(t-m.time)/.55)),0);
 return {...f,travel:travel+boost,kick:p('kick',.16),snare:p('snare',.13),hat:p('hat',.09),bassHit:p('bass',.35),melody:p('melody',.45),pulse:beat,drop};
}
export function arrange(map){
 const grid=map.events?.grid||[];
 const near=t=>{let best=t,d=.25;for(const b of grid){const e=Math.abs(b-t);if(e<d){best=b;d=e;}}return best;};
 const drops=map.markers.filter(m=>m.label==='Дроп').map(m=>m.time).filter(t=>t>=4.8&&t<map.duration-1.2).sort((a,b)=>a-b);
 const anchors=[];for(const d of drops)if(!anchors.some(x=>Math.abs(x.time-d)<9))anchors.push({time:d,drop:true});
 if(map.duration>9&&!anchors.some(x=>x.time<17)){const t=near(Math.min(9,map.duration*.64));if(t>=4.2&&t<map.duration-1.2&&!anchors.some(x=>Math.abs(x.time-t)<9))anchors.push({time:t,drop:false});}
 for(let t=34;t<map.duration-5;t+=34){if(!anchors.some(x=>Math.abs(x.time-t)<13))anchors.push({time:near(t),drop:false});}
 anchors.sort((a,b)=>a.time-b.time);
 const sequences=anchors.map(a=>({...a,start:Math.max(.5,a.time-3.5),end:Math.min(map.duration,a.time+4.4)}));
 const markers=[{time:0,label:'Начало',scene:0}];
 for(const p of sequences){markers.push({time:p.start,label:'Глаз / вход',scene:9},{time:p.time,label:p.drop?'Дроп':'Портал / тоннель',scene:5});}
 const rest=map.markers.filter(m=>m.time>1&&m.label!=='Дроп').map(m=>({...m}));
 for(let t=4.5;t<map.duration-1;t+=4.5)rest.push({time:near(t),label:'Музыкальная фраза'});
 for(const p of sequences)if(p.end<map.duration-1)rest.unshift({time:p.end,label:'Выход из тоннеля'});
 const isBlocked=t=>sequences.some(p=>t>p.start-1.3&&t<p.end-.01);
 for(const m of rest){if(m.time>=map.duration-.8||isBlocked(m.time)||markers.some(x=>Math.abs(x.time-m.time)<2.1))continue;markers.push(m);}
 markers.sort((a,b)=>a.time-b.time);
 const cycle=[0,2,6,3,4,7,1,8];let i=0;for(const m of markers)if(m.scene!==9&&m.scene!==5)m.scene=cycle[i++%cycle.length];
 map.markers=markers;return map;
}
