'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {sha,slug,put}=require('../../core/model.cjs');
const {validateInputs}=require('../../core/record.cjs');
const {monitor,parity}=require('../../core/monitor.cjs');
const builds={
  D1:['D24D','195f25ad2640696049e23cf2e940d991ab3c2b4a5c1d7e5e3c2395e1cd7bd73a'],
  TPS:['D24TPS','35ec6dc400507f556e3813045c7fcae3224020028c039706125624ece8d9f98a']
};
const viewport={width:896,height:504};

function install(reader) {
  // Probe the simulation at the same boundary in both runs. No run identity,
  // wall clock, pixels or mutable scene objects participate in this comparison.
  const snapshot=()=>{
    const p=sx.player;
    const collision=bodyBlockedSX(p,p.x,p.z);
    return {tick:sx.tick,seed:sx.seed,player:{x:p.x,z:p.z,layer:p.layer,stance:p.stance,
      yaw:p.yaw,view:p.view,pitch:p.pitch,vault:p.vault,aim:p.aim,run:p.run,move:p.move,armed:p.armed},
      resources:{ammo:p.ammo,hp:p.hp,energy:p.energy,cold:p.cold,bag:sx.bag},
      hit:collision?.id||!!collision,events:sxLog.map(e=>[e.tick,e.type,e.detail??null]),
      inputs:sxTape,keys:[...sxKeys],units:sx.units.map(u=>[u.id,u.hp,u.x,u.z,u.mode])};
  };
  function collect() {
    const state=reader?.()??null;
    const data={state,world:snapshot()};
    return JSON.parse(JSON.stringify(data,(_,v)=>{
      if(typeof v==='number'&&!Number.isFinite(v)) throw Error('非有限采样值');
      return v;
    }));
  }
  window.gc2={
    init({fixture,seed,warmup}) {
      sxMute=true;
      const d=freshSX(); d.seed=seed;
      Object.assign(d.player,fixture);
      beginSX(d);
      for(let i=0;i<warmup;i++){stepSX();sxRender(SX_STEP);}
      return collect();
    },
    tick(parts){
      stepSX();
      for(let i=0;i<parts;i++){
        sxAcc=i*SX_STEP/parts;
        sxRender(SX_STEP/parts);
      }
      sxAcc=0;
      return collect();
    }
  };
}
function prepared(source,read) {
  const seam='/* SX QA SEAM */';
  if(source.split(seam).length!==2) throw Error('场景注入点缺失或重复');
  return source.replace(seam,()=>';('+install.toString()+')('+(read?read.toString():'null')+');');
}
async function initialize(page,scene){
  await page.mouse.move(448,252);
  return page.evaluate(data=>window.gc2.init(data),
    {fixture:scene.fixture,seed:38293,warmup:scene.warmup??12});
}
const tick=(page,scene)=>page.evaluate(parts=>window.gc2.tick(parts),scene.substeps||1);
async function send(page,e) {
  if(e.action==='move') return page.mouse.move(e.x,e.y);
  if(e.button) return page.mouse[e.action]({button:e.button});
  return page.keyboard[e.action](e.code);
}

// No screenshots or direct state edits after setup. Used for neighbors and for
// matched controls with reader=null. Both phases retain browser keyboard/mouse input.
async function play(browser,source,scene,read) {
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,serviceWorkers:'block'});
  const errors=[];
  try {
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    const url='http://replay.invalid/index.html';
    const body=prepared(source,read);
    await ctx.route('**/*',r=>{
      if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html; charset=utf-8',body});
      errors.push('额外请求 '+r.request().url()); return r.abort();
    });
    await page.goto(url);
    const frames=[await initialize(page,scene)];
    for(let step=1;step<=scene.steps;step++){
      for(const e of scene.inputs) if(e.step===step)await send(page,e);
      frames.push(await tick(page,scene));
    }
    if(errors.length)throw Error(errors.join(' '));
    return frames;
  } finally {await ctx.close();}
}

