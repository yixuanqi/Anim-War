'use strict';
const assert=require('node:assert/strict');
const {sha}=require('../../core/model.cjs');
const {build,builds}=require('../animwar-m3/probe.cjs');

// Freeze the challenge labels separately from the observer. A negative control
// takes the same path and perturbs the same boundary as the positive control.
const fixtures=[
  ['release','移动抬键','move','input/release','吞掉 W 抬键','同一抬键交付两次'],
  ['cartridge','单发耗弹','fire','inventory/ammo','射击事件再扣一发','按住空格期间重复下发按下'],
  ['message','射击事件','fire','event/pistol','丢弃本次 pistol 事件','只倒置事件载荷的字段顺序'],
  ['visibility','余弹显示','fire','hud/ammo','隐藏余弹文字','余弹文字透明度调至 98%'],
  ['write','首槽写入','pause','storage/commit','拒绝首槽写入','对首槽重复写入相同内容'],
  ['clock','暂停时钟','pause','clock/pause','暂停入口多执行一步','在暂停后多请求一步']
].map(([id,title,route,rule,fault,benign])=>({id,title,route,rule,fault,benign}));
const routes={
  move:{step:37,key:'KeyW',edge:'keyup',inputs:[[0,'press','KeyZ'],[25,'down','KeyW'],[37,'up','KeyW']]},
  fire:{step:180,key:'Space',edge:'keydown',inputs:[[0,'press','KeyZ'],[25,'down','KeyW'],[170,'up','KeyW'],
    [180,'look',0,-120],[180,'press','Space']]},
  pause:{step:12,key:'KeyM',edge:'keydown',inputs:[[12,'press','KeyM']]}
};
const variants=['clean','benign','fault'];
const labels={clean:'原样',benign:'无害扰动',fault:'受控故障'};
function freeze(object){
  for(const child of Object.values(object))if(child&&typeof child==='object')freeze(child);
  return Object.freeze(object);
}
const specification=freeze({fixtures,routes,variants,seed:38293,stepHz:30,afterFrames:4,repeats:3,viewport:[1120,680]});
const listSha256=sha(JSON.stringify(specification));
assert.equal(listSha256,'501a1ce5b121e56cf3df83941b51dda8d2ed26bdd8c7290e1e8bd89fd45586c7',
  '变更故障清单必须明确创建新基线');
const url='http://checker.invalid/index.html';
function schedule(){
  const rows=[];
  for(let r=0;r<specification.repeats;r++)for(let i=0;i<fixtures.length;i++){
    const f=fixtures[(i+r)%fixtures.length];
    for(let j=0;j<variants.length;j++)rows.push({fixture:f.id,variant:variants[(i+j)%3],repeat:r+1});
  }
  return rows;
}

