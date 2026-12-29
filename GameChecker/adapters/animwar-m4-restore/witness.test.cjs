'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {matches,rosterError,analyze}=require('./witness.cjs');
const archive=require('../../reports/M4-W/raw/ledger.json');

test('井台归档变异 · 同样写到井旁也不能无故认车或错记目击时间',()=>{
  const front=structuredClone(archive.observations[0]);
  const valid=o=>matches(o,14586,['井旁停着一辆缠蓝布的车。'],{well:14586},'well');
  assert.ok(valid(front));
  assert.ok(!valid({...front,story:['井旁那截蓝布我认得，院里的车到了。']}));
  assert.ok(!valid({...front,known:{well:14580}}));
  assert.ok(!valid({...front,events:front.events.concat(front.events)}));
  front.events[0].tick=14580;
  assert.ok(!valid(front));
});

test('人员归档变异 · 司机离场后返回、哨兵错误登车与名单缺尾分别定位',()=>{
  const people=structuredClone(archive.transport.people);
  assert.equal(rosterError(people),null);
  people.at(-1).claims.find(c=>c.id==='driver').owner='field';
  assert.deepEqual(rosterError(people),{step:36000,id:'driver',from:'exit',actual:'field',expected:'exit'});
  people.pop();
  assert.equal(rosterError(people).reason,'缺少终点');
  people.find(f=>f.step===10800).claims.find(c=>c.id==='guard').owner='mill24';
  assert.equal(rosterError(people).step,10800);
});

// Exercise full recalculation with archived manifests and compact synthetic
// observations. No chapter execution, no modification of archived files.
function fixture(){
  const people=structuredClone(archive.transport.people);
  const exits=archive.transport.log.filter(e=>['passExit','southExit'].includes(e.what));
  const load=step=>({step,saved:true,sameRun:true,exact:true});
  const loads=exits.flatMap(e=>[-1,0,1].map(n=>load(e.tick+n)));
  for(const {step} of loads){
    if(!people.some(f=>f.step===step))people.push({...people.findLast(f=>f.step<step),step});
    people.sort((a,b)=>a.step-b.step);
  }
  for(const row of people){
    row.main=row.step>=33318?'gone':'south';
    row.relay=row.step>=18642?'gone':'depart';
  }
  const observations=['none','heard','departure','turn','back','wall'].map(id=>{
    const departure=['departure','wall'].includes(id),turn=id==='turn',heard=departure||id==='heard';
    const visible=!['back','wall'].includes(id);
    const early=[];
    if(heard)early.push('院里响起了发动机声。');
    if(departure)early.push('粮车开动了。');
    if(turn)early.push('粮车从过秤房前拐上了横路。沿车辙能辨方向。');
    const lines=early.slice();
    if(visible)lines.push(departure||turn?'井旁那截蓝布我认得，院里的车到了。':'井旁停着一辆缠蓝布的车。');
    const frame=(step,story,known,detail)=>({step,story,known,heard,departure,turn,
      truck:'mill24',phase:'well',distance:31,visible,hit:id==='wall'?'wall':'truck',danger:false,blocked:false,
      events:detail?[{type:'witness',detail,tick:step}]:[]});
    const yard=frame(turn?11052:10824,early,{},turn?'truck':departure?'departure':'');
    yard.phase='depart';yard.visible=turn||departure;
    const before=frame(14582,early,{},'');
    const well=frame(14586,lines,visible?{well:14586}:{},visible?'well':'');
    const transfer=frame(14754,visible?[...lines,'搬粮的狼兵正把麻袋转到另一辆车上。']:lines,
      visible?{well:14586,hand:14754}:{},visible?'hand':'');
    transfer.porter=visible;transfer.carried=true;
    return {id,yard,yardLoad:load(yard.step),before,well,wellLoad:load(well.step),transfer};
  });
  return {people,loads,exits,observations};
}
test('恢复后只接受有依据的辨认、搬运与同局离场，不因重读重复结算',()=>{
  const data=fixture(),fail=raw=>analyze(raw).checks.filter(c=>!c.ok).map(c=>c.id);
  assert.deepEqual(fail(data),[]);
  for(const [rule,mutate] of [
    ['heard:well',r=>{r.observations[1].well.story[1]='井旁那截蓝布我认得，院里的车到了。'}],
    ['turn:source',r=>{r.observations[3].before.turn=false}],
    ['wall:well',r=>{r.observations[5].well.hit='truck'}],
    ['none:transfer',r=>{r.observations[0].transfer.events.push(...r.observations[0].well.events)}],
    ['back:transfer',r=>{r.observations[4].transfer.known.hand=14754}],
    ['departure:transfer',r=>{r.observations[2].wellLoad.sameRun=false}],
    ['restore',r=>{r.loads.splice(2,1)}],
    ['passExit',r=>{r.exits.push(r.exits[0])}],
    ['southExit',r=>{r.exits[1].who[0]='patient'}]
  ]){
    const raw=structuredClone(data);mutate(raw);
    assert.deepEqual(fail(raw),['witness:'+rule]);
  }
  data.observations.pop();
  assert.throws(()=>analyze(data),/缺少或重复/);
});
