import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chapterEntry} from '../core/fixtures.mjs';
import {available,act,validate} from '../core/campaign.mjs';
import {scene} from '../core/scene.mjs';

test('Every c2 entry under all three carry-in profiles is playable without grants',()=>{
  const entries=[[],['readRoster'],['fold'],['fold','readRoster'],['readRoster','fold']];
  for(const profile of ['early','ford','late'])for(const exit of ['alley','post'])for(const prefix of entries){
    const s=chapterEntry({chapter:'c2',runId:'dev',commands:[...prefix,exit],profile});
    assert.equal(s.entry,exit==='post'?'postal':'laundry');
    assert.equal(s.known.includes('receipt'),exit==='post'&&prefix.includes('readRoster'));
    assert.equal(s.hero.hp,s.origin.hero.hp);
    assert.equal(s.bag.roll,s.origin.bag.roll);
    assert.ok(available(s).includes('trace'));
    assert.equal(validate(act(s,'trace')),true);
    if(profile==='late'){
      assert.equal(s.world.bridge,'broken');
      assert.equal(s.bag.roll,0);
      assert.ok(!scene(s).prompt.includes('正把毯角'));
    }
    if(profile==='ford'){
      assert.equal(s.origin.wet,true);assert.equal(s.world.wet,false);
    }
  }
});

test('Cannot invent a chapter entry or transfer a study into a live session',()=>{
  const spec={chapter:'c2',runId:'chapter-test'};
  for(const commands of [[],['echo'],['alley','echo'],['readRoster','post','trace']])
    assert.throws(()=>chapterEntry({...spec,commands}));
  const s=chapterEntry({...spec,mode:'play',commands:['post']});
  assert.equal(s.mode,'fixture');
  assert.throws(()=>validate({...s,mode:'play'}));
});
