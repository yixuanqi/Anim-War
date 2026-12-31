import {drape} from './drape.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import T from '../../D24TPS/game/three.js';
test('2.2 historical miss, non-indexed convex cover',()=>{
  const g=new T.IcosahedronGeometry(1,0).scale(1,.53,2);
  const attr=g.attributes.position;
  assert(drape({points:Array.from({length:attr.count},(_,i)=>new T.Vector3().fromBufferAttribute(attr,i).toArray())}).risk);
});
const points=[[-1,0,0],[0,0,-1],[1,0,0],[0,0,1],[0,.45,0],[0,-.45,0]];
const top=[0,1,4,1,2,4,2,3,4,3,0,4],indices=[...top,...top.map(i=>i===4?5:i)];
test('solid, split vertices, scales and translation',()=>{
  assert(drape({points,indices}).risk);
  for(const s of [.001,1,1000])assert(drape({points:indices.map(i=>points[i].map(x=>x*s+7))}).risk);
});
test('open arched linen and closed thin surface',()=>{
  assert(!drape({points,indices:top}).risk);
  assert(!drape({points:points.map(([x,y,z])=>[x,y*.08,z]),indices}).risk);
});
test('unmeasurable shapes cannot pass',()=>{
  for(const m of [{},{points,indices:[0,1,10]},{points,indices:[0,1,1]}])assert.throws(()=>drape(m));
});