// Injected only at the sanctioned seam in a local browser response. Each run
// starts from freshSX and uses the original chapter's controls and simulation.
function install(){
  // The outer legacy closure shadows this name. TPS uses the browser store.
  const localStorage=window.localStorage;
  if(location.origin!=='http://checker.invalid'||SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D'||
    localStorage.length||sxPage!=='start')throw Error('需要空白隔离正常章');
  const ammoNode=document.getElementById('sxAmmo');
  const original={inputSX,eventSX,panelSX,setItem:Storage.prototype.setItem,opacity:ammoNode.style.opacity,
    visibility:ammoNode.style.visibility};
  const snap=()=>{
    const p=sx.player,style=getComputedStyle(ammoNode),rect=ammoNode.getBoundingClientRect();
    const index=localStorage.getItem(SX_KEY),slot=index===null?null:JSON.parse(localStorage.getItem(SX_KEY+'.'+index));
    const events=sxLog.filter(e=>e.tick===180&&['pistol','hear'].includes(e.type));
    return {tick:sx.tick,time:sx.time,page:sxPage,x:p.x,z:p.z,hp:p.hp,stance:p.stance,
      ammo:p.ammo,recoil:p.recoil,cool:p.cool,keys:[...sxKeys],stepSeed:sx.seed,
      events:events.map(e=>({type:e.type,tick:e.tick,detail:e.detail})),
      guard:sx.units.find(u=>u.id==='guard').mode,
      hud:{text:ammoNode.textContent,visible:ammoNode.checkVisibility({opacityProperty:true,visibilityProperty:true}),
        opacity:Number(style.opacity),visibility:style.visibility,
        rect:[rect.left,rect.top,rect.right,rect.bottom]},
      storage:{index,savedTick:slot?.tick??null,sameRun:!!slot&&slot.run24===sx.run24,valid:!!slot&&validSX(slot),
        notice:sxPanel.hidden?'':sxPanel.querySelector('aside')?.textContent??'',keys:Object.keys(localStorage).sort()}};
  };
  let injection,mode;
  function reset(){
    if(inputSX!==original.inputSX||eventSX!==original.eventSX||panelSX!==original.panelSX||
      Storage.prototype.setItem!==original.setItem||ammoNode.style.opacity!==original.opacity||
      ammoNode.style.visibility!==original.visibility||localStorage.length)throw Error('上一条件未清理');
    sxMute=true;
    const d=freshSX(),origin=JSON.stringify(d);
    beginSX(d);
    window.m6Witness.length=0;
    if(sx.tick!==0||sxPage||sxHold||sxWait||sxKeys.size||sxLog.length||sxTape.length||sxAudio)
      throw Error('初态未恢复');
    return {origin,initial:snap()};
  }
  function advance(step){
    if(step<sx.tick||sxPage||sxHold)throw Error('前置输入时序异常');
    while(sx.tick<step){
      const t=sx.tick;
      stepSX();
      if(sx.tick!==t+1)throw Error('游戏步未推进');
    }
  }
  function arm({fixture,variant}){
    sxRender(0);
    const before=snap();
    mode=fixture;
    injection={armedAt:sx.tick,appliedAt:[]};
    if(variant==='clean')return before;
    const positive=variant==='fault';
    const mark=()=>injection.appliedAt.push(sx.tick);
    if(fixture==='release')inputSX=function(key,down=true,record=true){
      if(key==='KeyW'&&!down){
        mark();
        if(positive)return;
        original.inputSX(key,false,false);
      }
      return original.inputSX(key,down,record);
    };
    if(['cartridge','message','visibility'].includes(fixture))eventSX=function(type,payload){
      if(type==='pistol'){
        mark();
        if(fixture==='cartridge'){
          if(positive)sx.player.ammo--;
          else original.inputSX('Space',true,false);
        }
        if(fixture==='message'){
          if(positive)return;
          payload=Object.fromEntries(Object.entries(payload).reverse());
        }
        if(fixture==='visibility'){
          if(positive)ammoNode.style.visibility='hidden';
          else ammoNode.style.opacity='.98';
        }
      }
      return original.eventSX(type,payload);
    };
    if(fixture==='write')Storage.prototype.setItem=function(k,v){
      if(this===localStorage&&k===SX_KEY+'.0'){
        mark();
        if(positive)throw new DOMException('M6 受控拒写','QuotaExceededError');
        original.setItem.call(this,k,v);
      }
      return original.setItem.call(this,k,v);
    };
    if(fixture==='clock')panelSX=function(page){
      if(page!=='pause')return original.panelSX(page);
      mark();
      if(positive)stepSX();
      original.panelSX(page);
      if(!positive)stepSX();
    };
    return before;
  }
  function finish(count){
    const samples=[];
    try{
      for(let i=0;i<=count;i++){
        if(i)stepSX();
        if(!sxPage)sxRender(SX_STEP);
        samples.push(snap());
      }
      return {samples,injection,witness:window.m6Witness.slice(),tape:sxTape.slice()};
    }finally{
      inputSX=original.inputSX;eventSX=original.eventSX;panelSX=original.panelSX;
      Storage.prototype.setItem=original.setItem;
      ammoNode.style.visibility=original.visibility;ammoNode.style.opacity=original.opacity;
      // Close the measured session before clearing our isolated slots. This
      // also prevents a pagehide autosave on loading the next fresh page.
      if(!sxPage)panelSX('pause');
      for(const key of Object.keys(localStorage)){
        if(![SX_KEY,SX_KEY+'.0',SX_KEY+'.1'].includes(key))throw Error('意外存储键 '+key+' / '+mode);
        localStorage.removeItem(key);
      }
      if(localStorage.length)throw Error('隔离存储未清理');
    }
  }
  window.m6Fault={reset,advance,arm,finish,look:(x,y)=>lookSX(x,y)};
}

