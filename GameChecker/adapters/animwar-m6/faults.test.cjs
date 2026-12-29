'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {builds}=require('../animwar-m3/probe.cjs');
const {specification,listSha256,schedule,analyze,observe}=require('./faults.cjs');

test('故障清单冻结，每组有三种条件，三个上下文逐组轮换次序',()=>{
  const plans=schedule();
  assert.equal(plans.length,54);
  assert.throws(()=>specification.routes.fire.inputs[0].pop());
  assert.throws(()=>{specification.fixtures[2].rule='other'});
  for(const f of specification.fixtures){
    const orders=[];
    for(let i=1;i<=3;i++){
      const v=plans.filter(r=>r.fixture===f.id&&r.repeat===i).map(r=>r.variant);
      assert.deepEqual(v.slice().sort(),['benign','clean','fault']);
      orders.push(v.join());
    }
    assert.equal(new Set(orders).size,3);
  }
});

test('同一次实射分别检查弹量、事件、显示。观察器不读取注入标签',()=>{
  const before={tick:180,ammo:4},hud={visible:true,opacity:.98,visibility:'visible',rect:[1,1,80,30],text:'3 / 0'};
  const event={type:'pistol',tick:180},s={tick:180,events:[event],ammo:3,hud};
  const measure=(...rest)=>observe('fire',before,[s,...rest]);
  assert.equal(measure().first,null);
  const fault={...s,ammo:2,hud:{...hud,text:'2 / 0'}};
  assert.deepEqual(measure(fault,fault).first,{offset:1,step:180,rule:'inventory/ammo'});
  assert.deepEqual(measure(fault,fault).rules,['inventory/ammo']);
  assert.equal(measure(fault,fault).occurrences.length,2);
  assert.deepEqual(measure({...s,events:[]}).rules,['event/pistol']);
  assert.deepEqual(measure({...s,events:[event,event]}).rules,['event/pistol']);
  assert.deepEqual(measure({...s,hud:{...hud,visible:false}}).rules,['hud/ammo']);
  assert.deepEqual(measure({...s,hud:{...hud,rect:[-1,1,80,30]}}).rules,['hud/ammo']);
});

test('暂停后合法重写与时间漂移分开判断，按键复位不掩盖位移',()=>{
  const before={tick:12,time:940+12/90,x:2,z:5};
  const s={...before,page:'pause',storage:{index:'0',valid:true,sameRun:true,savedTick:12}};
  assert.equal(observe('pause',before,[s]).first,null);
  assert.deepEqual(observe('pause',before,[{...s,storage:{...s.storage,sameRun:false}}]).rules,['storage/commit']);
  assert.deepEqual(observe('pause',before,[{...s,tick:13,storage:{...s.storage,savedTick:13}}]).rules,['clock/pause']);
  assert.deepEqual(observe('move',before,[{...s,keys:[],x:2.1}]).rules,['input/release']);
  assert.equal(observe('move',before,[{...s,keys:[]}]).first,null);
});

// These in-memory vectors are deliberately all healthy, even in the labelled
// positive cases. They must produce misses and can never certify a game run.
function vectors(){
  const rows=schedule().map(plan=>{
    const route=specification.fixtures.find(f=>f.id===plan.fixture).route;
    const {step,inputs}=specification.routes[route];
    const initial={tick:0,stepSeed:38293,ammo:4,page:'',keys:[],storage:{keys:[]},x:0,z:0};
    const before={...initial,tick:step,hp:52,x:1,cool:0,keys:route==='move'?['KeyW']:[]};
    const samples=Array.from({length:5},(_,i)=>({...before,tick:route==='pause'?step:step+i,keys:[],
      page:route==='pause'?'pause':'',storage:{index:'0',valid:true,sameRun:true,savedTick:step},
      events:[{type:'pistol',tick:step},{type:'hear',detail:{what:'gun'}}],ammo:3,recoil:1,
      hud:{visible:true,opacity:1,visibility:'visible',rect:[1,1,50,20],text:'3 / 0'}}));
    const witness=inputs.flatMap(([,action,code])=>action==='look'?[]:
      (action==='press'?['keydown','keyup']:['key'+action]).map(type=>({type,code,trusted:true})));
    return {...plan,initial,before,samples,witness,inputs,frames:{start:0,intervalMs:1000/30,prelude:step,requestedAfter:4},
      injection:{armedAt:step,appliedAt:plan.variant==='clean'?[]:[step]}};
  });
  return {version:'TPS',sha256:builds.TPS[1],origins:Array(3).fill({tick:0,seed:38293}),specification,listSha256,rows};
}
test('漏报、误报与未触发的实验分别处理，禁止用删掉的重复样本刷新结果',()=>{
  const raw=vectors();
  const group=raw.rows.find(r=>r.fixture==='visibility'&&r.variant==='benign');
  group.samples[1].hud.opacity=0;
  const result=analyze(raw);
  assert.equal(result.misses.length,18);
  assert.equal(result.falseAlarms.length,1);
  assert.deepEqual(result.falseAlarms[0].rules,['hud/ammo']);
  assert.equal(result.cases.find(c=>c.id==='calibration/visibility/benign').ok,false);
  const missing=vectors();missing.rows.pop();
  assert.throws(()=>analyze(missing));
  const detached=vectors();detached.rows.find(r=>r.variant==='fault').injection.appliedAt=[];
  assert.throws(()=>analyze(detached),/注入未到达/);
  const input=vectors();input.rows[1].witness[0].trusted=false;
  assert.throws(()=>analyze(input),/键盘输入/);
});
