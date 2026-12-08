import {analyze} from './analyzer.js';
import {stateAt,mountTimeline} from './timeline.js';
import {AudioEngine} from './audio.js';
import {sceneNames,sceneGenerators} from './scenes.js';
import {normalize,interpolate} from './morph.js';
import {Renderer} from './renderer.js';
import {Director} from './director.js';
const $=s=>document.querySelector(s);
const audio=new Audio();
const engine=new AudioEngine(audio);
const director=new Director(sceneNames.length);
const renderer=new Renderer($('#stage'));
let url,previous=performance.now(),map=null,loadId=0;
const timeline=document.createElement('section');timeline.style.display='block';document.querySelector('main').append(timeline);
sceneNames.forEach((name,i)=>$('#scene').add(new Option(name,i)));
$('#file').onchange=async()=>{
  const file=$('#file').files[0];if(!file)return;
  audio.pause();if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(file);audio.src=url;
  director.lastChange=0;director.beats=0;engine.lastBeat=-1;engine.previousBass=0;
  const id=++loadId;map=null;timeline.replaceChildren();$('#play').disabled=true;$('#status').textContent='Анализ музыки…';
  let decoder;
  try {decoder=new AudioContext();const buffer=await decoder.decodeAudioData(await file.arrayBuffer());const result=await analyze(buffer,p=>{if(id===loadId)$('#status').textContent='Анализ: '+Math.round(p*100)+'%';});if(id!==loadId)return;map=result;mountTimeline(timeline,map,audio,sceneNames);$('#status').textContent='Музыкальная карта готова';}catch(e){if(id===loadId)$('#status').textContent='Анализ не удался: '+e.message;}finally{if(decoder)await decoder.close();if(id===loadId){$('#play').disabled=false;$('#play').textContent='▶ Старт';}}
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
  const a=normalize(sceneGenerators[director.current](t,f));
  const b=director.current===director.next?a:normalize(sceneGenerators[director.next](t,f));
  renderer.draw(interpolate(a,b,director.mix),f,t,+$('#ink').value);
  $('#scene').value=director.next;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);