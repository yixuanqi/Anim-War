import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sightline} from './road.mjs';
import {supply,pace,speedFactor,validArea} from './expedition.mjs';

test('both lanes allow a loaded crossing in the dark even if injured and exhausted',()=>{
  const seconds=5.15/(1.6*speedFactor({hits:2,energy:0,bound:false}));
  assert(seconds<12.5);
  for(const [x,start] of [[6,14.5],[-6,5.5]]){
    for(let n=0;n<seconds*30;n++){
      const z=-11.41-(n/30)/seconds*5.13;
      assert.equal(sightline(x,z,start+n/30,false).danger,false);
    }
    for(let n=0;n<540;n++){
      assert.equal(sightline(x,-14,n/30,true).danger,false);
      assert.equal(sightline(x,-10,n/30,false).danger,false);
      assert.equal(sightline(x,-18.5,n/30,false).danger,false);
    }
  }
});
test('coat, padding and unbound injuries change carrying endurance',()=>{
  const energy=(bag,hits=0,bound=false)=>{
    const body={hits,bound};
    pace(body,bag,'carry',true,10,60);
    return +body.energy.toFixed(3);
  };
  assert.equal(energy({}),40.6);
  assert.equal(energy({coat:true}),45.4);
  assert.equal(energy({coat:true,padding:true}),51.5);
  assert.equal(energy({coat:true},1),42.8);
  assert.equal(energy({coat:true},1,true),45.4);
});
test('injury never heals, a single ration cannot be spent twice, exhausted walkers remain mobile',()=>{
  const bag={water:1,food:true},body={hits:0,hp:10,energy:0,cold:.9};
  supply(body,bag,'hit');
  assert.equal(body.hp,1);
  assert(speedFactor(body)>.5&&speedFactor(body)<.65);
  for(const [action,energy] of [['drink',38],['meal',86],['soup',100]]){
    supply(body,bag,action);
    assert.equal(body.energy,energy);
    assert.throws(()=>supply(body,bag,action));
  }
  assert.equal(body.cold,0);
});
test('local patrol records accept only bounded numeric and boolean values',()=>{
  assert(validArea({off:1,cut:true}));
  for(const a of [{off:Infinity},{cut:'false'},{foo:{}},[],{a:NaN},{__proto__:null},null]){
    assert(!validArea(a));
  }
});
