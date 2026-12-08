import {mountStoryboard} from './storyboard.js';
import {vectorize} from './vectorizer.js';
import {morphPaths} from './morph.js';
import {analyze} from './analyzer.js';
import {stateAt,mountTimeline} from './timeline.js';
import {AudioEngine} from './audio.js';
import {performanceAt,arrange} from './events.js';
import {sceneNames,sceneGenerators,tunnel} from './scenes.js';
import {Renderer} from './renderer.js';
import {Director} from './director.js';
import {portalAt} from './portal.js';
import {choreograph} from './music-director.js';
import {eye,camera,transform} from './semantic.js';
sceneNames.push('Глаз / портал');sceneGenerators.push(eye);
const $=s=>document.querySelector(s);
const audio=new Audio();
const engine=new AudioEngine(audio);
const director=new Director(sceneNames.length);
const renderer=new Renderer($('#stage'));
let url,previous=performance.now(),map=null,loadId=0;

const timeline=document.createElement('section');timeline.className='advanced-panel';document.querySelector('main').append(timeline);
sceneNames.forEach((name,i)=>$('#scene').add(new Option(name,i)));
const library=document.createElement('section');
library.className='advanced-panel';library.innerHTML='<label>Импорт рисунка <input type="file" id="art" accept="image/png,image/jpeg,image/webp,image/svg+xml" multiple></label><label><input type="checkbox" id="invert"> Чёрные линии на белом</label><label>Порог <input id="threshold" type="range" min="30" max="230" value="128"></label><p id="artStatus">Белые линии на чёрном фоне. Импортированные сцены доступны в раскадровке.</p>';
document.querySelector('main').insertBefore(library,timeline);
$('#art').onchange=async()=>{
 const input=$('#art'),files=Array.from(input.files);input.disabled=true;
 try{
  for(const file of files){
   $('#artStatus').textContent='Векторизация: '+file.name;
   const lines=await vectorize(file,{threshold:+$('#threshold').value,invert:$('#invert').checked});
   const index=sceneNames.length;
   sceneNames.push(file.name);sceneGenerators.push(()=>lines);director.count=sceneNames.length;
   $('#scene').add(new Option(file.name,index));
   if(map){const marker=map.markers.filter(m=>m.time<=audio.currentTime).at(-1);if(marker)marker.scene=index;mountTimeline(timeline,map,audio,sceneNames);}
   else{director.auto=false;$('#auto').checked=false;director.current=index;director.next=index;director.mix=1;}
   $('#artStatus').textContent=file.name+' · '+lines.length+' контуров';
  }
 }catch(e){$('#artStatus').textContent=e.message;}finally{input.disabled=false;input.value='';}
};
const story=document.createElement('section');story.className='advanced-panel';document.querySelector('main').append(story);
mountStoryboard(story,{
 getMap:()=>map,
 refresh:()=>{if(map)mountTimeline(timeline,map,audio,sceneNames);},
 register:async(blob,marker,targetMap)=>{
  const lines=await vectorize(blob,{threshold:+$('#threshold').value,invert:false});
  if(map!==targetMap||!map.markers.includes(marker))throw Error('Музыкальная карта изменилась');
  const index=sceneNames.length,name='AI · '+marker.time.toFixed(1)+' s';
  sceneNames.push(name);sceneGenerators.push(()=>lines);director.count=sceneNames.length;
  $('#scene').add(new Option(name,index));marker.scene=index;
 }
});
async function loadTrack(file){
  if(!file)return;
  audio.pause();if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(file);audio.src=url;
  director.lastChange=0;director.beats=0;engine.lastBeat=-1;engine.previousBass=0;
  const id=++loadId;map=null;timeline.replaceChildren();$('#play').disabled=true;$('#status').textContent='Анализ музыки…';
  let decoder;
  try {decoder=new OfflineAudioContext(1,1,44100);const buffer=await decoder.decodeAudioData(await file.arrayBuffer());const result=await analyze(buffer,p=>{if(id===loadId)$('#status').textContent='Анализ: '+Math.round(p*100)+'%';});if(id!==loadId)return;map=arrange(result);director.auto=true;$('#auto').checked=true;mountTimeline(timeline,map,audio,sceneNames);$('#status').textContent=(file.name||'Shatter the Silence')+' · '+map.markers.length+' сцен · '+map.markers.filter(m=>m.label==='Дроп').length+' предполагаемых дропов';}catch(e){if(id===loadId)$('#status').textContent='Анализ не удался: '+e.message;}finally{if(id===loadId){$('#play').disabled=false;$('#play').textContent='▶ Старт';}}
}
$('#file').onchange=()=>loadTrack($('#file').files[0]);
$('#advanced').onclick=()=>document.body.classList.toggle('advanced');
async function demo(){const id=loadId;$('#status').textContent='Загрузка Shatter the Silence…';try{const res=await fetch(new URL('../Shatter the Silence (1).mp3',import.meta.url));if(!res.ok)throw Error('HTTP '+res.status);const blob=await res.blob();if(id===loadId)await loadTrack(new File([blob],'Shatter the Silence.mp3',{type:'audio/mpeg'}));}catch(e){if(id===loadId)$('#status').textContent='Демо не загрузилось: '+e.message;}}
$('#demo').onclick=demo;
demo();
$('#play').onclick=async()=>{
  try{
    await engine.init();
    if(audio.paused)await audio.play();else audio.pause();
    $('#play').textContent=audio.paused?'▶ Продолжить':'Ⅱ Пауза';
  }catch(e){$('#status').textContent=e.message;}
};
audio.onended=()=>$('#play').textContent='▶ Старт';
$('#scene').onchange=e=>{director.auto=false;$('#auto').checked=false;director.select(+e.target.value,audio.currentTime);};
$('#auto').onchange=e=>director.auto=e.target.checked;
function animate(now){
  const dt=Math.min(.05,(now-previous)/1000);previous=now;
  const t=audio.currentTime,f=performanceAt(map,t,engine.update(1.25));
  if(map&&director.auto)Object.assign(director,stateAt(map.markers,t));else director.update(f,t,dt);
  const b=sceneGenerators[director.next](t,f);
  const enteringTunnel=director.next===5&&director.current===9;
  const a=director.mix>=1||enteringTunnel||director.current===director.next?b:sceneGenerators[director.current](t,f);
  const normal=a===b?b:morphPaths(a,b,director.mix);
  const p=map&&director.auto?portalAt(map.markers,t,f,eye,sceneGenerators):null;
  const cam=choreograph(director.auto?map:null,t,camera(t,f,.9),.9);cam.zoom+=.30*f.kick+.16*f.pulse;cam.roll+=.16*f.snare*Math.sin(t*8);const base=transform(normal,cam);
  const tunnelCamera={zoom:1,roll:.13*Math.sin(t*.85),x:0,y:0};
  if(p){
   const focused=transform(p.lines,p.camera),approach=p.mix<1?morphPaths(base,focused,p.mix):focused;
   if(p.tunnelMix>0)renderer.draw(approach,f,t,1.05,{lines:transform(tunnel(t,f),tunnelCamera),mix:p.tunnelMix});
   else renderer.draw(approach,f,t,1.05);
  }else if(director.next===5&&director.mix>=1||enteringTunnel)renderer.draw(transform(normal,tunnelCamera),f,t,1.05);
  else renderer.draw(base,f,t,1.05);
  $('#scene').value=director.next;
  $('#live').textContent=(f.drop>.3?'DROP · ': '')+(f.kick>.4?'KICK · ':'')+(f.snare>.4?'SNARE · ':'')+(f.hat>.4?'HI-HAT · ':'')+(f.melody>.4?'MELODY · ':'')+sceneNames[director.next];
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);