'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {builds}=require('../animwar-m3/probe.cjs');
const {analyze,inspect,plans}=require('./focus.cjs');

// Isolated rule inputs. These records never go to the browser evidence store.
function fixture(plan){
  const s={tick:0,seed:38293,page:'',x:0,z:0,aim:0,move:0,ammo:4,shots:0,
    keys:[],axis:[0,0],pad:false,right:false,toggle:false,drag:false};
  const events={
    walk:[{type:'keydown',code:'KeyW'}],aim:[{type:'mousedown',button:2}],
    stop:[{type:'keyup',code:'KeyW'}],release:[{type:'mouseup',button:2}],
    switch:[{type:'blur'},{type:'focus'}],
    tap:[{type:'pointerdown',pointer:'touch',target:'KeyX'}],
    pad:[{type:'pointermove',pointer:'touch'}],end:[{type:'pointerup',pointer:'touch'}]
  };
  const rows=plan.actions.map(({op,frames=0})=>{
    if(op==='walk')s.keys=['KeyW'];
    if(op==='aim')s.right=true;
    if(op==='release')s.right=false;
    if(op==='tap')s.toggle=true;
    if(op==='pad'){s.pad=true;s.axis=[0,.9]}
    if(op==='switch')Object.assign(s,{page:'pause',keys:[],axis:[0,0],right:false,toggle:false,pad:false});
    if(op==='back')s.page='';
    const entry={...s},samples=[];
    for(let i=0;i<frames;i++){
      if(op==='hold'){s.x++;s.move=s.aim=1}
      if(op==='settle')s.aim=s.move=0;
      if(op!=='start'&&op!=='switch')s.tick++;
      samples.push({dtMs:op==='start'?0:34,...s});
    }
    return {op,entry,samples,exit:{...s},events:(events[op]||[]).map(e=>({...e,trusted:true}))};
  });
  return {id:plan.id,initial:{exit:{page:'start'}},actions:plan.actions,rows};
}
const raw=()=>({version:'TPS',sha256:builds.TPS[1],series:plans.map(p=>({
  id:p.id,trials:[fixture(p),fixture(p),fixture(p)]
}))});
const get=(record,op)=>record.rows.find(r=>r.op===op);

test('切页用例要求真实输入、正确的切页顺序以及实际发生的移动举枪',()=>{
  for(const p of plans){
    const t=fixture(p);
    assert.ok(inspect(t,p).ok);
    const e=get(t,p.touch?'tap':'aim').events[0];
    e.trusted=false;
    assert.equal(inspect(t,p).valid,false);
    e.trusted=true;
    get(t,'switch').events.reverse();
    assert.equal(inspect(t,p).valid,false);
    get(t,'switch').events.reverse();
    get(t,'hold').exit.x=0;
    assert.equal(inspect(t,p).valid,false);
  }
});
test('命中暂停计时泄漏、残留移动、误射、镜头未回落和摇杆未清空',()=>{
  const changes=[
    ['switch','暂停残留控制',{axis:[0,.02]}],
    ['switch','失焦未暂停',{tick:7}],
    ['back','恢复残留输入',{right:true}],
    ['settle','非预期射击',{shots:1}],
    ['settle','恢复残留输入',{x:6.1}]
  ];
  for(const [op,cause,fields] of changes){
    const p=plans[2],t=fixture(p),row=get(t,op);
    Object.assign(row.samples[0]||row.entry,fields);
    assert.equal(inspect(t,p).cause,cause);
  }
  const touch=plans[3],t=fixture(touch);
  get(t,'settle').exit.aim=.1;
  assert.equal(inspect(t,touch).cause,'举枪或移动未回落');
});
test('一次失败保留在三次复测中，拒绝缺少新上下文、无效时钟或换版资料',()=>{
  const source=raw();
  const clean=analyze(source);
  assert.ok(clean.checks.every(c=>c.ok&&c.detail.hidden===0));
  const sequence=source.series[1].trials;
  get(sequence[1],'settle').samples[0].ammo=3;
  const one=analyze(JSON.parse(JSON.stringify(source)));
  assert.deepEqual(one.checks.filter(c=>!c.ok).map(c=>c.id),['focus/menu']);
  assert.match(one.cases[1].actual,/2\/3/);
  get(sequence[2],'settle').samples[0].dtMs=68;
  assert.throws(()=>analyze(source),/时钟/);
  sequence.pop();
  assert.throws(()=>analyze(source));
  assert.throws(()=>analyze({...raw(),version:'W'}));
});
