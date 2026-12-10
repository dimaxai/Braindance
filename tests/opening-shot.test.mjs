import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import { InkRenderer, prepareScore } from '../src/ink.js';
import { OPENING_END, openingCuts, paintOpening, STAMPS, roadReach, TREE_GROUPS, introCamera } from '../src/opening-shot.js';
import { makeCuts } from '../src/film-cuts.js';

const raw = JSON.parse(await readFile(new URL('../film/shatter-score.json', import.meta.url)));
const score = prepareScore({...raw,duration:OPENING_END});
const shots = openingCuts();
const renderer = new InkRenderer(320,240);
const hash = (t,cuts=shots) => createHash('sha256')
  .update(Buffer.from(renderer.frame(new Map(),score,cuts,t).buffer)).digest('hex');
test('the opening markers are onsets in the original score and normal film is unchanged',()=>{
  assert.equal(OPENING_END,30);
  assert.deepEqual(shots.map(s=>s.time),[0,12.06,24.06]);
  for (const shot of shots.slice(1)) assert.ok(raw.lanes[0].some(([ms,v])=>ms===Math.round(shot.time*1000)&&v>140));
  assert.equal(makeCuts(raw,true)[1].id,'runner');
});
test('landing and fall markers do not cut the shared world',()=>{
  const continuous=[shots[0]];
  for(const t of [5.9,6.4,11.9,12.06,12.54,14,18,24.06,24.52,25.15,29.8]){
    const f=hash(t);
    assert.equal(hash(t,continuous),f);
    hash(18.4);
    assert.equal(hash(t),f);
  }
  assert.notEqual(hash(23.8),hash(24.8));
});
test('camera travels from frame one, with visible terrain and a clean handoff before the runner',()=>{
  const f={kick:.4,snap:.3,hat:.2,mid:.5,side:.1};
  const trace=t=>{
    const paths=[];
    paintOpening({t,...f},(p,w)=>{
      assert.ok(p.flat().every(Number.isFinite));
      assert.ok(Number.isFinite(w));
      paths.push(p.length);
    });
    return paths;
  };
  assert.ok(trace(0).length>100);
  assert.notDeepEqual(trace(.23),trace(0));
  assert.ok(introCamera(1,f).z-introCamera(0,f).z>3);
  assert.ok(introCamera(8,f).z>introCamera(6,f).z);
  assert.equal(introCamera(12,f),null);
  assert.equal(introCamera(12.06,f),null);
});

test('each motif is three spaced steps then a tight three-hit burst',()=>{
  for(const [a,b,c,d,e,f] of [STAMPS.slice(0,6),STAMPS.slice(6)]){
    assert.ok(b-a>.46 && c-b>.46);
    assert.ok(e-d>.16 && e-d<.23 && f-e>.16 && f-e<.23);
  }
  assert.equal(roadReach(6.0),0);
  assert.ok(roadReach(6.12)>.15);
  assert.equal(roadReach(9.20),1);
});

test('tree landings follow spaced triplets then fast hits in the source score',()=>{
  const bass=new Set(raw.lanes[0].filter(([,amplitude])=>amplitude>=140).map(([time])=>time));
  for (const [a,b,c,d,e,f] of TREE_GROUPS){
    assert.ok(b-a>.55 && c-b>.55);
    assert.ok(e-d>=.15 && e-d<=.23 && f-e>=.15 && f-e<=.23);
    for(const cue of [a,b,c,d,e,f]) assert.ok(bass.has(Math.round(cue*1000)));
  }
});

test('the continuation camera starts at the same projection, never reverses and the forest is on actual onsets',async()=>{
  const { continuationCamera,FLIGHT_GROUPS }=await import('../src/opening-shot.js');
  const f={kick:.6,side:.24};
  const c=continuationCamera(12,f);
  for(const [k,v] of Object.entries({z:0,x:0,height:1.255,horizon:.363,bank:0,yaw:0,lens:1}))
    assert.equal(Math.abs(c[k]-v),0);
  assert.ok(continuationCamera(12.04,f).z<.01);
  for(let t=12.04;t<30;t+=.04)assert.ok(continuationCamera(t,f).z>continuationCamera(t-.04,f).z);
  for(const group of FLIGHT_GROUPS) {
    for(const beat of group)assert.ok(raw.lanes[0].some(([ms,v])=>ms===Math.round(beat*1000)&&v>=140));
  }
});

