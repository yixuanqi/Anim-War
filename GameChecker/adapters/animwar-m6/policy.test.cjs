'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {matrix,policy,plan,holdout,allowed}=require('./policy.cjs');
const {pairs}=require('../../core/explore.cjs');
const {replayEdits,match,coverage}=require('./study.cjs');
test('冻结配对和未参与反馈的保留路线严格分离',()=>{
  assert.equal(matrix.total,114);
  assert.equal(matrix.legal,405);
  assert.equal(new Set(matrix.rows.flatMap(pairs)).size,matrix.total);
  assert.ok(holdout().length===9&&holdout().every(r=>r.seed!==plan.seed&&
    !plan.factors.location.includes(r.location)&&!plan.factors.delay.includes(r.delay)));
  for(const kind of ['fixed','auto']){
    const a=policy(kind),b=policy(kind);
    for(let i=0;i<450;i++){
      const x=a.draw();
      assert.deepEqual(x,b.draw());
      assert.ok(x.actions.every(c=>c.frames>=1&&[...allowed(x.device),'pistol'].includes(c.op)));
      assert.ok(!plan.holdout.locations.includes(x.location));
      const gain={states:i%4,edges:i%9,orders:1,paths:0};
      a.accept(x,gain);b.accept(x,gain);
    }
  }
});
test('删减不能换实体、换原因或丢失触发前提',()=>{
  const a={rule:'overlap',entity:'board',cause:'clearance',precondition:'rising'};
  for(const key of Object.keys(a)){
    assert.equal(match(a,{hits:[{...a,[key]:'other'}]}),undefined);
  }
  const actions=[{op:'rise',frames:6},{op:'idle',frames:2}];
  const reduction={attempts:3,trace:[{attempt:1,op:'baseline',count:2},
    {attempt:2,op:'delete',index:1,count:1},{attempt:3,op:'frames',index:0,from:6,to:2}],
    actions:[{op:'rise',frames:2}]};
  replayEdits(actions,reduction);
  assert.equal(actions.length,2);
  reduction.actions[0].frames=1;
  assert.throws(()=>replayEdits(actions,reduction));
});
test('仅有请求但状态不符的组合不计入覆盖，跨轮重复不放大独立缺陷',()=>{
  const spec=policy('fixed').draw();
  const hit={rule:'overlap',entity:'board',cause:'clearance',precondition:'rising',step:22,severity:1};
  const result={states:['a'],edges:[],paths:[],orders:[],initial:{tick:0,seed:plan.gameSeed,storageKeys:0,
    activated:false,locked:false,mouseMode:'free'},
    end:{tick:22},steps:22,atBoundary:null,shotsTried:[],hitCount:3,
    groups:[{...hit,first:hit,worst:{...hit,severity:3},count:3}]};
  const summary=coverage([{spec,result},{spec,result}]);
  assert.equal(summary.pairs,0);
  assert.equal(summary.uniqueInputs,1);
  assert.equal(summary.groups.length,1);
  assert.equal(summary.groups[0].count,6);
  for(const change of [{activated:true},{locked:true},{mouseMode:'pending'}]){
    assert.throws(()=>coverage([{spec,result:{...result,initial:{...result.initial,...change}}}]));
  }
  result.initial.storageKeys=1;
  assert.throws(()=>coverage([{spec,result}]));
});
