import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectForm} from './form.mjs';

const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const cube=[-1,1].flatMap(z=>[-1,1].flatMap(y=>[-1,1].map(x=>[x,y,z])));
const loop=(height,r,shift=0)=>range(24,i=>[r*Math.cos(i*Math.PI/12)+shift,height,r*Math.sin(i*Math.PI/12)]);
const ellipsoid=range(15,i=>loop(Math.cos(i*Math.PI/14),Math.sin(i*Math.PI/14))).flat();
const tailored=[...loop(-1,.62),...loop(-.74,.70),...loop(.34,.99,.1),...loop(1,.81)];
const sole=range(24,i=>{
  const a=i*Math.PI/12;
  return [-1,1].map(y=>[Math.sin(a)*(1+.25*Math.cos(a)),y,Math.cos(a)]);
}).flat();
const vamp=sole.map(([x,y,z])=>[x,y*(1-.45*z),z]);
const sheet=range(12,i=>range(12,j=>[i,Math.sin(i/3)+.13*Math.sin(i+j),j])).flat();
const transform=vs=>vs.slice().reverse().flatMap(([x,y,z])=>Array(3).fill([.11*x+50,4*y-8,22*z+1]));

test('footwear with two extruded blocks reads differently from a shaped vamp and tapered sole',()=>{
  assert.equal(inspectForm('shoe',[cube,cube]).risk,true);
  assert.equal(inspectForm('shoe',[sole,vamp]).risk,false);
});
test('paired ellipsoids warrant review, a profiled open sleeve does not',()=>{
  assert.equal(inspectForm('sleeve',[ellipsoid,ellipsoid]).risk,true);
  assert.equal(inspectForm('sleeve',[tailored,tailored]).risk,false);
});
test('a rigid symmetric solid does not read as fabric laid over a form',()=>{
  for(const shape of [cube,ellipsoid])assert.ok(inspectForm('cover',[shape]).risk);
  assert.equal(inspectForm('cover',[sheet]).risk,false);
});
test('same answer with repeated indices, reordered input, unit change and nonuniform scale',()=>{
  for(const [kind,parts] of [['shoe',[cube,cube]],['sleeve',[ellipsoid,ellipsoid]],['cover',[sheet]],['cover',[cube]]]){
    const a=inspectForm(kind,parts),b=inspectForm(kind,parts.map(transform));
    assert.equal(a.risk,b.risk);assert.ok(a.reason);
  }
});
test('missing data, bad coordinates or unsupported intent cannot pass as high quality',()=>{
  for(const args of [['shoe',[]],['sleeve',[cube,[]]],['cover',[[[0,0,Infinity]]]],['cover',[[[0,0,0]]]],['object',[cube]]])
    assert.throws(()=>inspectForm(...args));
});