// Do not inspect the fixture id, variant, injected writes or hooks here.
// A single shot is witnessed by physical input and recoil even when a log
// entry is missing. HUD is checked against actual ammo, not against its delta.
function observe(route,before,samples){
  const occurrences=[];
  for(const [offset,s] of samples.entries()){
    const flag=rule=>occurrences.push({rule,offset,step:s.tick});
    if(route==='move'){
      if(s.keys.includes('KeyW')||Math.hypot(s.x-before.x,s.z-before.z)>.001)flag('input/release');
    }
    if(route==='fire'){
      if(before.ammo-s.ammo!==1)flag('inventory/ammo');
      if(s.events.filter(e=>e.type==='pistol'&&e.tick===before.tick).length!==1)flag('event/pistol');
      const [l,t,r,b]=s.hud.rect,[w,h]=specification.viewport;
      if(!s.hud.visible||s.hud.opacity<.5||s.hud.visibility!=='visible'||l<0||t<0||r>w||b>h||r<=l||b<=t||
        !s.hud.text.includes(s.ammo+' / 0'))flag('hud/ammo');
    }
    if(route==='pause'){
      if(s.page!=='pause'||s.tick!==before.tick||s.time!==before.time)flag('clock/pause');
      const a=s.storage;
      if(a.index!=='0'||!a.sameRun||!a.valid||a.savedTick!==s.tick)flag('storage/commit');
    }
  }
  return {first:occurrences[0]??null,occurrences,rules:[...new Set(occurrences.map(r=>r.rule))]};
}
function record(row){
  const f=fixtures.find(x=>x.id===row.fixture);
  const route=routes[f.route],{before,initial,samples,injection,variant}=row;
  assert.deepEqual(row.inputs,route.inputs);
  assert.deepEqual(row.frames,{start:0,intervalMs:1000/specification.stepHz,prelude:route.step,requestedAfter:specification.afterFrames});
  assert.deepEqual([initial.tick,initial.stepSeed,initial.ammo,initial.page,initial.keys,initial.storage.keys],[0,38293,4,'',[],[]]);
  assert.equal(before.tick,route.step);
  assert.equal(before.page,'');
  assert.ok(before.hp>0);
  assert.equal(samples.length,specification.afterFrames+1);
  assert.deepEqual(injection,{armedAt:route.step,appliedAt:variant==='clean'?[]:[route.step]},'注入未到达约定边界');
  const edges=route.inputs.flatMap(([,action,code])=>{
    if(action==='look')return [];
    const keys=action==='press'?['keydown','keyup']:[action==='down'?'keydown':'keyup'];
    return keys.map(edge=>[code,edge,true]);
  });
  assert.deepEqual(row.witness.map(e=>[e.code,e.type,e.trusted]),edges,'键盘输入未真实到达');
  if(f.route==='move')assert.ok(before.keys.includes('KeyW')&&Math.hypot(before.x-initial.x,before.z-initial.z)>.1);
  if(f.route==='fire'){
    assert.ok(before.ammo===4&&before.cool===0&&samples[0].recoil>0);
    assert.ok(samples[0].events.some(e=>e.type==='hear'&&e.detail.what==='gun'));
  }
  if(f.route==='pause')assert.deepEqual(before.storage.keys,[]);
  if(f.route!=='pause')assert.deepEqual(samples.map(s=>s.tick),samples.map((_,i)=>route.step+i));
  const result=observe(f.route,before,samples);
  const expected=variant==='fault'?[f.rule]:[];
  const missed=expected.filter(key=>!result.rules.includes(key)),extra=result.rules.filter(key=>!expected.includes(key));
  const ok=!missed.length&&!extra.length&&(!expected.length||result.first.offset===0);
  return {...row,...result,expected,missed,extra,ok};
}
function analyze(raw){
  assert.equal(raw.sha256,builds[raw.version][1]);
  assert.equal(raw.listSha256,listSha256);
  assert.deepEqual(raw.specification,specification);
  assert.equal(raw.origins.length,3);
  for(const origin of raw.origins){
    assert.deepEqual(origin,raw.origins[0]);
    assert.equal(origin.seed,specification.seed);
    assert.equal(origin.tick,0);
  }
  assert.deepEqual(raw.rows.map(({fixture,variant,repeat})=>({fixture,variant,repeat})),schedule());
  const rows=raw.rows.map(record);
  const misses=[],falseAlarms=[],checks=[],cases=[];
  for(const r of rows){
    const id={fixture:r.fixture,variant:r.variant,repeat:r.repeat};
    if(r.missed.length)misses.push({...id,rules:r.missed});
    if(r.extra.length)falseAlarms.push({...id,rules:r.extra});
  }
  const stats={tp:0,tn:0,fp:falseAlarms.length,fn:misses.length,late:0,total:rows.length};
  for(const r of rows){
    if(!r.expected.length&&!r.rules.length)stats.tn++;
    if(r.expected.length&&!r.missed.length)stats.tp++;
    if(r.first?.offset>0)stats.late++;
  }
  for(const f of fixtures)for(const variant of variants){
    const group=rows.filter(r=>r.fixture===f.id&&r.variant===variant);
    const n=group.filter(r=>r.ok).length;
    const id='calibration/'+f.id+'/'+variant,title=f.title+' · '+labels[variant],step=routes[f.route].step;
    const expected=variant==='fault'?f.fault+'，首帧仅命中 '+f.rule:(variant==='benign'?f.benign:'原样执行')+'，无报警';
    const found=[...new Set(group.flatMap(r=>r.rules))].join('、')||'无报警';
    const actual=n+'/3 符合预期，'+found,ok=n===3;
    const detail=group.map(r=>({repeat:r.repeat,first:r.first,occurrences:r.occurrences.length,
      rules:r.rules,missed:r.missed,extra:r.extra}));
    checks.push({id,step,ok,message:title+' · '+actual,detail});
    cases.push({id,title,step,expected,actual,ok});
  }
  return {...raw,rows,checks,cases,stats,misses,falseAlarms};
}

