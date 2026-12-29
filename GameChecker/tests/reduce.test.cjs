'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {reduce,groupFindings}=require('../core/reduce.cjs');

test('先验证原轨迹，再分段删除、缩短持续帧，成功记录可以重建最短已知输入',async()=>{
  const source=[{key:'look'},{key:'walk',frames:7},{key:'aim',frames:17,button:{id:2}},{key:'blur'}];
  const before=structuredClone(source),calls=[];
  const goal=steps=>steps.some(s=>s.key==='aim'&&s.frames>=4)&&steps.at(-1)?.key==='blur';
  const r=await reduce(source,async steps=>{
    assert.ok(steps.length);
    calls.push(structuredClone(steps));
    const ok=goal(steps);
    const aim=steps.find(s=>s.key==='aim');
    if(aim)aim.button.id=-1;
    steps.length=0;
    return ok;
  });
  assert.deepEqual(source,before);
  assert.deepEqual(calls[0],source);
  assert.deepEqual(r.actions,[{key:'aim',frames:4,button:{id:2}},{key:'blur'}]);
  assert.equal(r.attempts,calls.length);
  assert.equal(r.limited,false);
  assert.deepEqual(r.trace.slice(0,2),[
    {attempt:1,op:'baseline',count:4},{attempt:2,op:'delete',index:0,count:2}
  ]);
  const replay=structuredClone(source);
  for(const edit of r.trace){
    if(edit.op==='delete')replay.splice(edit.index,edit.count);
    if(edit.op==='frames'){
      assert.equal(replay[edit.index].frames,edit.from);
      assert.ok(edit.to<edit.from&&edit.to>0);
      replay[edit.index].frames=edit.to;
    }
    assert.deepEqual(replay,calls[edit.attempt-1]);
    assert.ok(goal(replay));
  }
  assert.deepEqual(replay,r.actions);
  assert.deepEqual(await reduce(source,goal),r);
  r.actions[0].button.id=0;
  assert.deepEqual(source,before);
});

test('等待时刻不单调，二分错过的狭窄触发窗口仍可命中',async()=>{
  const r=await reduce([{frames:19}],async ([a])=>[4,19].includes(a.frames));
  assert.deepEqual(r.actions,[{frames:4}]);
  assert.equal(r.limited,false);
});

test('持续帧变化后再次尝试删除先前必要的操作',async()=>{
  const r=await reduce([{key:'look'},{key:'hold',frames:9}],steps=>{
    const hold=steps.find(a=>a.key==='hold');
    return !!hold&&(hold.frames===3||(steps.length===2&&hold.frames>3));
  });
  assert.deepEqual(r.actions,[{key:'hold',frames:3}]);
  assert.equal(r.trace.at(-1).op,'delete');
});

test('限额含首次调用，只返回验证过的结果，单项输入不尝试清空',async()=>{
  const original=[{frames:Number.MAX_SAFE_INTEGER}];
  const seen=[];
  const r=await reduce(original,steps=>{
    assert.equal(steps.length,1);
    assert.ok(Number.isSafeInteger(steps[0].frames));
    seen.push(steps[0].frames);
    return steps[0].frames>=10;
  },{limit:6});
  assert.equal(r.limited,true);
  assert.equal(seen.length,6);
  assert.equal(r.attempts,seen.length);
  assert.equal(r.actions[0].frames,seen.at(-1));
  const one=await reduce([{key:'tap'}],steps=>steps.length===1,{limit:1});
  assert.equal(one.attempts,1);
  assert.equal(one.limited,false);
  const skip=await reduce([{key:'tap'},{key:'blur'}],()=>true,{limit:1});
  assert.equal(skip.attempts,1);
  assert.equal(skip.limited,true);
  assert.equal(skip.actions.length,2);
  const exact=await reduce([{frames:2}],()=>true,{limit:2});
  assert.equal(exact.actions[0].frames,1);
  assert.equal(exact.limited,false);
});

test('无法复现或判据报错时停止，拒绝空序列和非法帧数',async()=>{
  let n=0;
  const probe=async()=>{n++;return false};
  const source=[{key:'hold',frames:6}];
  for(const bad of [null,[],[null],['hold'],[{key:undefined}],[{x:Infinity}],
    ...[0,-1,1.2,NaN,'1',null,Number.MAX_SAFE_INTEGER+1].map(frames=>[{frames}])])
    await assert.rejects(reduce(bad,probe));
  for(const limit of [0,-1,1.5,Infinity,'5'])await assert.rejects(reduce(source,probe,{limit}));
  assert.equal(n,0);
  await assert.rejects(reduce(source,probe),/原始输入/);
  assert.equal(n,1);
  await assert.rejects(reduce(source,()=>1),/布尔/);
  await assert.rejects(reduce(source,async s=>{
    if(s[0].frames===1)throw Error('场景不可用');
    return true;
  }),/场景不可用/);
});

test('按规则、实体、原因三字段稳定分组，保存首次与最高严重度完整样本',()=>{
  const first={rule:'A/B',entity:'C',cause:'D',severity:3,step:80,extra:{route:'X'}};
  const other={...first,rule:'A',entity:'B/C'};
  const worst={...first,severity:9,step:9,extra:{route:'Y'}};
  const source=[first,other,worst,{...worst,step:10},{...first,cause:'E'},
    {...first,entity:2},{...first,entity:'2'}];
  const before=structuredClone(source);
  const groups=groupFindings(source);
  assert.equal(groups.length,5);
  assert.deepEqual(groups[0],{rule:first.rule,entity:'C',cause:'D',count:3,first,worst});
  assert.equal(groups[1].first,other);
  assert.equal(groups[1].worst,other);
  assert.deepEqual(source,before);
  assert.deepEqual(groupFindings([]),[]);
  for(const bad of [{rule:null},{entity:''},{cause:undefined},{severity:NaN},{step:-1},{step:1.2}])
    assert.throws(()=>groupFindings([{...first,...bad}]));
});
