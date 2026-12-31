import assert from 'node:assert/strict';
import test from 'node:test';
import T from '../../D24TPS/game/three.js';
import {intersect,grip,sequence} from './contact.mjs';

const mesh=(geo,x=0,y=0,z=0)=>{
  const m=new T.Mesh(geo);m.position.set(x,y,z);m.updateMatrixWorld(true);return m;
};
const sphere=(r,...p)=>mesh(new T.SphereGeometry(r,16,12),...p);
const box=(w,h,d,...p)=>mesh(new T.BoxGeometry(w,h,d),...p);

test('Scales, rotations, reflections and translations preserve the contact decision',()=>{
  for(const k of [.001,1,130]) {
    const group=new T.Group(),a=box(2,2,2),b=sphere(.5,1.5);
    group.scale.set(-k,k,k);group.rotation.set(1.14,.8,-.5);
    group.position.set(7,-11,2);group.add(a,b);group.updateMatrixWorld(true);
    assert.equal(intersect(a,b).hit,false);
    b.position.x=1.4;group.updateMatrixWorld(true);
    const r=intersect(a,b);
    assert.equal(r.hit,true);
    assert.ok(Math.abs(r.depth-.10*k)<.0001*k);
    assert.equal(intersect(b,a,{tolerance:.12*k}).hit,false);
    b.position.x=2.2;group.updateMatrixWorld(true);
    assert.equal(intersect(a,b).hit,false);
  }
});

test('Enclosure, flush contact, edge crossings with no interior vertices and thin cloth',()=>{
  const plate=box(4,.8,.5),beam=box(.3,.7,4);
  assert.equal(intersect(plate,beam).kind,'cross');
  assert.equal(intersect(plate,box(4,.8,.5,0,.8)).hit,false);
  assert.equal(intersect(plate,box(4,.8,.5,0,.64)).hit,true);
  assert.equal(intersect(plate,sphere(.05)).kind,'inside');
  const fabric=mesh(new T.PlaneGeometry(5,5));
  assert.equal(intersect(fabric,beam,{openA:true}).hit,true);
  assert.equal(intersect(fabric,box(1,1,1,0,0,.5),{openA:true}).hit,false);
  assert.equal(intersect(fabric,sphere(.2,1,1,-2),{openA:true}).hit,false);
});

test('Mesh gaps distinguish an actual handhold from embedded, drifting or detached palms',()=>{
  const pole=box(.18,.18,4);
  assert.equal(grip(sphere(.2),pole).embedded,true);
  assert.equal(grip(sphere(.2,.29),pole).hit,false);
  assert.equal(grip(sphere(.2,.29,0,.4),pole,{anchor:[.29,0,0],maxDrift:.10}).hit,true);
  const r=grip(sphere(.2,.4),pole);
  assert.ok(r.hit&&Math.abs(.11-r.gap)<1e-5);
  assert.equal(grip(sphere(.2,.4),pole,{allowGap:.12}).hit,false);
});

test('Brief release and relative movement count even if the end pose is right',()=>{
  const bar=box(5,.1,.1);
  const frames=Array.from({length:5},(_,i)=>({time:i/60,grips:[-1,1].map(x=>
    grip(sphere(.1,x,.15),bar))}));
  assert.equal(sequence(frames).hit,false);
  frames[2].grips[0]=grip(sphere(.1,-1,.6),bar);
  assert.ok(sequence(frames).issues.some(x=>x.index===2&&x.kind==='gap'));
  frames[2].grips[0]=grip(sphere(.1,-1.25,.15),bar);
  assert.ok(sequence(frames,{maxSpanChange:.10}).issues.some(x=>x.kind==='span'));
  assert.throws(()=>sequence([]));
  assert.throws(()=>sequence([frames[1],frames[0]]));
  assert.throws(()=>intersect({},bar));
});
