import assert from 'node:assert/strict';

// Independent production expectations. No imports from chapters, saves or game physics.
const entryByExit={alley:'laundry',post:'postal',carry:'stretcher',trace:'tracks',radio:'signal',dark:'unlit',culvert:'shelter',ridge:'line'};
const spawnByExit={alley:[-6,16],post:[6,16]};
export function checkLanding(f,exit) {
  const entry=entryByExit[exit], [x,z]=spawnByExit[exit];
  assert.equal(f.chapter,'c2','chapter');
  assert.equal(f.entry,entry,'entry');
  assert.equal(f.s.entry,entry,'entry state');
  assert.ok(Math.hypot(f.x-x,f.z-z)<.45,'spawn mismatch');
}

export function checkField(s,origin,history) {
  const done=key=>history.includes(key), fork=done('alley')||done('post'), kiln=done('carry')||done('trace');
  assert.equal(s.runId,origin.runId,'run');
  assert.equal(s.mode,origin.mode,'mode');
  assert.deepEqual(s.origin,origin,'origin');
  assert.deepEqual(s.history,history,'committed order');
  assert.equal(s.costs.length,history.length,'ledger');
  const contact=done('radio')||done('ridge'),escorted=done('culvert');
  assert.equal(s.world.contact,contact,'signal');
  assert.equal(s.world.escort,escorted,'escort');
  assert.equal(s.chapter,escorted||done('ridge')?'c5':done('radio')||done('dark')?'c4':kiln?'c3':fork?'c2':'c1','chapter');
  const last=history.findLast(id=>id in entryByExit);
  assert.equal(s.entry,entryByExit[last]??'fork','entry');
  if(done('align'))assert.ok(done('fold')&&done('echo')&&done('watch'));
  if(done('turn'))assert.ok(done('align'));
  assert.equal(s.ending,done('turn')?'truth':done('home')?'home':done('stay')?contact?'reply':'vigil':null);
  assert.deepEqual(s.proof,done('readRoster')?['roster']:[],'roster copy');
  for(const [flag,value] of Object.entries({
    roster:done('readRoster'),receipt:done('readRoster')&&done('post'),
    fold:done('fold'),echo:done('echo'),kiln:done('carry'),message:done('trace'),
    watch:done('watch'),aligned:done('align'),escort:escorted,answer:contact
  }))assert.equal(s.known.includes(flag),value,flag);
  assert.equal(s.known.length,new Set(s.known).size,'duplicated knowledge');
  assert.equal(s.people.xiaohuai,done('carry')?'kiln':'unknown','xiaohuai');
  assert.equal(s.people.laobai,done('trace')?'message':'unknown','laobai');
  // No medicine, shots or pickups on these field routes.
  assert.equal(s.hero.hp,origin.hero.hp,'hp');
  assert.equal(s.hero.ammo,origin.hero.ammo,'ammunition');
  assert.deepEqual(s.bag,origin.bag,'supplies');
  let tick=origin.tick,energy=origin.hero.energy;
  for(const {walk} of s.costs) {
    assert.ok(Array.isArray(walk),'route skipped real play');
    for(const [kind,n] of walk) {
      assert.ok(Number.isSafeInteger(n)&&n>0,'duration');
      const rate={rest:2,walk:.34,low:.34,carry:-.7,run:-10}[kind];
      assert.ok(Number.isFinite(rate),'mode');
      tick+=n;
      energy=Math.min(100,Math.max(0,energy+rate*n/30));
    }
  }
  assert.equal(s.world.tick,tick,'tick');
  assert.ok(Math.abs(s.hero.energy-energy)<1e-5,'energy');
  assert.equal(s.world.wet,origin.wet&&tick<origin.dryAt,'wet clothing');
  assert.equal(s.world.aid,tick>=74700?'relay':'laundry','aid transfer');
  return tick;
}

export function checkCheckpoint(before,after) {
  assert.deepEqual(after.s,before.s,'campaign');
  assert.equal(after.carrying,before.carrying,'carrying');
  assert.deepEqual(after.d,before.d,'chapter data');
  for(const k of ['x','z','yaw'])assert.ok(Math.abs(before[k]-after[k])<1e-4,'checkpoint '+k);
  // Test harness advances at most a few frames while recovering pointer focus.
  assert.ok(after.tick>=before.tick&&after.tick<=before.tick+9,'checkpoint tick');
}
