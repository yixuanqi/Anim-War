import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newCampaign,act,validate} from '../core/campaign.mjs';
import {openStore} from '../core/store.mjs';
import {applyStride,follow} from '../core/march.mjs';
import {wrapField,unpackField,validateField,walkTime} from '../core/field.mjs';

const create=()=>newCampaign({runId:'relay'});
test('Only a real roll heals once, cloth padding travels with the hands and cannot heal',()=>{
 const s=create();
 const wrapped=act(s,'post',{walk:[['walk',15],['dress',0]]});
 assert.equal(wrapped.hero.hp,65);assert.ok(wrapped.hero.bound);assert.equal(wrapped.bag.roll,0);
 assert.equal(s.bag.roll,1);assert.ok(validate(wrapped));
 assert.throws(()=>act(wrapped,'trace',{walk:[['dress',0]]}));
 const padded=act(s,'alley',{walk:[['pad',0]]});
 const next=act(padded,'carry',{walk:[['carry',300]]});
 assert.equal(next.hero.hp,52);assert.equal(next.bag.roll,1);
 assert.equal(next.hero.energy,51);assert.ok(validate(next));
 assert.throws(()=>act(padded,'trace',{walk:[['pad',0]]}));
 assert.throws(()=>act(s,'alley',{walk:[['dress',200]]}));
});
test('Carrying next to full stamina is invariant under log compression',()=>{
 const s=create(),body={...s.hero,energy:99.5},copy={...body};
 for(let i=0;i<300;i++)applyStride(body,s.bag,'carry');
 follow(copy,s.bag,[['carry',300]]);
 assert.ok(Math.abs(body.energy-copy.energy)<1e-7);
 assert.ok(Math.abs(copy.energy-92.5)<1e-7);
});
const here=()=>({x:2,z:5,yaw:.1,pitch:.2,heading:2,step:150,walk:[['walk',150]],d:{note:'blue'}});
test('Actual footsteps replace route estimates, exhausted hands cannot sprint forever',()=>{
 const start=create(), s=act(start,'post',{walk:[['run',60],['walk',30]]});
 assert.equal(s.chapter,'c2');assert.equal(s.world.tick,4318);
 assert.ok(Math.abs(s.hero.energy-34.34)<.001);
 assert.equal(validate(s),true);
 assert.equal(act(start,'post').world.tick,4228+25*90);
 for(const walk of [[['run',330]],[['run',-1]],[['gift',60]],[['walk',1.4]]])
  assert.throws(()=>act(start,'post',{walk}));
 assert.throws(()=>act(start,'post',{walk:[],ticks:60}));
 const three=act(s,'trace',{walk:[['carry',30]]});
 assert.equal(three.world.tick,4348);
 assert.throws(()=>act(three,'radio',{walk:[]}));
});
test('Map checkpoint binds instance, chapter, entrance, action history and pose',()=>{
 const s=create(), local=here(), save=wrapField(s,local);
 assert.equal(validateField(save),true);
 const result=unpackField(JSON.parse(JSON.stringify(save)));
 assert.deepEqual(result.s,s); assert.deepEqual(result.local,local);
 assert.equal(walkTime(local.walk),150);
 for(const change of [v=>v.field.chapter='c2',v=>v.field.seq=23,v=>v.field.runId='other',v=>v.field.local.x=Infinity,
 v=>v.field.entry='x',v=>v.field.local.step=10,v=>v.field.local.d=[],v=>v.field.schema=2]){
   const bad=structuredClone(save);change(bad);assert.throws(()=>validateField(bad));
 }
 assert.equal(validateField(s),true);
 assert.ok(validateField(wrapField(s,{...local,low:true,muted:true})));
 assert.throws(()=>validateField(wrapField(s,{...local,muted:1})));
 assert.throws(()=>validateField(wrapField(s,{...local,low:true,d:{carry:true}})));
});
test('Cross-map save is one commit, fallback restores the last real position and same-run facts',()=>{
 const mem=new Map(),io={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 const store=()=>openStore(io,{mode:'fixture',slot:'field',validate:validateField});
 const a=store(),s=create();a.save(wrapField(s,here()));
 const x=act(s,'alley',{walk:here().walk});a.save(x);
 assert.deepEqual(unpackField(store().load()),{s:x,local:null});
 const saved=here();saved.d={carry:false,placed:[7,5]};a.save(wrapField(x,saved));
 assert.deepEqual(unpackField(store().load()).local.d,saved.d);
 const b=store();b.load();b.save(act(x,'carry',{walk:saved.walk}));
 const h=JSON.parse(mem.get(b.keys.head));mem.set(b.keys.banks[h.current.bank],'{bad');
 assert.deepEqual(unpackField(store().load()).local,saved);
});
