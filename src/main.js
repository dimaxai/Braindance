import {mountStoryboard} from './storyboard.js';
import {vectorize} from './vectorizer.js';
import {morphPaths} from './morph.js';
import {analyze} from './analyzer.js';
import {stateAt,mountTimeline} from './timeline.js';
import {AudioEngine} from './audio.js';
import {sceneNames,sceneGenerators} from './scenes.js';
import {Renderer} from './renderer.js';
import {Director} from './director.js';
import {portalAt} from './portal.js';
import {choreograph} from './music-director.js';
import {eye,camera,transform} from './semantic.js';
sceneNames.push('Глаз / смысловая анимация');sceneGenerators.push(eye);
const $=s=>document.querySelector(s);
const audio=new Audio();
const engine=new AudioEngine(audio);
const director=new Director(sceneNames.length);
const renderer=new Renderer($('#stage'));
let url,previous=performance.now(),map=null,loadId=0;
const cameraControl=document.createElement('label');cameraControl.innerHTML='Камера <input id="camera" type="range" min="0" max="1" step=".05" value=".65">';document.querySelector('main section').append(cameraControl);
const timeline=document.createElement('section');timeline.style.display='block';document.querySelector('main').append(timeline);
sceneNames.forEach((name,i)=>$('#scene').add(new Option(name,i)));
const library=document.createElement('section');
library.innerHTML='<label>Импорт рисунка <input type="file" id="art" accept="image/png,image/jpeg,image/webp,image/svg+xml" multiple></label><label><input type="checkbox" id="invert"> Чёрные линии на белом</label><label>Порог <input id="threshold" type="range" min="30" max="230" value="128"></label><p id="artStatus">Белые линии на чёрном фоне. Импортированные сцены доступны в раскадровке.</p>';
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
const story=document.createElement('section');story.style.display='block';document.querySelector('main').append(story);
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
$('#file').onchange=async()=>{
  const file=$('#file').files[0];if(!file)return;
  audio.pause();if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(file);audio.src=url;
  director.lastChange=0;director.beats=0;engine.lastBeat=-1;engine.previousBass=0;
  const id=++loadId;map=null;timeline.replaceChildren();$('#play').disabled=true;$('#status').textContent='Анализ музыки…';
  let decoder;
  try {decoder=new AudioContext();const buffer=await decoder.decodeAudioData(await file.arrayBuffer());const result=await analyze(buffer,p=>{if(id===loadId)$('#status').textContent='Анализ: '+Math.round(p*100)+'%';});if(id!==loadId)return;map=result;map.markers.forEach((m,i)=>m.scene=i%6);mountTimeline(timeline,map,audio,sceneNames);$('#status').textContent='Музыкальная карта готова';}catch(e){if(id===loadId)$('#status').textContent='Анализ не удался: '+e.message;}finally{if(decoder)await decoder.close();if(id===loadId){$('#play').disabled=false;$('#play').textContent='▶ Старт';}}
};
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
  const f=engine.update(+$('#sens').value),t=audio.currentTime;
  if(map&&director.auto)Object.assign(director,stateAt(map.markers,t));else director.update(f,t,dt);
  const a=sceneGenerators[director.current](t,f);
  const b=director.current===director.next?a:sceneGenerators[director.next](t,f);
  const normal=a===b||director.mix>=1?b:morphPaths(a,b,director.mix);
  const p=map&&director.auto&&+$('#camera').value>0?portalAt(map.markers,t,f,eye,sceneGenerators):null;
  const base=transform(normal,choreograph(director.auto?map:null,t,camera(t,f,+$('#camera').value),+$('#camera').value));
  const lines=p?(p.mix<1?morphPaths(base,transform(p.lines,p.camera),p.mix):transform(p.lines,p.camera)):base;
  renderer.draw(lines,f,t,+$('#ink').value);
  $('#scene').value=director.next;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);