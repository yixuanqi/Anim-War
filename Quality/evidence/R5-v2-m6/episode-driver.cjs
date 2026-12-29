'use strict';
const assert=require('node:assert/strict');
const {build}=require('../animwar-m3/probe.cjs');
const plan=require('./plan.json');

// Runs at the existing QA seam in an intercepted response only. Calling the
// chapter's real input handlers and stepSX keeps all world logic intact. No
// GPU output, fake pointer capture, or substitution of the shot resolver.
function install(config){
  // The outer legacy closure shadows localStorage with a practice-only Map.
  // Chapter persistence uses window.localStorage. Reset both between episodes.
  const store=window.localStorage;
  if(store.length)throw Error('正常章浏览器存储必须为空');
  if(location.origin!=='http://m6.invalid'||localStorage.length||SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D')
    throw Error('探索要求全新隔离的正常章');
  if(SX_STEP!==1/config.frameHz)throw Error('模拟步长不匹配');
  sxMute=true;
  renderer.render=()=>{};
  const key=(code,down)=>document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',
    {code,bubbles:true,cancelable:true}));
  const mouse=(button,down)=>canvas.dispatchEvent(new MouseEvent(down?'mousedown':'mouseup',
    {button,buttons:down?(button===2?2:1):0,bubbles:true,cancelable:true}));
  const round=v=>+v.toFixed(5);
  window.m6Explore=function run({location,device,actions,boundary},trace){
    if(!Object.hasOwn(config.origins,location)||sxTouch!==(device==='touch'))throw Error('机位或输入环境错误 '+location);
    // The origin is the only directed setup. A null origin uses freshSX as is.
    for(const suffix of ['','.0','.1','.history']){
      localStorage.removeItem(SX_KEY+suffix);store.removeItem(SX_KEY+suffix);
    }
    if(store.length||localStorage.length)throw Error('出现未登记的存储键');
    const d=freshSX(),p=d.player,o=config.origins[location];
    if(o)Object.assign(p,{x:o[0],z:o[1],yaw:o[2],view:o[2],stance:0,prone:0,crouch:0});
    beginSX(d);
    if(d.seed!==config.gameSeed||d.tick||p.ammo!==4||sxPage||sxKeys.size||sxMouse||sxAim||sxAxis.some(Boolean)
      ||!validSX(d)||bodyBlockedSX(p,p.x,p.z))throw Error('起点不合法 '+location+' · '+bodyBlockedSX(p,p.x,p.z)?.id);
    let held=false,step=0,previous='',cell='',lastEvent='',streak=0,lastOverlap='',mode='',atBoundary=null;
    const frames=[],snapshots=[],hits=[],events=[],inputs=[],shotsTried=[],states=new Set(),edges=new Set(),paths=new Set(),orders=new Set();
    const snap=()=>({step,tick:sx.tick,x:round(p.x),z:round(p.z),yaw:round(p.yaw),layer:p.layer,
      stance:p.stance,prone:round(p.prone),crouch:round(p.crouch),gear:p.armed,aim:round(p.aim),ammo:p.ammo,
      hp:round(p.hp),energy:round(p.energy),bandages:sx.bag.roll,wait:!!sxWait,focus:sxFocus,
      mouse:sxMouse,latched:sxAim,page:sxPage,vault:round(p.vault),dive:round(p.dive),aid:!!(p.wrap||p.press)});
    const initial={...snap(),seed:d.seed,view:p.view,pitch:p.pitch,origin:o,storageKeys:store.length,
      activated:navigator.userActivation.isActive,locked:!!document.pointerLockElement,mouseMode:tpsMouseMode};
    if(initial.activated||initial.locked||initial.mouseMode!=='free')throw Error('探索初态必须无用户激活且未锁鼠标');
    function observe(){
      const act=sxPage|| (p.vault?'vault':p.dive?'dive':p.wrap||p.press?'aid':sxWait?'wait':
        sxFocus?'focus':p.recoil?'shot':p.aim>.5?'aim':p.move>.1?'move':'still');
      const pose=p.prone>.98?'low':p.crouch>.98?'crouch':p.prone+p.crouch>.01?'change':'up';
      mode=[p.layer,pose,p.armed?'gun':'free',act].join('/');
      states.add(mode);
      if(previous&&mode!==previous)edges.add(previous+' → '+mode);
      previous=mode;
      const pos=[p.layer,Math.floor(p.x),Math.floor(p.z)].join('/');
      if(cell&&cell!==pos)paths.add(cell+' → '+pos);
      cell=pos;
    }
    const event=(kind,tick)=>{
      if(lastEvent)orders.add(lastEvent+' → '+kind);
      lastEvent=kind;events.push([tick,kind]);
    };
    const hit=(rule,entity,cause,severity,precondition)=>{
      hits.push({rule,entity,cause,severity,step,precondition,sample:snap()});
    };
    const tap=code=>{
      if(device==='touch'){
        const el=document.querySelector('#sxTouch [data-act="'+code+'"]');
        if(!el||!el.offsetWidth)throw Error('触控不可用 '+code);
        for(const type of ['pointerdown','pointerup'])el.dispatchEvent(new PointerEvent(type,
          {pointerType:'touch',pointerId:23,isPrimary:true,bubbles:true,cancelable:true}));
      }else{key(code,true);key(code,false)}
    };
    const aim=()=>{
      if(device!=='mouse')tap('KeyX');
      else {held=!held;mouse(2,held)}
    };
    const record=(op,block)=>{
      if(trace)frames.push({...snap(),op,mode,block});
    };
    observe();record('start','');
    for(const [index,a] of actions.entries()){
      if(sxPage||sxHold)break;
      const op=a.op;
      const moving={advance:'KeyW',reverse:'KeyS',left:'KeyA',right:'KeyD',riseAdvance:'KeyW'}[op];
      if(moving&&device==='touch')throw Error('触屏不能使用键盘移动');
      const ammo=p.ammo,wasVault=!!p.vault,logAt=sxLog.length;
      const denied=wasVault?'vault':p.cool>0?'cool':p.wrap||p.press?'aid':p.dive>.22?'dive':!ammo?'empty':
        device==='mouse'&&!sxMouse&&!sxAim&&document.pointerLockElement!==canvas?'recapture':'';
      inputs.push([step,index,op,a.frames]);
      if(op==='shoot')sxRender(SX_STEP);
      if(op==='rise'||op==='riseAdvance'||op==='roll')tap('KeyZ');
      else if(op==='low')tap('KeyC');
      else if(op==='pistol'){if(device==='touch'){tap('KeyX');tap('KeyX')}else tap('KeyV')}
      else if(op==='aim')aim();
      else if(op==='shoot'){
        if(device==='mouse'){mouse(0,true);mouse(0,false)}
        else tap('Space');
      }
      else if(op==='pause'||op==='blur'){
        if(op==='blur')window.dispatchEvent(new FocusEvent('blur'));
        else if(device==='touch'){
          document.querySelector('#sxBook').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true,cancelable:true}));
        }else tap('KeyM');
        const before=sx.tick;
        observe();
        if(sxPage==='pause')stepSX();
        if(sxPage!=='pause'||sx.tick!==before||sxAim||sxMouse||sxKeys.size||sxAxis.some(Boolean)||sxFocus)
          hit('pause','player','input-reset',1,op);
        if(held){mouse(2,false);held=false}
        if(sxPage==='pause')sxPanel.querySelector('button[data-page=back]').click();
        observe();
      }
      else if(!moving&&op!=='idle'){
        const code={use:'KeyF',focus:'KeyE',dive:'KeyQ',wrap:'KeyB',wait:'KeyT'}[op];
        if(!code)throw Error('未知动作 '+op);
        tap(code);
      }
      if(moving)key(moving,true);
      const shots=sxLog.slice(logAt).filter(e=>e.type==='pistol').length;
      if(op==='shoot'){
        shotsTried.push([step,denied,shots,ammo-p.ammo]);
        if(shots!==Number(!denied))hit('fire','pistol',denied||'no-response',1,device);
      }
      if(shots!==ammo-p.ammo||shots>1||(shots&&op!=='shoot'))
        hit('ammo','pistol','shot-count',Math.max(1,Math.abs(shots-ammo+p.ammo)),op);
      if(wasVault&&shots)hit('vault','pistol','fire-in-air',shots,op);
      let cursor=logAt;
      for(let j=0;j<a.frames&&!sxPage&&!sxHold;j++){
        const before=sx.tick;stepSX();step++;
        if(sx.tick!==before+1)throw Error('模拟步不连续');
        observe();
        for(;cursor<sxLog.length;cursor++)event(sxLog[cursor].type,sxLog[cursor].tick);
        if(![p.x,p.z,p.hp,p.energy,p.aim,p.prone,p.crouch,p.ammo,sx.bag.roll].every(Number.isFinite)
          ||p.ammo<0||p.ammo>4||p.energy<0||p.energy>100||sx.bag.roll<0||p.prone+p.crouch>1.0001)
          hit('range','player','invalid-value',1,op);
        const obstacle=!p.vault&&!p.tuck&&bodyBlockedSX(p,p.x,p.z);
        const blocked=obstacle===true?'timber-edge':obstacle?(obstacle.id||'unknown'):'';
        if(blocked){
          if(lastOverlap!==blocked)streak=0;
          const vertical=p.stance!==2&&p.prone>0&&p.prone<1;
          if(!streak)snapshots.push({entity:blocked,step,phase:vertical?'rising':p.dive?'dive':p.vault?'vault':'movement'});
          const pre=snapshots.at(-1);
          hit('overlap',blocked,'clearance',++streak,pre.phase);
        }else streak=0;
        lastOverlap=blocked;
        record(op,blocked);
      }
      if(moving)key(moving,false);
      if(index+1===boundary)atBoundary={step,pose:['stand','crouch','prone'][p.stance],
        gear:!p.armed?'holster':sxAim||sxMouse?'aim':'pistol'};
    }
    if(held)mouse(2,false);
    return {initial,atBoundary,end:snap(),steps:step,inputs,events,shotsTried,hits,frames,
      states:[...states],edges:[...edges],paths:[...paths],orders:[...orders]};
  };
}
async function session(browser,root,version){
  const {source,sha256}=build(root,version),url='http://m6.invalid/index.html',seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';('+install.toString()+')('+JSON.stringify(plan)+');');
  const pages={},contexts=[],errors=[];
  const close=async()=>{for(const c of contexts)await c.close()};
  try{
    for(const touch of [false,true]){
      const ctx=await browser.newContext({viewport:touch?{width:844,height:390}:{width:1120,height:680},
        hasTouch:touch,isMobile:touch,deviceScaleFactor:1,serviceWorkers:'block'});
      contexts.push(ctx);
      await ctx.route('**/*',r=>{
        if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
        errors.push(r.request().url());return r.abort();
      });
      const page=await ctx.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
      await page.goto(url);
      // Playwright evaluate grants transient activation. On a reused page a
      // pending pointer-lock request can then resolve in a different episode.
      // Dispatch in the normal JS world without granting a user gesture.
      const client=await ctx.newCDPSession(page);
      const {result:{objectId}}=await client.send('Runtime.evaluate',{expression:'window',userGesture:false});
      assert.ok(objectId);
      pages[touch?'touch':'desktop']={client,objectId};
    }
    return {sha256,close,async run(spec,trace=false){
      const {client,objectId}=pages[spec.device==='touch'?'touch':'desktop'];
      const {result,exceptionDetails}=await client.send('Runtime.callFunctionOn',{
        objectId,functionDeclaration:'function(spec,trace){try{return this.m6Explore(spec,trace)}finally{if(document.pointerLockElement)document.exitPointerLock()}}',
        arguments:[{value:spec},{value:trace}],returnByValue:true,userGesture:false
      });
      if(exceptionDetails)throw Error(exceptionDetails.exception?.description||exceptionDetails.text);
      const data=result.value;
      assert.deepEqual(errors,[]);
      return data;
    }};
  }catch(e){await close();throw e}
}
module.exports={session};