test('the forest-eye preview preserves one renderer through the blink and circular dive',async()=>{
  const { FOREST_EYE_END, EYE_CUES }=await import('../src/opening-shot.js');
  const eyeScore=prepareScore({...raw,duration:FOREST_EYE_END});
  const cues=openingCuts(true);
  for(const t of Object.values(EYE_CUES))assert.ok(raw.lanes[0].some(([ms,v])=>ms===Math.round(t*1000)&&v>=140));
  const frame=(t,cuts)=>createHash('sha256')
    .update(Buffer.from(renderer.frame(new Map(),eyeScore,cuts,t).buffer)).digest('hex');
  for(const t of [23.9,24.06,26.12,27.44,28.98,29.26,30.70,31.38,33.78,36.46,36.94,40.5]){
    const f=frame(t,cues);
    assert.equal(f,frame(t,[cues[0],cues.at(-1)]));
    paintOpening({t,kick:.4,energy:.5,snap:.3,hat:.2,mid:.5,side:.1},(p,w)=>{
      assert.ok(p.flat().every(Number.isFinite));
      assert.ok(Number.isFinite(w));
    });
  }
  assert.notEqual(frame(30.70,cues),frame(31.10,cues));
});

test('the forest handoff does not raise then drop the camera',async()=>{
  const { continuationCamera }=await import('../src/opening-shot.js');
  const f={kick:.6,side:.24,snap:.3};
  let min=Infinity,max=-Infinity;
  for(let n=270;n<=347;n++){
    const t=n/25,c=t<12?introCamera(t,f):continuationCamera(t,f);
    assert.ok(c.height<1.6);
    if(t>=11.56&&t<=12.60){min=Math.min(min,c.height);max=Math.max(max,c.height);}
  }
  assert.equal(min,1.255);
  assert.equal(max,1.255);
});

test('the forest study keeps a continuous low camera at 12 and pulls back during the roof fold', async()=>{
  const { roofCamera }=await import('../src/opening-shot.js');
  const f={kick:.6,side:.24,snap:.3};
  const left=roofCamera(12-.001,f),right=roofCamera(12+.001,f);
  assert.ok(right.z>left.z);
  for(const key of ['height','horizon','lens','bank','yaw'])
    assert.ok(Math.abs(right[key]-left[key])<.001);
  assert.ok(roofCamera(26.5,f).z<roofCamera(24.06,f).z-4);
  assert.ok(roofCamera(29.8,f).z<roofCamera(26.5,f).z);
});

test('the pullback stops drifting sideways and the gable maps its three edges to a single closed contour',async()=>{
  const { roofCamera, triangularRay }=await import('../src/opening-shot.js');
  const f={kick:.6,side:.24,snap:.3};
  const a=roofCamera(26.5,f), b=roofCamera(29.5,f);
  assert.equal(a.x,b.x);
  assert.equal(a.yaw,b.yaw);
  assert.equal(a.bank,b.bank);
  assert.ok(b.z<a.z);
  const a0=[.5,.2], b0=[.8,.7], c0=[.2,.7];
  const [x,y]=triangularRay([a0,b0,c0],-Math.PI/2);
  assert.ok(Math.abs(x-.5)<1e-10 && Math.abs(y-.2)<1e-10);
  const right=triangularRay([a0,b0,c0],0);
  assert.ok(right[0]>.6 && right[0]<.8);
});

test('all ship chapter cues share the same world and the dramatic events are on the score',async()=>{
  const { EXIT_START,UNDERSTORY_END,SHIP_CUES }=await import('../src/understory.js');
  const scenes=openingCuts(true,true);
  assert.deepEqual(scenes.slice(0,5),openingCuts(true));
  assert.deepEqual(scenes.slice(5).map(s=>s.time),[EXIT_START,SHIP_CUES.reveal,SHIP_CUES.pov,SHIP_CUES.chip,SHIP_CUES.rays]);
  for(const time of [SHIP_CUES.reveal,SHIP_CUES.lift,SHIP_CUES.grip,SHIP_CUES.pov,SHIP_CUES.flyIn,SHIP_CUES.chip,SHIP_CUES.rays]){
    assert.ok(raw.lanes.some(l=>l.some(([ms,v])=>ms===Math.round(time*1000)&&v>=140)),time);
  }
  const score=prepareScore({...raw,duration:UNDERSTORY_END});
  for(const t of [36.50,36.98,41.76,43,45,46.6,49.42,50.4,53.1,56.16,60.9,62.65,67.55,72.92,73.30,74.4]){
    const f=renderer.frame(new Map(),score,scenes,t);
    assert.ok(f.some(p=>(p&255)>70),t);
    paintOpening({t,kick:.5,energy:.5,snap:.3,hat:.2,mid:.5,side:.1},(p,w)=>{
      assert.ok(p.flat().every(Number.isFinite));
      assert.ok(Number.isFinite(w));
    },()=>{},true);
  }
});

