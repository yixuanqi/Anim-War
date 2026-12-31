import test from 'node:test';
import assert from 'node:assert/strict';
import {newCampaign,act,available,validate} from '../core/campaign.mjs';
import {stepBody,makeStep} from '../core/simulation.mjs';
import {fromRiver} from '../adapters/river.mjs';
import {scene} from '../core/scene.mjs';

const begin=()=>newCampaign({mode:'fixture',runId:'unit-01'});
const walk=(moves,s=begin())=>moves.split(' ').reduce((old,id)=>act(old,id),s);

test('Empty pockets and no intelligence never block return. Consequences are specific.',()=>{
  const bare=walk('alley carry dark culvert');
  assert.deepEqual(available(bare).sort(),['home','stay']);
  assert.equal(act(bare,'stay').ending,'vigil');
  assert.equal(act(bare,'home').ending,'home');
  const log=walk('readRoster post trace dark ridge');
  assert.ok(log.known.includes('receipt'));
  assert.ok(!walk('post trace dark ridge').known.includes('receipt'));
  assert.equal(log.people.xiaohuai,'unknown');
  assert.equal(log.people.laobai,'message');
  assert.equal(bare.people.xiaohuai,'kiln');
  assert.equal(act(log,'stay').ending,'reply');
  assert.equal(walk('alley trace radio culvert stay').ending,'reply');
});
test('One run, three independent observations, two deliberate acts. No automatic override.',()=>{
  const clues='fold post echo carry watch dark culvert';
  for (const omit of ['fold','echo','watch']){
    const s=walk(clues.split(' ').filter(x=>x!==omit).join(' '));
    assert.throws(()=>act(s,'align'));
    assert.throws(()=>act(s,'turn'));
  }
  const s=walk(clues);
  assert.throws(()=>act(s,'turn'));
  assert.equal(walk('align home',s).ending,'home');
  const end=walk('align turn',s);
  assert.equal(end.ending,'truth');
  assert.throws(()=>act(end,'home'));
  assert.ok(!JSON.stringify(scene(act(s,'home'))).includes('濒死'));
  const before=JSON.stringify(end);
  assert.deepEqual(scene(end),scene(end));
  assert.equal(JSON.stringify(end),before);
});
test('Non-mutating state, replay validation, negative inputs and attempted out-of-order shortcuts',()=>{
  const s=walk('fold alley');
  for(const x of ['fold','alley','home','constructor','__proto__','bad',false,[]])assert.throws(()=>act(s,x));
  for(const mutate of [
    x=>x.hero.hp++, x=>x.hero.ammo=-1, x=>x.bag.water++,x=>x.known.push('echo'),
    x=>x.world.tick--,x=>x.chapter='c4',x=>x.proof.push('roster'),x=>x.history.pop(),
    x=>x.origin.hero.hp=100,x=>x.ending='truth',x=>x.mode='play',x=>x.runId='other'
  ]){const fake=structuredClone(s);mutate(fake);assert.throws(()=>validate(fake))}
  assert.equal(validate(s),true);
  const after=act(s,'carry');after.hero.hp=0;
  assert.equal(validate(s),true);
});
test('Optional field cost conserves supplies across a reload and cannot mint items',()=>{
  const s=begin();
  const paid=act(s,'alley',{ticks:18450,ammo:2,water:1,roll:1,damage:7,effort:4});
  assert.equal(paid.world.bridge,'broken');assert.equal(paid.bag.roll,0);
  const next=act(JSON.parse(JSON.stringify(paid)),'trace');
  assert.equal(next.hero.ammo,2);assert.equal(next.bag.water,0);
  assert.equal(next.hero.hp,s.hero.hp-7);
  for(const cost of [{roll:1},{damage:90},{water:-1},{ammo:.2},{ticks:-1},{truth:1},{ticks:Infinity}])
    assert.throws(()=>act(paid,'carry',cost));
});
test('Body / terrain / AI / events run in order and pause really stops the clock',()=>{
  const log=[], frame={tick:0,player:{},bag:{}};let pause=true;
  const advance=makeStep({
    blocked:()=>pause,before:()=>log.push('before'),move:()=>({run:false,moved:false,wet:false}),
    survival:()=>log.push('body'),map:()=>log.push('terrain'),ai:()=>log.push('ai'),
    events:()=>log.push('events'),finish:()=>log.push('finish')
  });
  advance(frame);assert.equal(frame.tick,0);pause=false;advance(frame);
  assert.equal(frame.tick,1);assert.deepEqual(log,['before','body','terrain','ai','events','finish']);
  const p={hp:32,max:76,pain:1,wrap:3.449/3.45,press:0,cold:.3,bleed:1,energy:7};
  const bag={roll:1,coat:false};
  for(let i=0;i<10;i++)stepBody(p,bag,1/30,{run:false,moved:false,wet:false});
  assert.equal(p.hp,45);assert.equal(p.bleed,0);assert.equal(bag.roll,0);
});
test('Cannot convert an exercise, an empty slot or a shortcut to a live campaign',()=>{
  assert.throws(()=>newCampaign({runId:'fake',mode:'play'}));
  assert.throws(()=>fromRiver({},'chapter'));
  for (const mode of ['forest','shore','ford',''])assert.throws(()=>fromRiver({},mode));
});

test('No unresolved bleed crosses a time skip. Wet timer expires without editing origin.',()=>{
  const origin=begin().origin;
  const seed=x=>newCampaign({runId:x.runId,mode:x.mode,origin:x});
  const hurt=structuredClone(origin);
  hurt.hero.bleed=1;
  assert.throws(()=>seed(hurt));
  const wet={...origin,wet:true,dryAt:origin.tick+901};
  const s=act(seed(wet),'alley');
  assert.equal(s.world.wet,true);
  const t=act(s,'trace');
  assert.equal(t.world.wet,false);
  assert.equal(t.origin.wet,true);
  assert.throws(()=>seed({...wet,dryAt:origin.tick-1}));
  assert.throws(()=>seed({...wet,mode:'play',source:'river',valley:false}));
  assert.equal(act(seed(wet),'alley',{ticks:1}).world.wet,false);
});