function build(root,version) {
  const [dir,hash]=builds[version];
  const file=path.join(root,dir,'dist','river.html');
  const source=fs.readFileSync(file,'utf8');
  if(sha(source)!==hash) throw Error('单页不匹配 '+version);
  return {source,sha256:hash,file};
}
function watch(scene,rule,baseline,init) {
  parity(baseline[0].world,init.world,0);
  const m=monitor({initial:init.state,scene,rules:[rule.judge],historyLimit:scene.steps});
  let prev=init.world;
  const pairs=[];
  return {
    sample(data,step) {
      parity(baseline[step].world,data.world,step);
      const a=sha(JSON.stringify(baseline[step].world));
      const b=sha(JSON.stringify(data.world));
      pairs.push([a,b]);
      const inputs=scene.inputs.filter(v=>v.step===step);
      const hits=m.push({step,state:data.state,inputs,dt:1/30});
      const transition={输入:inputs.map(e=>(e.code||e.button)+' '+e.action).join(' ')||'—',
        实收:data.world.inputs.slice(prev.inputs.length),本步事件:data.world.events.slice(prev.events.length),
        身体碰撞:data.world.hit,对照摘要:a,观测摘要:b,首次异常:hits.map(h=>h.message)};
      prev=data.world;
      return {...transition,...data.state};
    },
    finish(){
      return [...m.finish(scene.required),{id:'monitor/parity',ok:pairs.length===scene.steps&&pairs.every(([a,b])=>a===b),
        step:scene.steps,detail:{开关监测一致步数:pairs.length,逐步对照:'人物、输入、资源、碰撞、事件、NPC 与随机状态'}}];
    }
  };
}
function recording(root,scene,rule,version){
  const {source,file}=build(root,version);
  let stream, frame;
  validateInputs(scene.inputs,scene.steps);
  return {...scene,version,file,viewport,kind:version==='D1'?'history':'current',seed:38293,fps:30,
    prepare:html=>prepared(html,rule.read),
    setup:async page=>{
      const off=await play(page.context().browser(),source,scene,null);
      stream=watch(scene,rule,off,await initialize(page,scene));
    },
    advance:async page=>{frame=await tick(page,scene);},
    sample:async (page,step)=>stream.sample(frame,step),
    assess:()=>stream.finish(),
    notes:'实输键鼠，指定起点，30 Hz 静音。每步与关闭专项监测的独立运行核对。'};
}
async function trace({browser,root,scene,rule,version,out,driverHash}){
  const {source,sha256}=build(root,version);
  const id=slug(scene.group)+'-'+slug(version);
  const started=Date.now();
  validateInputs(scene.inputs,scene.steps);
  const baseline=await play(browser,source,scene,null);
  const frames=await play(browser,source,scene,rule.read);
  const stream=watch(scene,rule,baseline,frames[0]);
  const observations=frames.slice(1).map((frame,i)=>stream.sample(frame,i+1));
  const checks=stream.finish();
  const failures=checks.filter(c=>!c.ok).map(c=>c.id);
  const evidence='traces/'+id+'.json';
  if(out){
    fs.mkdirSync(path.join(out,'traces'),{recursive:true});
    put(path.join(out,evidence),{id,sha256,driverHash,scene,viewport,seed:38293,dt:1/30,observations,checks,
      capture:'状态轨迹，未录制画面'});
  }
  return {id,title:scene.title,version,sha256,kind:version==='D1'?'history':'current',
    suite:'stream-'+scene.group,variant:scene.variant,checks,errors:[],evidence,
    checkerSha256:driverHash,command:'stream',durationMs:Date.now()-started,exitCode:0,
    expected:version==='D1'?{count:scene.expected.length,idsSha256:sha(JSON.stringify(scene.expected))}:undefined,
    detected:failures};
}
module.exports={trace,recording,play,build,watch};
