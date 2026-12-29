'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {analyze}=require('./world.cjs');

// Minimal boundary traces for the Node rules. A real trajectory is acquired by
// tests/m4-probe.cjs from a separate Chrome profile, never imported from disk.
function trace(place='deck',mode='resume'){
  const start=18660,end=19400,warn=18720,hit=18900;
  const clear=['far','bank'].includes(place)?null:19000,closed=clear?clear+1:hit;
  const wait=mode==='wait'||mode==='split',wake=wait&&place!=='far'?warn:null;
  const edges=[warn,hit,...(clear?[clear,closed]:[])];
  const targets=[...new Set(edges.flatMap(t=>[t-1,t,t+1]))];
  const points=[start,...targets,end].map(tick=>({
    tick,phase:tick<warn?'open':tick<closed?'warning':'broken',
    slab:tick<closed,lane:tick<closed?'timber':'',east:true,westEnd:true,
    occupied:tick<clear,waiting:wait&&tick>start&&(!wake||tick<wake),
    wet:place==='ford'&&tick>start,cold:.8,energy:tick===start?80:70
  }));
  const events=[{type:'bridgeWarn',tick:warn},{type:'bridgeHit',tick:hit},{type:'bridgeClosed',tick:closed}];
  if(wake)events.splice(1,0,{type:'wakeBridge',tick:wake});
  if(place==='ford')events.unshift({type:'wet24',tick:start+1});
  return {id:place+'-'+mode,title:place,place,mode,start,end,warn,hit,clear,closed,wake,events,points,
    targets,saves:mode==='resume'?targets.slice():[],missed:[],faults:[],differences:0,first:null,
    waitSteps:wait?(wake||end)-start-(mode==='split'?15:0):0,started:mode==='split'?[start,start+30]:wait?[start]:[],stops:[]};
}
function matrix(deck=trace()){
  const cases=['deck','ford','bank','far'].flatMap(p=>['resume','walk','wait','split'].map(m=>trace(p,m)));
  cases[0]=deck;
  return {cases};
}
test('模式缺失或重复拒绝出具正常结果',()=>{
  const raw=matrix();
  raw.cases[1]=raw.cases[0];
  assert.throws(()=>analyze(raw),/缺失或重复/);
});
test('占位延迟、湿冷代价和远处连续等待合法，注入反例不污染原件',()=>{
  const raw=matrix();
  const before=JSON.stringify(raw);
  const result=analyze(raw);
  assert.deepEqual(result.checks.filter(x=>!x.ok),[]);
  assert.equal(result.cases[0].eventCounts.bridgeClosed,1);
  assert.deepEqual(result.calibration[0].detected,['world-deck-resume-once']);
  assert.equal(result.calibration[0].step,19002);
  assert.equal(JSON.stringify(raw),before);
});
test('原版事件重复与首次分歧保留原步号',()=>{
  const c=trace();
  c.first={tick:18721,keys:['bag']};c.differences=5;
  c.events.push({type:'bridgeClosed',tick:19007});
  const {checks}=analyze(matrix(c));
  assert.deepEqual(checks.filter(r=>!r.ok).map(r=>[r.id,r.step]),[
    ['world-deck-resume-same',18721],['world-deck-resume-once',19007]
  ]);
});
test('净空当步撤板和漏存必须报错，缺失读档不能通过校准',()=>{
  const c=trace();
  c.points.find(p=>p.tick===c.clear).slab=false;
  c.saves.splice(c.saves.indexOf(c.closed),1);
  const result=analyze(matrix(c));
  assert.deepEqual(result.checks.filter(r=>!r.ok).map(r=>[r.id,r.step]),[
    ['world-deck-resume-edges',19000],['world-deck-resume-restore',19001]
  ]);
  assert.deepEqual(result.calibration[0].detected,[]);
});
