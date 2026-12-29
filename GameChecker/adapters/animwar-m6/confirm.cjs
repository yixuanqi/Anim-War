'use strict';
const assert=require('node:assert/strict');
const {build,builds}=require('../animwar-m3/probe.cjs');
const {groupFindings}=require('../../core/reduce.cjs');
function route(id,wait,advance){
  const enter=wait+advance,back=enter+30,low=back+26,end=low+30;
  const script=[
    [0,'press','KeyZ'],[wait,'press','KeyZ'],[wait,'down','KeyW'],[enter,'up','KeyW'],
    [enter,'down','KeyS'],[back,'up','KeyS'],[back,'press','KeyZ'],[low,'down','KeyS'],[end,'up','KeyS']
  ];
  return {id,wait,advance,enter,back,low,end,script,label:'Z 等 '+wait+' 步，Z + W '+advance+' 步'};
}
const plans=[route('early',19,3),route('late',21,4)];
function init(){
  window.requestAnimationFrame=()=>0;
  window.realKeysM6=[];
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    window.realKeysM6.push([window.tickM6(),type,e.code,e.isTrusted,e.repeat]);
  },true);
}
function install(){
  if(window.localStorage.length||SX_KEY!=='animwar.shuangxi.d24.tps.banks.chapter.D')throw Error('需要隔离的新档正常章');
  const d=freshSX(),p=d.player;
  Object.assign(p,{x:16,z:-30.95,yaw:Math.PI,view:Math.PI,stance:0,prone:0,crouch:0});
  beginSX(d);
  if(!validSX(d)||bodyBlockedSX(p,p.x,p.z)||p.layer!=='land')throw Error('起点不合法');
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  window.infoM6={seed:d.seed,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    width:innerWidth,height:innerHeight,dt:SX_STEP};
  window.tickM6=()=>sx.tick;
  window.frameM6=advance=>{
    if(advance){stepSX();sxRender(SX_STEP)}
    const obstacle=bodyBlockedSX(p,p.x,p.z);
    return {step:sx.tick,x:p.x,z:p.z,stance:p.stance,prone:p.prone,crouch:p.crouch,layer:p.layer,
      blocked:obstacle===true?'edge':obstacle?.id||'',behind:bodyBlockedSX(p,p.x,p.z+.04)?.id||'',
      yaw:p.yaw,view:p.view,keys:[...sxKeys],calls:renderer.info.render.calls,hud:!sxHud.hidden,page:sxPage};
  };
}
function inspect(plan,frames){
  const {id,wait,enter,back,low,end,label}=plan;
  assert.equal(frames.length,end+1);
  const o=frames[0];
  assert.deepEqual([o.x,o.z,o.yaw,o.view,o.prone,o.crouch,o.stance,o.blocked],[16,-30.95,Math.PI,Math.PI,0,0,0,'']);
  const hits=[];
  let streak=0,last='';
  for(const [i,f] of frames.entries()){
    assert.ok(f.step===i&&!f.page&&f.hud&&f.calls>0&&f.layer==='land'&&
      [f.x,f.z,f.prone,f.crouch,f.yaw,f.view].every(Number.isFinite),'帧状态不完整 '+i);
    assert.deepEqual(f.keys,i>wait&&i<=enter?['KeyW']:(i>enter&&i<=back)||i>low?['KeyS']:[]);
    if(f.blocked!==last)streak=0;
    if(f.blocked)hits.push({rule:'overlap',entity:f.blocked,cause:'clearance',step:i,severity:++streak,sample:f});
    last=f.blocked;
  }
  const groups=groupFindings(hits),first=groups[0]?.first??null,worst=groups[0]?.worst??null;
  const retreat=frames[back].z-frames[enter].z,retry=frames[end].z-frames[low].z;
  const clear=retreat>.6&&!frames[back].blocked;
  const immobile=frames.slice(enter+1,back+1).every(f=>f.blocked==='board'&&
    Math.hypot(f.x-frames[enter].x,f.z-frames[enter].z)<1e-6);
  const escaped=!frames[end].blocked&&frames[end].prone===1&&retry>.6;
  const actual=label+' · '+(first?'第 '+first.step+' 步进入 '+first.entity+'，连续最长 '+worst.severity+' 步':'无重叠')+
    '，直接后退 '+retreat.toFixed(3)+' m'+(clear?'，已经退出':'，重新趴下后退 '+retry.toFixed(3)+' m');
  return {id,ok:!first&&clear,first,worst,retreat,retry,clear,immobile,escaped,groups,actual};
}
function validate(plan,record,media,first){
  const {events,info}=record,{enter,back,end,script}=plan;
  assert.equal(info.dt,1/30);
  assert.ok(info.renderer&&info.seed===38293&&info.width===1024&&info.height===576);
  assert.deepEqual(events,script.flatMap(([step,op,key])=>
    (op==='press'?['keydown','keyup']:['key'+op]).map(type=>[step,type,key,true,false])));
  assert.deepEqual(record.inputs,script);
  assert.deepEqual(media.map(m=>m.step),[first&&first.step<back?first.step:enter,back,end]);
  for(const m of media){
    const prefix='data:image/jpeg;base64,';
    assert.ok(m.image.startsWith(prefix));
    const bytes=Buffer.from(m.image.slice(prefix.length),'base64');
    assert.ok(bytes.length>2000&&bytes.length<=160000&&bytes.readUInt16BE(0)===0xffd8&&bytes.readUInt16BE(bytes.length-2)===0xffd9);
  }
}
function analyze(raw){
  assert.equal(raw.sha256,builds[raw.version][1]);
  assert.deepEqual(raw.routes.map(r=>r.id),plans.map(p=>p.id));
  assert.equal(raw.media.length,6);
  assert.equal(raw.frames.length,plans.reduce((n,p)=>n+p.end+1,0));
  const observations=plans.map((p,i)=>{
    const result=inspect(p,raw.frames.filter(f=>f.scenario===p.id));
    validate(p,raw.routes[i],raw.media.filter(m=>m.scenario===p.id),result.first);
    return result;
  });
  const ok=observations.every(r=>r.ok),id='confirm/board';
  const step=observations.find(r=>!r.ok)?.first?.step??plans[0].back;
  const title='真实键盘复核 · 告示牌起身与退路';
  const expected='起身前进不与障碍重叠，可直接后退';
  const actual=observations.map(o=>o.actual).join('。');
  return {...raw,observations,checks:[{id,step,ok,message:title+' · '+actual,detail:{observations}}],
    cases:[{id,title,step,expected,actual,ok}]};
}
async function observe(browser,html,plan,frames,media){
  const {id,enter,back,end,script}=plan;
  const ctx=await browser.newContext({viewport:{width:1024,height:576},deviceScaleFactor:1,serviceWorkers:'block'});
  const errors=[],url='https://checker.invalid/index.html';
  try{
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await ctx.route('**/*',r=>{
      if(r.request().isNavigationRequest()&&r.request().url()===url)return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
      errors.push(r.request().url());return r.abort();
    });
    await page.addInitScript(init);
    await page.goto(url);
    const info=await page.evaluate(()=>window.infoM6);
    frames.push({scenario:id,...await page.evaluate(()=>window.frameM6(false))});
    const start=media.length;
    let hit=false;
    for(let i=0;i<=end;i++){
      for(const [step,op,key] of script)if(step===i)await page.keyboard[op](key);
      if(i===end)break;
      const f=await page.evaluate(()=>window.frameM6(true));
      frames.push({scenario:id,...f});
      if((!hit&&f.step<back&&(f.blocked||f.step===enter))||[back,end].includes(f.step)){
        const title=plan.label+' · '+(f.step<back?(f.blocked?'首次重叠':'起身前进'):f.step===back?'直接后退 30 步':'重新趴下后再退 30 步');
        let bytes;
        for(const quality of [84,65,45]){
          bytes=await page.screenshot({type:'jpeg',quality});
          if(bytes.length<=160000)break;
        }
        const shot={scenario:id,step:f.step,title,image:'data:image/jpeg;base64,'+bytes.toString('base64')};
        if(f.step<back){media[start]=shot;hit=!!f.blocked}
        else media.push(shot);
      }
    }
    const events=await page.evaluate(()=>window.realKeysM6);
    assert.deepEqual(errors,[]);
    return {id,info,inputs:script,events};
  }finally{await ctx.close()}
}
async function collect(browser,root,version,log=()=>{}){
  const {source,sha256}=build(root,version),seam='/* SX QA SEAM */';
  assert.equal(source.split(seam).length,2);
  const html=source.replace(seam,()=>';('+install.toString()+')();');
  const frames=[],media=[],routes=[];
  for(const plan of plans){
    log(version+' · 真实键盘复核告示牌 · '+plan.label);
    routes.push(await observe(browser,html,plan,frames,media));
  }
  return analyze({version,sha256,browser:browser.version(),frames,routes,media});
}
module.exports={collect,analyze,inspect,plans};
