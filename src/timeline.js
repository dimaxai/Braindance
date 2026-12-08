/** Editable timeline and deterministic scene selection. */
export function stateAt(markers,time){
 let i=0;while(i+1<markers.length&&markers[i+1].time<=time)i++;
 const m=markers[i],previous=markers[Math.max(0,i-1)];
 return {current:previous.scene,next:m.scene,mix:i===0?1:Math.min(1,Math.max(0,(time-m.time)/.72))};
}
export function mountTimeline(root,map,audio,names){
 const render=()=>{
 root.replaceChildren();
 const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100px;touch-action:manipulation';root.append(canvas);
 const ctx=canvas.getContext('2d');canvas.width=Math.max(320,root.clientWidth);canvas.height=100;
 const w=canvas.width;ctx.fillStyle='#111';ctx.fillRect(0,0,w,100);ctx.strokeStyle='#aaa';ctx.beginPath();
 for(let x=0;x<w;x++){const p=map.wave[Math.floor(x/w*map.wave.length)]||0;ctx.moveTo(x,50-p*43);ctx.lineTo(x,50+p*43);}ctx.stroke();
 ctx.fillStyle='#555';for(const t of map.beats)ctx.fillRect(t/map.duration*w,90,1,8);
 ctx.fillStyle='#e3b777';for(const m of map.markers)ctx.fillRect(m.time/map.duration*w,0,2,100);
 canvas.onclick=e=>{audio.currentTime=Math.max(0,Math.min(map.duration,e.offsetX/canvas.clientWidth*map.duration));};
 const info=document.createElement('p');info.textContent='BPM ≈ '+(map.bpm||'—')+' · '+map.beats.length+' атак · '+map.markers.length+' сцен';root.append(info);
 for(const m of map.markers){
 const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap';
 const time=document.createElement('input');time.type='number';time.min=0;time.max=map.duration;time.step=.1;time.value=m.time.toFixed(2);time.style.width='75px';time.disabled=m===map.markers[0];
 time.onchange=()=>{m.time=Math.min(map.duration-.01,Math.max(.01,Number(time.value)||.01));map.markers.sort((a,b)=>a.time-b.time);render();};
 const label=document.createElement('span');label.textContent=m.label;
 const select=document.createElement('select');names.forEach((n,i)=>select.add(new Option(n,i)));select.value=m.scene;select.onchange=()=>m.scene=+select.value;
 const jump=document.createElement('button');jump.textContent='↗';jump.onclick=()=>audio.currentTime=m.time;
 row.append(time,label,select,jump);
 if(m!==map.markers[0]){const del=document.createElement('button');del.textContent='×';del.onclick=()=>{map.markers=map.markers.filter(x=>x!==m);render();};row.append(del);}
 root.append(row);
 }
 const add=document.createElement('button');add.textContent='+ Ключевой кадр здесь';add.onclick=()=>{if(audio.currentTime<.01)return;map.markers.push({time:audio.currentTime,label:'Вручную',scene:0});map.markers.sort((a,b)=>a.time-b.time);render();};root.append(add);
 const save=document.createElement('button');save.textContent='Экспорт JSON';save.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({duration:map.duration,bpm:map.bpm,beats:map.beats,markers:map.markers,events:map.events},null,2)],{type:'application/json'}));a.download='braindance-timeline.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};root.append(save);
 };render();
}