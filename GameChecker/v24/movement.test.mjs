import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareMotion,cycles} from './movement.mjs';
const trace=[0,2,3,0,2,0,1,3,0].map((y,time)=>({time,points:{foot:[0,y,0]}}));
test('hysteresis counts one lift, not the number of high frames',()=>{
  assert.deepEqual(cycles(trace,'foot',1.1),{events:[1,4,7],intervals:[3,3]});
});
test('matched and unmatched actions',()=>{
  assert.deepEqual(compareMotion(trace,trace).foot,{peak:0,rms:0});
  const moved=structuredClone(trace);moved[2].points.foot[2]=3;
  assert.deepEqual(compareMotion(trace,moved).foot,{peak:3,rms:1});
  moved[2].time+=.1;
  assert.throws(()=>compareMotion(trace,moved));
  assert.throws(()=>compareMotion(trace,trace.slice(1)));
});
