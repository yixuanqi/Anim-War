import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fabric} from './fabric.mjs';
import {covers} from '../v23/holdout.cases.mjs';
import {drape} from '../v23/drape.mjs';

const arch=(x,z)=>.5-.4*x*x+.03*Math.sin(12*z+7*x);
function sheet(height=arch,{thickness=0,power=1,yaw=0,scale=1}={}){
  const points=[],indices=[],n=16,side=n+1;
  for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
    const x=2*(j/n)**power-1,z=1.7*(2*(k/n)**power-1),i=points.length;
    points.push([4+scale*(x*Math.cos(yaw)-z*Math.sin(yaw)),7+scale*height(x,z),
      -3+scale*(z*Math.cos(yaw)+x*Math.sin(yaw))]);
    if(j&&k)indices.push(i-1,i,i-side,i-side,i-side-1,i-1);
  }
  if(thickness){
    const count=points.length;
    points.push(...points.map(([x,y,z])=>[x,y-thickness*scale,z]));
    indices.push(...indices.map(i=>i+count).reverse());
    for(let i=0;i<n;i++)for(const [a,b] of [[i,i+1],[i*side,(i+1)*side],
      [n*side+i,n*side+i+1],[n+i*side,n+(i+1)*side]])
      indices.push(a,b,a+count,b+count,a+count,b);
  }
  return {points,indices};
}

test('replay the public 2.3 cover set without changing the original verdicts',()=>{
  const misses=[];
  for(const {id,mesh,expected} of covers()){
    if(drape(mesh).risk!==expected)misses.push(id);
    assert.equal(fabric(mesh).status,expected?'risk':'pass',id);
  }
  assert.deepEqual(misses,['d06','d07','d08','d09']);
});

test('a rigid plane fails the raised-support intent only, even on an incline',()=>{
  for(const y of [()=>0,(x,z)=>.22*x-.31*z+.001*Math.sin(z*7)]){
    const m=sheet(y,{yaw:1.04,power:3});
    assert.equal(fabric(m).status,'risk');
    assert.equal(fabric({...m,intent:'flat'}).status,'pass');
    assert.equal(fabric({...m,intent:'unclassified'}).status,'unknown');
  }
});

test('a signed cross-section separates bowed and inverted folds at any yaw and scale',()=>{
  for(const [yaw,scale] of [[0,1],[.47,.00003],[1.64,14000],[2.93,.43]]){
    for(const sign of [1,-1]){
      const m=sheet((x,z)=>sign*arch(x,z)+.29*x-.07*z,{yaw,scale,power:3});
      const result=fabric({points:m.indices.map(i=>m.points[i]).reverse()});
      assert.equal(result.status,sign===1?'pass':'risk');
      assert.equal(result.metrics.vertices,m.points.length);
    }
  }
});

test('a thin shell remains distinct from a bulky solid with the same top',()=>{
  const thin=sheet(arch,{thickness:.018,yaw:.36});
  const result=fabric({...thin,indices:Uint16Array.from(thin.indices)});
  assert.equal(result.status,'pass');
  assert.ok(result.metrics.paired>.99);
  const thick=sheet(arch,{thickness:.6,yaw:.36});
  for(const intent of ['flat','draped'])assert.equal(fabric({...thick,intent}).status,'risk');
});

test('unreferenced vertices, duplicate faces and reversed seams do not change the result',()=>{
  const {points,indices}=sheet();
  const original=structuredClone(points);
  assert.equal(fabric({points:[...points,[1e8,2e8,3e8]],indices:[...indices,...indices.toReversed()]}).status,'pass');
  assert.deepEqual(points,original);
});

test('invalid, undersampled and collapsed meshes cannot pass by repeating vertices',()=>{
  const triangle=[[0,0,0],[0,1,0],[1,1,1]];
  const m=sheet();
  for(const x of [null,{},triangle,{points:triangle},{points:Array(20).fill(triangle).flat()},
    {...m,indices:[1,2,3000]},{...m,indices:[1,2]},{...m,indices:new Array(9)},
    {...m,points:m.points.map(([x,y])=>[x,y,0])},
    {...m,points:m.points.map(([x,y,z])=>[x,y,z*1e-9])},
    {...m,points:m.points.map(([x,,z])=>[x,Infinity,z])}]){
    assert.equal(fabric(x).status,'unknown');
  }
});

test('superimposed sheets are not conclusive evidence of a single shell',()=>{
  const {points,indices}=sheet();
  const soup=[0,.1,.2].flatMap(offset=>indices.map(i=>{
    const [x,y,z]=points[i];
    return [x,y+offset,z];
  }));
  assert.equal(fabric({points:soup}).status,'unknown');
});

test('a gap through the support area prevents a reliable cross-section',()=>{
  const {points,indices}=sheet();
  const split=[];
  for(let i=0;i<indices.length;i+=3){
    const triangle=indices.slice(i,i+3);
    if(triangle.every(k=>Math.abs(points[k][0]-4)>.12))split.push(...triangle);
  }
  assert.equal(fabric({points,indices:split}).status,'unknown');
});