test('the eye rays grow directly into the city and the relay lands on a measured attack',async()=>{
  const { SIGNAL_CUES,SHIP_END }=await import('../src/ship-flight.js');
  const scenes=openingCuts(true,true);
  const score=prepareScore({...raw,duration:SHIP_END});
  assert.equal(SIGNAL_CUES.start,74.44);
  assert.ok(SHIP_END>SIGNAL_CUES.relay);
  for(const time of [SIGNAL_CUES.bend,SIGNAL_CUES.street,SIGNAL_CUES.fly,SIGNAL_CUES.relay])
    assert.ok(raw.lanes.some(l=>l.some(([ms,v])=>ms===Math.round(time*1000)&&v>=190)),time);
  const stamps=[74.4,74.44,75.78,76.94,78.48,80.42,82.62,84.64,85.98,86.16];
  let prev;
  for(const t of stamps){
    const f=renderer.frame(new Map(),score,scenes,t);
    assert.ok(f.filter(p=>(p&255)>70).length>40,t);
    if(prev)assert.ok(f.some((p,i)=>p!==prev[i]),t);
    prev=f.slice();
    paintOpening({t,kick:.5,energy:.5,snap:.3,hat:.2,mid:.5,side:.1},(p,w)=>{
      assert.ok(p.flat().every(Number.isFinite));
      assert.ok(Number.isFinite(w)&&w>=0);
    },()=>{},true);
  }
});

test('the full edit traverses every remaining musical act without an empty stage',async()=>{
  const { FINALE_CUES, FINALE_END, FINALE_START }=await import('../src/finale.js');
  const scenes=openingCuts(true,true), score=prepareScore({...raw,duration:FINALE_END});
  assert.equal(FINALE_END,raw.duration);
  for(const name of ['relay','archive','hood','wake','machine','rupture','flock','wings','valley','rise','canopy','release','walk','horizon','home']){
    const stamp=Math.round(FINALE_CUES[name]*1000);
    assert.ok(raw.lanes.some(l=>l.some(([ms,v])=>ms===stamp&&v>=90)),name);
  }
  for(let t=FINALE_START;t<=288;t+=.52){
    const f=renderer.frame(new Map(),score,scenes,t);
    assert.ok(f.filter(p=>(p&255)>37).length>20,t);
    paintOpening({t,kick:.5,energy:.5,snap:.3,hat:.2,mid:.5,side:.1},(p,w)=>{
      assert.ok(p.flat().every(Number.isFinite), t);
      assert.ok(Number.isFinite(w)&&w>=0,t);
    },()=>{},true);
  }
});

test('director cut uses the same asymmetric chip and keeps first contact at the blade',async()=>{
  const { FINALE_CUES,FIRST_CONTACT,firstSpark,PALM_CUE }=await import('../src/finale.js');
  const { badge,imprint,engrave }=await import('../src/film-motifs.js');
  assert.equal(FIRST_CONTACT,FINALE_CUES.rupture);
  assert.ok(PALM_CUE<FIRST_CONTACT);
  assert.deepEqual(badge[0],badge.at(-1));
  assert.equal(imprint(.5,.4,.1,1.3).length,6);
  assert.deepEqual(imprint(.5,.4,.1,1.3)[1],[.572,.36360000000000003]);
  const start=firstSpark(FIRST_CONTACT);
  assert.ok(start[0]>.05&&start[0]<.46&&start[1]>.40&&start[1]<.90);
  assert.ok(Math.hypot(...start.map((x,i)=>x-firstSpark(162)[i]))<.01);
  const a=[];
  engrave('SHATTER THE SILENCE',(p,w)=>a.push([p,w]),(x,y,z)=>[x,y,z]);
  assert.ok(a.length>45&&a.some(([p])=>p.some(q=>q[2]!==0)));
  const c=openingCuts(true,true), b=prepareScore(raw);
  for(const time of [55.0,55.70,61.92,88.78,90.34,107.2,129.90,149.24,159.08,164.82,233.78,247.8,282.68,287.62]){
    const f=renderer.frame(new Map(),b,c,time);
    assert.ok(f.filter(p=>(p&255)>65).length>45,time);
  }
});

test('ink actor has stable projection and depth occlusion when viewed from every side',async()=>{
  const { inkHero }=await import('../src/ink-hero.js');
  const m={t:65.48,kick:.65,snap:.3};
  let facing=[];
  for(const yaw of [0,.5,1.3,1.8,Math.PI,4.0,5.6]){
    const lines=[], masks=[];
    const actor=inkHero(m,(p,w)=>lines.push([p,w]),(p,w)=>masks.push([p,w]),
      {x:.49,y:.63,k:.43,yaw,roll:.25,pose:.6,reach:.4,climb:.2});
    assert.ok(lines.length>50&&masks.length>42);
    assert.ok(lines.flatMap(a=>a[0]).flat().every(Number.isFinite));
    assert.ok(actor.wrists.length===2&&actor.boots.length===2);
    facing.push(actor.pupils.length);
  }
  assert.ok(facing[0]===2&&facing[4]===0);
});

test('ink cut preserves the gravity drop and jumps through real aperture detail instead of a static room',()=>{
  const cuts=openingCuts(true,true), score=prepareScore(raw);
  for(const t of [12.56,12.88,15.92,29.52,31.12,35.6,45.68,49.5,53.1,57.66,59.9,62.32,65.48,69.36,88.78,107.2,119,124,159.08,164.82,169.5,184]){
    const f=renderer.frame(new Map(),score,cuts,t);
    assert.ok(f.filter(p=>(p&255)>65).length>45,t);
  }
});
