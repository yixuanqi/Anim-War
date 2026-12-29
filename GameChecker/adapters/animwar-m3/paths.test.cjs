'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {inspectRoute}=require('../../core/traversal.cjs');
function route(xs){
 const frames=xs.map((x,step)=>({step,x,z:-46,layer:'timber',yaw:0,input:'KeyW'}));
 return {id:'fixture',frames,targets:[],limits:[],segments:[]};
}
const fails=r=>inspectRoute(r).filter(c=>!c.ok);
test('a stationary barrier only fails a violated requirement and records the first sustained stop',()=>{
 const r=route([0,1,2,2,2,2,2]);
 r.targets.push({id:'edge',step:6,x:2,z:-46,layer:'timber',tol:.1});
 r.limits.push({id:'wall',axis:'x',min:-1,max:2.1});
 assert.deepEqual(fails(r),[]);
 r.targets[0].x=3;
 const [failure]=fails(r);
 assert.equal(failure.id,'reach/edge');
 assert.equal(failure.step,3);
 assert.equal(failure.detail.deadline,6);
 assert.equal(failure.detail.stopped.steps,4);
});
test('retreat uses directed displacement, not travelled distance or a lateral slide',()=>{
 const r=route([0,1,2,3]);
 r.segments.push({id:'retreat',start:1,end:3,dx:-1,dz:0,min:.5});
 assert.equal(fails(r)[0].id,'motion/retreat');
 r.frames[3].x=0;
 assert.deepEqual(fails(r),[]);
});
test('a crossing remains a failure after returning to a legal position',()=>{
 const r=route([0,1,2,1,0]);
 r.limits.push({id:'wall',axis:'x',min:-.5,max:1.5});
 assert.equal(fails(r)[0].step,2);
});
test('deck and ford at identical coordinates are different targets',()=>{
 const r=route([0,1,2,3]);
 r.targets.push({id:'deck',step:3,x:3,z:-46,layer:'timber',tol:.05});
 assert.deepEqual(fails(r),[]);
 r.frames[3].layer='ford';
 assert.equal(fails(r)[0].id,'reach/deck');
});
test('reject an already overlapped starting position and invalid sample order',()=>{
 const r=route([0,1,2]);
 r.frames[0].blocked='board';
 assert.throws(()=>inspectRoute(r));
 r.frames[0].blocked='';
 r.frames[1].step=2;
 assert.throws(()=>inspectRoute(r));
});
test('intentional vault contact is allowed but invalid landing and stuck rotation fail',()=>{
 const r=route([0,1,2,3]);
 r.turn=[0,1,3];
 Object.assign(r.frames[1],{blocked:'sill',vault:true,yaw:1.56});
 assert.deepEqual(fails(r),[]);
 Object.assign(r.frames[3],{blocked:'wall',yaw:1});
 assert.deepEqual(fails(r).map(c=>c.id),['body/overlap','motion/turn']);
});
