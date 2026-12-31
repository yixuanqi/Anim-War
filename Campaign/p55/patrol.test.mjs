import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../../D24TPS/game/three.js';
import {bridgePatrol,patrol} from './patrol.mjs';

// Use the game's offline Three build, without a renderer or browser input.
function field({x=-6,z=0,entry='stretcher',wet=false,history=[],local={},low=false,
  gait='rest',start=0,d={handover:true}}={}){
  const root=new T.Scene(),points=[],hits=[];
  let tick=start;
  const api={
    T,root,s:{chapter:'c3',entry,history,world:{wet}},d,p:{x,z},local,
    low,gait,isLow:()=>api.low,motion:()=>api.gait,
    point:a=>points.push(a),hit:()=>hits.push(tick),warn:text=>{api.tip=text},
    sound(){},tell(){},sign:()=>new T.Group(),
    npc(x,z){
      const npc=new T.Group();npc.position.set(x,0,z);root.add(npc);
      npc.userData={walk(){},reach(){}};return npc;
    },
    box(x,y,z,w,h,l,c,ry,parent=root){
      const box=new T.Mesh();box.position.set(x,y,z);parent.add(box);return box;
    }
  };
  const guard=bridgePatrol(api),map=patrol(api,{objective:()=>'',...guard});
  const step=(count=1)=>{
    for(let i=0;i<count;i++){
      map.update(1/30,++tick/30);
      assert.ok(map.validateExtras(),'bad save at '+tick+' '+JSON.stringify(local));
      assert.equal(map.canMove(x,z-.1),true);
    }
  };
  const breaker=points.find(a=>a.id==='blackout');
  return {api,hits,step,breaker,map,tick:()=>tick};
}

test('both bridge guards react, warn before damage and keep firing if ignored',()=>{
  for(const x of [-13.8,-6,-2.68,0,2.68,6,13.8]){
    const {api,hits,step}=field({x});
    let warned=false;
    for(let i=0;i<720;i++){
      step();
      if(!hits.length&&api.tip.includes('暴露'))warned=true;
    }
    assert.ok(warned);
    assert.ok(hits.length>=2,'unwatched ground at '+x);
    assert.ok(hits.slice(1).every((t,i)=>t-hits[i]>=120));
  }
});

test('both low walls, lowered curtain, drain and stack hold during a full sweep',()=>{
  for(const [x,z,low,d] of [[-6,0,true],[6,0,true],[-6,5,false,{shade:true}],
    [6,5,false,{drain:true}],[0,2.4,true]]){
    const {hits,step,map}=field({x,z,low,d});
    assert.equal(map.concealed(),true);step(480);assert.deepEqual(hits,[]);
  }
  for(const [x,z] of [[-1.9,12],[7.08,-14.8],[-6,-17]]){
    const {hits,step}=field({x,z,gait:'run'});step(480);assert.deepEqual(hits,[]);
  }
});

test('60 departure times on each lane: protected walls, risky inner routes and noisy rushes',()=>{
  for(const x of [-6,-2.68,2.68,6])for(const low of [true,false]){
    let unsafe=0;
    for(let start=0;start<900;start+=15){
      const f=field({x,z:7,start,gait:low?'low':'run',low});
      while(f.api.p.z>-7){
        f.api.p.z-=(low?1.48:5.2)/30;
        f.step();
      }
      if(f.hits.length)unsafe++;
    }
    if(!low)assert.equal(unsafe,60);
    else if(Math.abs(x)===6)assert.equal(unsafe,0);
    else assert.ok(unsafe>0&&unsafe<60);
  }
});

test('approach by sound, hide and break sight, resume a red spotlight without resetting it',()=>{
  const a=field({x:-2.5,gait:'run'});
  a.step();assert.ok(a.map.searching());
  a.step(17);
  assert.ok(a.api.local.seen>0);assert.equal(a.hits.length,0);
  const b=field({x:-2.5,gait:'run',start:a.tick(),local:structuredClone(a.api.local)});
  b.map.update(0,b.tick()/30);
  assert.deepEqual(a.api.local,b.api.local);
  a.step(127);b.step(127);
  assert.deepEqual(a.hits,b.hits);assert.ok(a.hits.length>0);
  assert.deepEqual(a.api.local,b.api.local);
  const safe=field({x:-2.5,gait:'walk'});
  safe.step(20);safe.api.low=true;safe.api.p.x=-5;
  const last=safe.api.local.aim;
  safe.step(12);assert.equal(safe.api.local.seen,0);assert.equal(safe.api.local.aim,last);
  safe.step(85);assert.equal(safe.api.local.alert,0);assert.deepEqual(safe.hits,[]);
});

test('the shelter route, the chalk route, cutters and the coat have distinct benefits',()=>{
  for(const entry of ['stretcher','tracks'])for(const wire of [false,true]){
    const history=wire?['pickWire']:[];
    const {breaker,api,hits,step}=field({entry,history,x:0,z:2.3});
    assert.equal(breaker.when(),true);breaker.run();step(2);
    assert.equal(breaker.when(),false);
    const seconds=7+(entry==='tracks'?3:0)+(wire?5:0);
    assert.ok(Math.abs(api.local.off-(seconds-2/30))<1e-8);
    const resumed=field({entry,history,local:structuredClone(api.local)});
    assert.equal(resumed.breaker.when(),false);
    resumed.step(seconds*30-3);assert.deepEqual(resumed.hits,[]);
    resumed.step(600);assert.ok(resumed.hits.length>0);assert.deepEqual(hits,[]);
  }
  const quiet=field({x:-12,gait:'walk'}),noisy=field({x:-12,gait:'walk',entry:'tracks'});
  quiet.step();noisy.step();
  assert.ok(!quiet.map.searching()&&noisy.map.searching());
  const bare=field({low:true}),coat=field({low:true,history:['pickCoat']});
  bare.api.p.x=coat.api.p.x=-2.7;
  bare.step(600);coat.step(600);
  assert.ok(coat.hits[0]>bare.hits[0]);
});

test('reject corrupt local fields and leave other chapters alone',()=>{
  const {api,map}=field();
  for(const bad of [{cut:'yes'},{off:1},{seen:NaN},{aim:15},{side:3},{missing:1},{turn:.1}]){
    const local=api.local;api.local={...local,...bad};
    assert.equal(map.validateExtras(),false);api.local=local;
  }
  const other={};assert.equal(patrol({s:{chapter:'c5'}},other),other);assert.deepEqual(other,{});
});
