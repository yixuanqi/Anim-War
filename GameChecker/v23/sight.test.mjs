import test from 'node:test';
import assert from 'node:assert/strict';
import {sight,sightSequence} from './sight.mjs';

function square(x,y,z,r){
  const a=[x-r,y-r,z],b=[x+r,y-r,z],c=[x+r,y+r,z],d=[x-r,y+r,z];
  return [[a,b,c],[a,c,d]];
}
const base={width:200,height:120,face:square(0,0,0,.5),weapon:square(.75,0,-.25,.15)};

test('clear side profile and touch at one edge have zero shared pixels',()=>{
  assert.equal(sight(base).status,'pass');
  assert.equal(sight({...base,weapon:square(.75,0,-.25,.25)}).overlap,0);
});
test('front and rear profiles share an outline but only the front occludes',()=>{
  for(const z of [-.25,.25]){
    const patch=square(0,0,z,.25);
    const r=sight({...base,weapon:patch.concat(patch)});
    assert.equal(r.status,'risk');
    assert.equal(r.intersects,false);
    assert.equal(r.overlap,.25);
    assert.equal(r.occlusion,z<0?.25:0);
  }
});
test('a small muzzle can disappear without the rest of the gun overlapping',()=>{
  const r=sight({...base,muzzle:square(0,0,.3,.05)});
  assert.equal(r.reason,'muzzle');
  assert.equal(r.muzzleOverlap,1);
  assert.ok(r.overlap<.02&&!r.intersects);
});
test('crossing triangles intersect even with edge-on projection',()=>{
  const r=sight({...base,weapon:[[[0,-.4,-.5],[0,-.4,.5],[0,.4,.5]]]});
  assert.equal(r.intersects,true);
  assert.equal(r.reason,'intersection');
});
test('perspective divide and near clipping use the supplied view',()=>{
  const matrix=[1,0,0,0,0,1,0,0,0,0,-11/9,-1,0,0,-20/9,0];
  const face=square(0,0,-2,1);
  const r=sight({...base,face,matrix,weapon:square(0,0,-4,1)});
  assert.equal(r.overlap,.25);
  assert.equal(r.occlusion,0);
  for(const z of [.1,-.5,-12])assert.equal(sight({...base,face,matrix,weapon:square(0,0,z,.5)}).status,'unknown');
});
test('missing frames, malformed geometry and ambiguous views do not pass',()=>{
  for(const f of [null,{}, {...base,face:[]},{...base,matrix:[NaN]},{...base,width:1},
    {...base,weapon:square(2,0,0,.2)}])assert.equal(sight(f).status,'unknown');
  const one={index:0,...base};
  assert.equal(sightSequence([one],2).status,'unknown');
  assert.equal(sightSequence([one,,{...base,index:2}],3).status,'unknown');
  assert.equal(sightSequence([one,{...base,index:2}],2).status,'unknown');
  assert.equal(sightSequence([one,{...base,index:1}],2).status,'pass');
});