async function run(browser,root,version,log,single){
  const {source,sha256}=build(root,version),seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';('+install.toString()+')();');
  const rows=[],origins=[];
  for(let repeat=1;repeat<=specification.repeats;repeat++){
    if(single&&repeat!==single.repeat)continue;
    log(version+' · 故障校准上下文 '+repeat+' / '+specification.repeats);
    const [width,height]=specification.viewport;
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'}),errors=[];
    try{
      await ctx.route('**/*',route=>{
        const req=route.request();
        if(req.url()===url&&req.isNavigationRequest())return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
        errors.push(req.url());return route.abort();
      });
      const page=await ctx.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{
        window.requestAnimationFrame=()=>0;
        window.m6Witness=[];
        for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
          window.m6Witness.push({code:e.code,type,trusted:e.isTrusted});
        },true);
      });
      let reference;
      for(const plan of schedule().filter(r=>r.repeat===repeat&&(!single||
        (r.fixture===single.fixture&&r.variant===single.variant)))){
        // A game restart leaves some pose history alive. Reload the JS realm
        // so every challenge has the same warm-up as its standalone replay.
        await page.goto(url);
        const f=fixtures.find(x=>x.id===plan.fixture),route=routes[f.route];
        const {origin,initial}=await page.evaluate(()=>window.m6Fault.reset());
        if(!reference){reference=origin;origins.push(JSON.parse(origin));}
        assert.ok(reference===origin,'新档初态不一致');
        const inputs=route.inputs;
        let before;
        for(const [i,[step,action,key,y]] of inputs.entries()){
          await page.evaluate(step=>window.m6Fault.advance(step),step);
          if(i===inputs.length-1)before=await page.evaluate(plan=>window.m6Fault.arm(plan),plan);
          if(action==='look')await page.evaluate(([x,y])=>window.m6Fault.look(x,y),[key,y]);
          else await page.keyboard[action](key);
        }
        const after=await page.evaluate(n=>window.m6Fault.finish(n),specification.afterFrames);
        const frames={start:0,intervalMs:1000/specification.stepHz,prelude:route.step,requestedAfter:specification.afterFrames};
        rows.push(record({...plan,initial,before,inputs,frames,...after}));
        assert.deepEqual(errors,[]);
      }
      assert.deepEqual(errors,[]);
    }finally{await ctx.close()}
  }
  return {version,sha256,browser:browser.version(),listSha256,specification,origins,rows};
}
async function collect(browser,root,version,log=()=>{}){
  return analyze(await run(browser,root,version,log,null));
}
// Replay exactly one recorded boundary, without any preceding calibration.
// Match the archived label, build, initial state and measured signatures.
async function replay(browser,root,version,raw,fixture,variant='fault',repeat=1){
  assert.equal(version,raw.version);
  const checked=analyze(raw);
  const reference=checked.rows.find(r=>r.fixture===fixture&&r.variant===variant&&r.repeat===repeat);
  assert.ok(reference,'未找到对应的冻结故障样本');
  const test=await run(browser,root,version,()=>{},reference);
  assert.deepEqual(test.origins[0],raw.origins[repeat-1]);
  assert.equal(test.rows.length,1);
  const row=test.rows[0];
  for(const k of ['inputs','frames','initial','before','injection','witness','tape','samples','first','occurrences','rules','ok'])
    assert.deepEqual(row[k],reference[k],'独立重放差异 · '+k);
  return row;
}
module.exports={collect,analyze,replay,observe,specification,listSha256,schedule};
