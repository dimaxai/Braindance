import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import { InkRenderer, prepareScore } from '../src/ink.js';
import { OPENING_END, openingCuts, paintOpening, STAMPS, roadReach, TREE_GROUPS } from '../src/opening-shot.js';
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
test('marks before six are soles only; road adds long polylines thereafter',()=>{
  const trace=t=>{
    const paths=[];
    paintOpening({t,kick:.4,snap:.3,hat:.2,mid:.5},(p,w)=>{
      assert.ok(p.flat().every(Number.isFinite));
      assert.ok(Number.isFinite(w));
      paths.push(p.length);
    });
    return paths;
  };
  assert.ok(trace(5.96).length>0);
  assert.ok(trace(5.96).every(n=>n<90));
  assert.ok(trace(6.6).some(n=>n>=90));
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
