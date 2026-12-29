const {test}=require('node:test'),assert=require('assert/strict'),{assess,shotError}=require('./check.cjs'),{bind,create}=require('../../../Quality/qa/r6.cjs');
function fixture(){
 const frames=[],events=[];
 for(let i=1;i<=73;i++){
  const y=3.16-.036*Math.min(i-1,5),pos=[-5*Math.sin(y),2,-5*Math.cos(y)];
  frames.push({i,tick:i,t:16*i,pos,anchor:[0,2,0],end:pos.slice(),fov:54,aspect:1.7,visible:true,body:1,model:1,x:0,z:0,view:y,yaw:Math.atan2(Math.sin(y),Math.cos(y)),pitch:0,dip:0,roll:0,dist:5,clear:2,floor:0});
  if(i>1&&i<=6)events.push({type:'look',dx:8,dy:0,aim:0,t:16*i-8,frame:i})
 }
 return {frames,events}
}
test('stationary, wrap, stop and voluntary zoom',()=>{const a=fixture();assert.deepEqual(assess(a,{pure:true,flat:true}).fail,{});a.frames.forEach((f,i)=>f.fov-=Math.min(i,6));assert.deepEqual(assess(a,{variable:true}).fail,{})});
for(const [name,key,fn] of [['turn','G2',f=>f.yaw+=Math.PI/18],['arm','G5-arm',f=>f.pos[2]-=2],['zoom','G3',f=>f.fov+=6],['late','G6',(f,a)=>f.yaw=a.frames[1].yaw],['bounce','G7',f=>f.pos[1]+=.02],['body','G1',f=>f.body+=.5]]){
 test(name,()=>{const a=fixture();fn(a.frames[2],a);assert.equal(assess(a,{pure:true,flat:true}).fail[key].i,3)})
}
test('wrong candidate, hash, missing frame and label reuse rejected',()=>{
 const a=fixture();a.frames.splice(5,1);assert.throws(()=>assess(a));assert.throws(()=>bind('W'));assert.throws(()=>bind('D24R','bad'));assert.throws(()=>create(__dirname),/EEXIST/)
});
test('prior ray and wrong reticle',()=>{
 const f={matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],proj:[1,0,0,0,0,1,0,0,0,0],canvas:[0,0,800,600]},s={a:[0,0,0],q:[0,0,-10],dir:[0,0,-1]};
 assert.equal(shotError(f,s),0);assert.ok(shotError(f,{...s,dir:[.1,0,-1]})>2);assert.ok(shotError({...f,ret:[404,300]},s)>2)
})
