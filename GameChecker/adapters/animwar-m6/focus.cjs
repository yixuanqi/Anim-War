'use strict';
const assert=require('node:assert/strict');
const {build,builds}=require('../animwar-m3/probe.cjs');
const {reduce}=require('../../core/reduce.cjs');

// Unlike DOM-dispatched exploration, the driver sends native browser input.
// Only the animation loop is stepped. Browser focus and pointer locks are live.
const plans=[
  ['before','移动举枪 · 切页前松右键','start walk aim hold release switch stop back settle'],
  ['menu','移动举枪 · 返回暂停菜单时松右键','start walk aim hold switch release stop back settle'],
  ['after','移动举枪 · 恢复运行后松右键','start walk aim hold switch back delay release stop settle'],
  ['touch','触屏 · 点瞄准并推住摇杆切页','start tap pad hold switch end back settle']
].map(([id,title,steps])=>({id,title,touch:id==='touch',actions:steps.split(' ').map(op=>{
  const frames={start:1,hold:6,switch:2,delay:2,settle:8}[op];
  return frames?{op,frames}:{op};
})}));
function init(){
  window.requestAnimationFrame=()=>0;
  const events=window.realInputM6=[];
  for(const type of ['focus','blur','pointerdown','pointermove','pointerup','pointercancel','mousedown',
    'mouseup','keydown','keyup','visibilitychange']){
    window.addEventListener(type,e=>{
      if((type==='focus'||type==='blur')&&e.target!==window)return;
      const el=e.target?.closest?.('button,#sxPad,canvas');
      events.push({type,trusted:e.isTrusted,code:e.code||'',button:e.button??null,pointer:e.pointerType||'',
        target:el?.dataset.act||el?.dataset.page||el?.id||'',x:e.clientX??null,y:e.clientY??null,
        hidden:document.hidden,atMs:Math.round(performance.now()*100)/100});
    },true);
  }
}
function install(){
  if(localStorage.length||SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D')throw Error('失焦采样须使用独立正常章新档');
  let t=1000;
  function state(){
    const p=sx.player;
    return {tick:sx.tick,seed:sx.seed,page:sxPage,x:p.x,z:p.z,view:p.view,pitch:p.pitch,
      armed:p.armed,aim:p.aim,move:p.move,ammo:p.ammo,
      shots:sxLog.filter(e=>e.type==='pistol').length,keys:[...sxKeys],axis:[...sxAxis],
      right:sxMouse,toggle:sxAim,pad:sxPadId!=null,drag:!!sxDrag,lock:!!document.pointerLockElement,
      hidden:document.hidden,focused:document.hasFocus(),mode:tpsMouseMode};
  }
  window.focusM6=frames=>{
    const entry=state(),samples=[];
    for(let i=0;i<frames;i++){
      const dtMs=sxLast?34:0;
      frameSX(t+=34);
      samples.push({dtMs,...state()});
    }
    return {entry,samples,events:window.realInputM6.splice(0),exit:state()};
  };
}
async function trial(browser,html,plan,actions=plan.actions){
  const {touch,id}=plan,viewport=touch?{width:844,height:390}:{width:1120,height:680};
  const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1,serviceWorkers:'block'});
  const url='https://checker.invalid/index.html',errors=[],rows=[];
  try{
    await ctx.route('**/*',r=>{
      if(r.request().isNavigationRequest()&&r.request().url()===url)
        return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push(r.request().url());
      return r.abort();
    });
    const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(6000);
    await page.addInitScript(init);
    await page.goto(url);
    const tap=async target=>{
      const r=await page.locator(target).boundingBox();
      assert.ok(r,'没有可见按钮 '+target);
      await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    };
    const sample=n=>page.evaluate(n=>window.focusM6(n),n);
    const initial=await sample(0);
    for(const {op,frames=0} of actions){
      switch(op){
        case 'start':
          if(touch)await tap('button[data-page=new]');
          else await page.locator('button[data-page=new]').click();
          await page.waitForTimeout(100);
          break;
        case 'walk':await page.keyboard.down('KeyW');break;
        case 'stop':await page.keyboard.up('KeyW');break;
        case 'aim':
          await page.mouse.move(viewport.width/2,viewport.height/2);
          await page.mouse.down({button:'right'});break;
        case 'release':await page.mouse.up({button:'right'});break;
        case 'tap':await tap('#sxTouch [data-act=KeyX]');break;
        case 'pad':{
          const r=await page.locator('#sxPad').boundingBox();
          const x=r.x+r.width/2,y=r.y+r.height/2;
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-38,id:1}]});
          break;
        }
        case 'end':await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});break;
        case 'switch':{
          await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
          const other=await ctx.newPage();
          await other.bringToFront();
          await page.waitForTimeout(80);
          await page.bringToFront();
          await other.close();
          await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:true});
          break;
        }
        case 'back':
          if(touch){
            if(await page.locator('button[data-page=back]').isVisible())await tap('button[data-page=back]');
          }else await page.keyboard.press('KeyM');
          break;
        case 'hold':case 'delay':case 'settle':break;
        default:throw Error('未知失焦操作 '+op);
      }
      rows.push({op,...await sample(frames)});
    }
    assert.deepEqual(errors,[]);
    return {id,viewport,actions,initial,rows};
  }finally{await ctx.close()}
}

