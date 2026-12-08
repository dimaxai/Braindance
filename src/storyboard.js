/** Deterministic narrative draft from musical section markers. */
const motifs=[
 'A lone runner in a vast nocturnal city, architectural perspective and fine window hatching',
 'The same runner approaches a monumental arch, buildings unfold into branching organic geometry',
 'The arch becomes an intricate radial labyrinth, the runner silhouette remains at its center',
 'A surreal face emerges from the labyrinth, its contours become flowing topographic lines',
 'The face dissolves into a deep spiral vortex of precise interwoven ink strokes',
 'The vortex opens onto a quiet horizon, the original runner reappears as a tiny silhouette'
];
export function buildStoryboard(map,concept){
 return map.markers.map((m,i)=>{
  const phase=i/Math.max(1,map.markers.length-1);
  const motif=motifs[Math.round(phase*(motifs.length-1))];
  const mood=m.label==='Рост энергии'?'expanding composition, dense dynamic strokes':m.label==='Затишье'?'sparse calm strokes and negative space':'balanced detailed composition';
  return {marker:m,time:m.time,prompt:[
   'Single cinematic keyframe, no text, no border. Pure black background, thin crisp white ink strokes only. Hand-drawn engraving, intricate coherent contours, no gray fills, no gradients.',
   'Overall narrative: '+concept+'.',
   'Scene: '+motif+'. Musical mood: '+mood+'.',
   'Maintain recurring runner and architectural motifs across frames. Strong readable silhouette, generous black negative space, vectorization-friendly connected linework.'
  ].join(' ')};
 });
}
export function mountStoryboard(root,{getMap,register,refresh}){
 root.innerHTML='<h3>AI Storyboard</h3><label>Концепция <textarea id="storyConcept" rows="3">A runner travels through a surreal city that transforms into a living labyrinth and dissolves into a vortex.</textarea></label><button id="storyBuild">Создать раскадровку</button><label>API proxy URL (необязательно) <input id="storyEndpoint" type="url" placeholder="https://your-server.example/generate"></label><button id="storyAll" disabled>Сгенерировать все через API</button><p id="storyStatus">Сначала загрузи музыку.</p><div id="storyRows"></div>';
 const $=s=>root.querySelector(s),status=$('#storyStatus');let rows=[],map=null,busy=false;
 const valid=()=>map===getMap()&&rows.every(r=>map.markers.includes(r.marker));
 async function attach(row,blob){
  if(!valid())throw Error('Музыкальная карта изменилась. Пересоздай раскадровку.');
  await register(blob,row.marker,map);
  if(!valid())throw Error('Музыкальная карта изменилась.');
  refresh();row.status.textContent='Готово';
 }
 async function generate(row){
  const endpoint=new URL($('#storyEndpoint').value);
  if(endpoint.protocol!=='https:'&&!(endpoint.protocol==='http:'&&['localhost','127.0.0.1'].includes(endpoint.hostname)))throw Error('Нужен HTTPS endpoint.');
  row.status.textContent='Генерация…';
  const response=await fetch(endpoint.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:row.editor.value,time:row.time}),signal:AbortSignal.timeout(180000)});
  if(!response.ok)throw Error('API HTTP '+response.status);
  if(!response.headers.get('content-type')?.startsWith('image/'))throw Error('API должен вернуть изображение.');
  await attach(row,await response.blob());
 }
 async function run(items){
  if(busy)return;busy=true;$('#storyAll').disabled=true;$('#storyBuild').disabled=true;
  try{for(const row of items){if(!valid())throw Error('Пересоздай раскадровку.');await generate(row);}status.textContent='Генерация завершена';}
  catch(e){status.textContent=e.message;}finally{busy=false;$('#storyAll').disabled=false;$('#storyBuild').disabled=false;}
 }
 $('#storyBuild').onclick=()=>{
  map=getMap();if(!map){status.textContent='Сначала загрузи музыку';return;}
  rows=buildStoryboard(map,$('#storyConcept').value);const list=$('#storyRows');list.replaceChildren();
  for(const row of rows){
   const box=document.createElement('article');box.style.cssText='border-top:1px solid #444;padding:12px 0';
   const title=document.createElement('strong');title.textContent=row.time.toFixed(2)+' s · '+row.marker.label;
   const editor=document.createElement('textarea');editor.rows=5;editor.value=row.prompt;editor.style.width='100%';row.editor=editor;
   const copy=document.createElement('button');copy.textContent='Копировать промпт';copy.onclick=async()=>{try{await navigator.clipboard.writeText(editor.value);row.status.textContent='Скопировано';}catch{editor.select();}};
   const file=document.createElement('input');file.type='file';file.accept='image/*';file.onchange=async()=>{if(!file.files[0])return;try{await attach(row,file.files[0]);}catch(e){row.status.textContent=e.message;}};
   const gen=document.createElement('button');gen.textContent='API';gen.onclick=()=>run([row]);
   row.status=document.createElement('p');box.append(title,editor,copy,file,gen,row.status);list.append(box);
  }
  $('#storyAll').disabled=false;status.textContent=rows.length+' ключевых кадров. Можно редактировать промпты, импортировать готовые картинки или использовать свой API.';
 };
}
