import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectGait} from './gait.mjs';

const shoe=(x,y=0,z=0)=>({toe:[x,y,z+.1],heel:[x,y,z-.1]});
const trace=(n,left=()=>shoe(-.1),right=()=>shoe(.1),fps=30)=>
  Array.from({length:n},(_,i)=>({time:3+i/fps,feet:[left(i),right(i)]}));

test('planted toe allows the heel to rise, swing and land elsewhere',()=>{
  const frames=trace(15,i=>{
    if(i<4)return {toe:[0,.006,.1],heel:[.02*i,.02*i,-.1]};
    if(i<11)return shoe(.05*i,.055,.03*i);
    return shoe(.55,.006,.33);
  });
  assert.equal(inspectGait(frames).ok,true);
});

test('accumulated oblique slip cannot hide behind small frame deltas or reversal',()=>{
  const frames=trace(25,undefined,i=>{
    const step=Math.min(i,24-i);
    return shoe(.1+.003*step,.006,-.004*step);
  });
  const {ok,issues,stats}=inspectGait(frames);
  assert.equal(ok,false);
  assert.equal(issues.length,2);
  assert(issues.every(i=>i.kind==='slip'&&i.foot===1&&i.since===3&&i.time===3+8/30));
  assert(Math.abs(stats.maxDrift-.06)<1e-10);
});

test('a one-frame grounded snap on stopping is still a slip',()=>{
  const {issues}=inspectGait(trace(8,i=>shoe(-.1,i<2?.04:0,i<7?0:.13)));
  assert.equal(issues.length,2);
  assert(issues.every(i=>i.kind==='slip'&&i.time===3+7/30));
});

test('probe toe and heel independently at the 8 mm penetration limit',()=>{
  for(const part of ['toe','heel']){
    const frames=trace(3);
    frames[1].feet[1][part][1]=-.008;
    assert.equal(inspectGait(frames).ok,true);
    frames[1].feet[1][part][1]=-.009;
    const {issues}=inspectGait(frames);
    assert.equal(issues.length,1);
    assert.deepEqual([issues[0].kind,issues[0].foot,issues[0].part],['penetration',1,part]);
  }
});

test('loss of support has a time threshold independent of sampling rate',()=>{
  for(const fps of [30,60]){
    const raised=i=>shoe(.1,i<2?.005:.045);
    const frames=trace(3+fps/15,raised,raised,fps);
    assert(inspectGait(frames.slice(0,-1),{fps}).ok);
    assert.equal(inspectGait(frames,{fps}).issues[0]?.kind,'airborne');
  }
});

test('reject truncated, irregular and invalid observations',()=>{
  function reject(frames,options){
    const result=inspectGait(frames,options);
    assert.equal(result.ok,false);
    assert.equal(result.issues[0].kind,'coverage');
  }
  reject([]);reject(null);reject(trace(1));reject(trace(6),{expectedFrames:7});
  reject(trace(5).filter((_,i)=>i!==2));
  reject(trace(5),{fps:0});
  for(const bad of [undefined,{}, {time:3,feet:[]}, {time:NaN,feet:[shoe(0),shoe(0)]},
    {time:3,feet:[shoe(0),null]}, {time:3,feet:[shoe(0),shoe(Infinity)]},
    {time:3,feet:[shoe(0),{toe:[0,0,0],heel:[0,,0]}]}]){
    const frames=trace(5);
    frames[0]=bad;
    reject(frames);
  }
});