const clean=s=>!s.right&&!s.toggle&&!s.pad&&!s.drag&&!s.keys.length&&s.axis.every(x=>x===0);
const samePos=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-6;
function inspect(record,plan){
  const {rows,actions}=record;
  assert.deepEqual(rows.map(s=>s.op),actions.map(s=>s.op));
  const at=op=>rows.find(r=>r.op===op);
  const event=(op,type,match=()=>true)=>at(op)?.events.some(e=>e.type===type&&e.trusted&&match(e));
  const start=at('start')?.exit,hold=at('hold')?.exit,paused=at('switch'),back=at('back')?.exit,end=at('settle')?.exit;
  const right=e=>e.button===2,key=e=>e.code==='KeyW';
  const input=plan.touch?
    event('tap','pointerdown',e=>e.pointer==='touch'&&e.target==='KeyX')&&
    event('pad','pointermove',e=>e.pointer==='touch')&&event('end','pointerup',e=>e.pointer==='touch'):
    event('walk','keydown',key)&&event('aim','mousedown',right)&&event('release','mouseup',right)&&event('stop','keyup',key);
  const blur=paused?.events.findIndex(e=>e.type==='blur'&&e.trusted)??-1;
  if(!input||!start||!hold||!paused||!back||!end||blur<0||
    !paused.events.slice(blur+1).some(e=>e.type==='focus'&&e.trusted))
    return {valid:false,reason:'缺少可信的举枪、移动、松开或切页事件'};
  if(start.page||start.tick!==0||start.ammo!==4||hold.aim<.8||hold.tick<1||samePos(start,hold)||
    !(plan.touch?hold.pad&&hold.toggle:hold.right&&hold.keys.includes('KeyW')))
    return {valid:false,reason:'未能建立新档举枪移动前提'};
  const bad=(cause,s)=>({valid:true,ok:false,cause,step:s.tick});
  for(const row of rows){
    const shot=[row.entry,...row.samples].find(s=>s.ammo!==start.ammo||s.shots);
    if(shot)return bad('非预期射击',shot);
  }
  if(plan.id==='before'&&at('release').exit.right)return bad('松键未收起',at('release').exit);
  for(const s of [paused.entry,...paused.samples]){
    if(s.page!=='pause'||s.tick!==hold.tick||!samePos(s,hold))return bad('失焦未暂停',s);
    if(!clean(s))return bad('暂停残留控制',s);
  }
  if(back.page)return bad('返回仍暂停',back);
  for(const r of rows.slice(rows.indexOf(at('back')))){
    for(const s of [r.entry,...r.samples]){
      if(!clean(s)||!samePos(s,hold))return bad('恢复残留输入',s);
    }
  }
  if(end.tick<=hold.tick||end.page)return bad('恢复未推进',end);
  if(end.aim>1e-5||end.move>1e-5)return bad('举枪或移动未回落',end);
  return {valid:true,ok:true,step:hold.tick,cause:''};
}
function analyze(raw){
  const checks=[],cases=[];
  assert.equal(raw.sha256,builds[raw.version][1]);
  assert.deepEqual(raw.series.map(r=>r.id),plans.map(p=>p.id));
  for(const [i,series] of raw.series.entries()){
    const plan=plans[i],id='focus/'+plan.id;
    assert.equal(series.trials.length,3);
    const observations=series.trials.map(t=>{
      assert.equal(t.id,plan.id);
      assert.deepEqual(t.actions,plan.actions);
      assert.equal(t.initial.exit.page,'start');
      t.rows.forEach((row,k)=>{
        assert.equal(row.samples.length,plan.actions[k].frames||0);
        if(row.samples.length){
          const {dtMs,...last}=row.samples.at(-1);
          assert.deepEqual(row.exit,last);
        }else assert.deepEqual(row.exit,row.entry);
        assert.ok([row.entry,...row.samples].every(s=>Number.isSafeInteger(s.tick)&&Number.isSafeInteger(s.seed)&&
          [s.aim,s.move,s.x,s.z,s.ammo,s.shots].every(Number.isFinite)),'失焦状态记录不完整');
        row.samples.forEach((sample,j)=>assert.ok(sample.dtMs===34||(sample.dtMs===0&&j===0&&
          (row.op==='start'||row.op==='switch')),'失焦时钟异常'));
      });
      const result=inspect(t,plan);
      assert.ok(result.valid,id+' · '+result.reason);
      return result;
    });
    const first=observations.find(r=>!r.ok),ok=!first,step=(first||observations[0]).step;
    const expected='举枪移动时失焦暂停，返回后无残留、误射或漂移';
    const hidden=series.trials.filter(t=>t.rows.find(r=>r.op==='switch').events.some(e=>e.hidden)).length;
    const actual=observations.filter(r=>r.ok).length+'/3 通过，观察到隐藏 '+hidden+'/3'+(first?' · '+first.cause:'');
    if(series.reduced){
      const result=inspect(series.reduced.trial,plan);
      assert.deepEqual(series.reduced.actions,series.reduced.trial.actions);
      assert.ok(first&&result.valid&&result.cause===first.cause);
    }
    checks.push({id,ok,step,message:plan.title+' · '+actual,detail:{observations,hidden,actions:plan.actions}});
    cases.push({id,ok,step,title:plan.title,expected,actual});
  }
  return {...raw,checks,cases};
}
async function collect(browser,root,version,log=()=>{}){
  const {source,sha256}=build(root,version),seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';('+install.toString()+')();');
  const series=[];
  for(const plan of plans){
    log(version+' · '+plan.title);
    const trials=[];
    for(let i=0;i<3;i++)trials.push(await trial(browser,html,plan));
    const results=trials.map(t=>inspect(t,plan));
    assert.ok(results.every(r=>r.valid),plan.id+' · '+results.find(r=>!r.valid)?.reason);
    const group={id:plan.id,trials};
    if(results.every(r=>!r.ok&&r.cause===results[0].cause)){
      // All operations are part of this timing class. Keep their order fixed
      // and reduce durations without allowing the observation tail to shrink.
      let accepted;
      const reduced=await reduce(plan.actions,async actions=>{
        if(actions.length!==plan.actions.length||actions.at(-1).frames!==8)return false;
        const t=await trial(browser,html,plan,actions),r=inspect(t,plan);
        if(!r.valid||r.cause!==results[0].cause)return false;
        accepted=t;return true;
      },{limit:48});
      group.reduced={...reduced,trial:accepted};
    }
    series.push(group);
  }
  return analyze({version,sha256,browser:browser.version(),series});
}
module.exports={collect,analyze,inspect,plans};
