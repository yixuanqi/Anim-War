import test from 'node:test';
import assert from 'node:assert/strict';
import {visibility,cameraMotion} from './visibility.mjs';

const matrix=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const square=(z,x=-.5,u=.5)=>[
  [[x,-.5,z],[u,-.5,z],[x,.5,z]],
  [[u,-.5,z],[u,.5,z],[x,.5,z]]
];
const target=square(0);
const view=(occluders=[],params={})=>visibility({target,occluders,matrix,width:200,height:200,...params});

test('opaque foreground blocks the nearest target surface once per pixel',()=>{
  const mask=square(-.1,-.5,-.25);
  const r=view([...mask,...mask],{target:[...target,...square(.5)]});
  assert.equal(r.status,'risk');
  assert.equal(r.reason,'occluded');
  assert.equal(r.metrics.targetPixels,10000);
  assert.equal(r.metrics.blockedPixels,2500);
  assert.equal(r.metrics.occlusion,.25);
});
test('self-overlap, coplanar copies, far surfaces and minor overlap',()=>{
  for(const occ of [[],target,square(.1),square(2),square(-2)]){
    const r=view(occ);
    assert.equal(r.status,'pass');
    assert.equal(r.metrics.occlusion,0);
  }
  assert.equal(view(square(-.5,-.5,-.36)).status,'pass');
  assert.equal(view(square(-.5,-.5,-.35)).status,'risk');
});
test('depth changes within one triangle instead of ordering by centre',()=>{
  const slanted=target.map(t=>t.map(([x,y])=>[x,y,x]));
  assert.equal(view(slanted).metrics.occlusion,.5);
});
test('unavailable, malformed and empty target data cannot certify visibility',()=>{
  for(const value of [null,{},undefined])assert.equal(visibility(value).status,'unknown');
  for(const options of [{target:[]},{target:Array(1)},{matrix:null},{matrix:matrix.slice(1)},
    {width:0},{width:1e6},{height:1.25},{target:[[[1,2,NaN],[0,0,0],[1,1,0]]]}])
    assert.equal(view([],options).status,'unknown');
  assert.equal(view(null).status,'unknown');
});
test('clipping never turns offscreen loss into world occlusion',()=>{
  const outside=view([],{target:square(0,2,3)});
  assert.equal(outside.status,'unknown');
  assert.equal(outside.reason,'outside-view');
  const partial=view(square(-.5,1,2),{target:square(0,.5,1.5)});
  assert.equal(partial.metrics.targetPixels,5000);
  assert.equal(partial.metrics.clipped,true);
  assert.equal(partial.status,'pass');
});
test('perspective clipping through the near and eye planes',()=>{
  // Eye at origin, near=1, far=3, vertical field of view 90 degrees.
  const perspective=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,-2,-1, 0,0,-3,0]);
  const params={matrix:perspective,target:square(-2)};
  assert.equal(view(square(-1.5),params).metrics.occlusion,1);
  assert.equal(view(square(-2.5),params).metrics.occlusion,0);
  assert.equal(view(square(-.75),params).metrics.occlusion,0);
  assert.equal(view(square(2),params).metrics.occlusion,0);
  const crossing=[[[-.5,-.3,-1.5],[.5,-.3,-1.5],[0,1,1]]];
  const a=view(crossing,params);
  assert.ok(a.metrics.occlusion>0&&a.metrics.occlusion<1);
  const b=view([],{...params,target:crossing});
  assert.equal(b.status,'pass');
  assert.ok(b.metrics.clipped);
});

const root={eye:[0,1,5],anchor:[0,1,0],arm:5,opacity:1,time:0};
test('compressed or faded free orbit, intentional shoulder view',()=>{
  const close={...root,eye:[0,1,2]};
  assert.equal(cameraMotion(close).reason,'compressed');
  assert.equal(cameraMotion({...root,opacity:.5}).reason,'faded');
  assert.equal(cameraMotion({...close,opacity:.15,aim:true}).status,'pass');
});
test('temporal motion cancels locomotion, checks both lateral and radial jumps',()=>{
  assert.equal(cameraMotion({...root,eye:[3,1,5],anchor:[3,1,0],time:40},root).status,'pass');
  for(const eye of [[0,1,4],[1,1,5]]){
    assert.equal(cameraMotion({...root,eye,time:60,aim:true},root).reason,'jump');
    assert.equal(cameraMotion({...root,eye,time:100},root).status,'pass');
  }
  for(const time of [-10,0,101])assert.equal(cameraMotion({...root,time},root).status,'unknown');
  assert.equal(cameraMotion({...root,opacity:NaN}).status,'unknown');
});
