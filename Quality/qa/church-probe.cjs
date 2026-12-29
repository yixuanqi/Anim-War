'use strict';
// node Quality/qa/church-probe.cjs <new-label> <normal-chapter.html>
// Diagnostic, phase-selected reconstructions. Final B observations at the yard and church.
// Original actions are preserved. Only the branches marked alternate
// replace an input. No edits to the source, map, simulation or save snapshots.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,sha,slug}=require('../../GameChecker/core/model.cjs');
const {parse}=require('../../GameChecker/core/play.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const [tag,entry]=process.argv.slice(2);
const out=path.join(root,'Quality/evidence',slug(tag));
const source=fs.readFileSync(entry,'utf8'),seam='/* SX QA SEAM */';
assert.equal(source.split(seam).length,2);
assert.ok(!fs.existsSync(out),'Use a new evidence label');
const {env,chromium}=environment();
const viewport={width:1024,height:576},url='http://play.invalid/index.html';
function mount(){
  // Drive the actual frame loop with a fixed clock. Keep the simulation, pose,
  // lens and HUD updates even between screenshots. Submit only sampled images.
  sxMute=true;
  let submit=false,ms=Number(location.hash.slice(1)),arm={},lift=null,anchor,moving=false,hits=[];
  const render=renderer.render.bind(renderer),shoulder=shoulderArmSX,raise=liftLensSX;
  const round=x=>+x.toFixed(5);
  renderer.render=(...args)=>{if(submit)render(...args)};
  shoulderArmSX=function(...args){
    const r=shoulder(...args);
    if(args[5]===camera.position){
      anchor=args[0].clone();lift=null;
      arm={id:r.h.id,box:r.h.box?[r.h.box.x,r.h.box.z]:null,ray:round(r.h.f*r.dist)};
    }
    return r;
  };
  liftLensSX=function(...args){
    const r=raise(...args);
    if(args[5]===camera.position)lift=round(camera.position.distanceTo(anchor));
    return r;
  };
  const blocked=b=>b===true?'edge':b?.id||'';
  // Only count the actual move attempts. Turn checks, aiming, and probes
  // of the occupied body itself are separate queries in this chapter.
  const move=moveSX,collision=bodyBlockedSX;
  moveSX=function(...args){
    moving=true;
    try{return move(...args)}finally{moving=false}
  };
  bodyBlockedSX=function(...args){
    const b=collision(...args);
    if(moving&&b)hits.push({id:blocked(b),axis:args[1]!==args[0].x?'x':'z',
      at:[round(args[1]),round(args[2])],box:b===true?null:[b.x,b.z]});
    return b;
  };
  const events=[],oldEvent=eventSX;
  function inspect(e){
    const p=sx.player,a=eyeSX(e),b=targetSX(p),c=targetSX(p,false);
    const dir=Math.atan2(p.x-e.x,p.z-e.z);
    const guard=dutyActorsSX.get(e.id);
    const face=node=>{const q=node.getWorldDirection(V());return round(Math.abs(vAngle(Math.atan2(q.x,q.z)-dir))*180/PI)};
    return {id:e.id,mode:e.mode,r:round(gapSX(e,p)),yawDelta:round(Math.abs(vAngle(e.yaw-dir))*180/PI),body:face(guard.root),head:face(guard.head),score:round(seeSX(e,p)),rays:[traceSX(a,b).id||null,traceSX(a,c).id||null]}
  }
  eventSX=function(name,args){
    if(['hear','report','notice','confirm','shot','lost'].includes(name)){
      const e=sx.units.find(u=>u.id===(args?.who||args?.from||args));
      events.push({name,args,tick:sx.tick,observer:e&&inspect(e)});
    }
    return oldEvent(name,args)
  };
  function state(){
    const p=sx.player,q=m6Nodes.waybill.getWorldPosition(V()).project(camera);
    return {events:events.splice(0),time:timeSX(),tick:sx.tick,x:round(p.x),z:round(p.z),view:round(p.view),pitch:round(p.pitch),
      yaw:round(p.yaw),layer:p.layer,stance:p.stance,hp:round(p.hp),page:sxPage,keys:[...sxKeys],
      visible:hero.visible,arm,lift,distance:round(camera.position.distanceTo(anchor)),
      overlap:blocked(bodyBlockedSX(p,p.x,p.z)),cmd:$('#sxCmd').textContent,
      location:$('#sxTime').textContent,access:m6Access('ledger'),road:sx.bag.road,
      paperNDC:q.toArray().map(round),paperInFrame:q.toArray().every(v=>Math.abs(v)<=1),
      ledgerDistance:round(Math.hypot(p.x-22,p.z-2.8)),camera:camera.position.toArray().map(round)};
  }
  window.advance=({duration,capture,log})=>{
    const start=Math.floor(ms/16),end=Math.floor((ms+=duration)/16),frames=[],changes=[];
    for(let i=start+1;i<=end;i++){
      const tick=sx.tick,prior=hero.visible;
      hits=[];
      submit=capture&&i===end;
      frameSX(1000+i*16);
      if(log&&prior!==hero.visible)changes.push({frame:i,tick:sx.tick,visible:hero.visible,arm,lift});
      if(log&&sx.tick!==tick){
        const p=sx.player;
        frames.push({tick:sx.tick,x:round(p.x),z:round(p.z),visible:hero.visible,arm,lift,hits,
          overlap:blocked(bodyBlockedSX(p,p.x,p.z)),hp:round(p.hp)});
      }
    }
    submit=false;
    return {state:state(),frames,changes};
  };
}
const html=source.replace(seam,()=>';('+mount.toString()+')();');
async function replay(browser,id,alternate){
  const dir=path.join(home,'reports/QX-blind',id),reference=path.join(dir,'result.json');
  const data=JSON.parse(fs.readFileSync(reference));
  assert.deepEqual(data.errors,[]);assert.equal(data.id,id);assert.deepEqual(data.viewport,viewport);
  const first=1,last=50;
  const rows=data.rows.slice(first,last+1);
  const ctx=await browser.newContext({viewport,serviceWorkers:'block',deviceScaleFactor:1});
  const errors=[],ops=[],images={};
  try{
    await ctx.route('**/*',r=>{
      if(r.request().isNavigationRequest()&&r.request().url()===url)
        return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
      errors.push(r.request().url());return r.abort();
    });
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(url+'#'+process.argv[4]);
    assert.ok(await page.evaluate(()=>!localStorage.length&&!sessionStorage.length));
    for(const row of rows){
      const seq=row.seq,log=[4,5,6,12,13,14,46,47,48,49,50].includes(seq);
      assert.deepEqual(parse(row.input),row.ops);
      assert.equal(fileSha(path.join(dir,row.file)),row.digest);
      const replacement=alternate?(id==='C'&&seq===10?'wait 1500;a 1900;w 5300':
        id==='B'&&seq===43?'wait 1500;w 4600':null):null;
      const actions=replacement?parse(replacement):row.ops;
      for(const [j,{keys=[],x,y,ms}] of actions.entries()){
        const final=j===actions.length-1;
        const capture=log&&seq!==26&&(final||!!replacement||seq===42);
        if(x!==undefined)await page.mouse.click(x,y); for(const k of keys)await page.keyboard.down(k);
        const obs=await page.evaluate(opts=>window.advance(opts),{duration:ms,capture,log});
        for(const k of keys.slice().reverse())await page.keyboard.up(k);
        const op={seq,j,keys,ms,replacement,...obs};ops.push(op);
        if(capture){
          const filename=id+(alternate?'-alt-':'-')+seq+'-'+j+'.jpg';
          const bytes=await page.screenshot({type:'jpeg',quality:82});
          images[filename]=bytes;
          op.image={filename,sha256:sha(bytes)};
          if(final&&!replacement)Object.assign(op.image,{reference:row.digest,exact:sha(bytes)===row.digest});
          const s=obs.state;
          console.log(filename,s.tick,s.x,s.z,s.visible,s.arm.id,s.arm.ray,s.lift,s.distance,s.hp,s.overlap,s.cmd,s.page);
        }
      }
    }
    assert.deepEqual(errors,[]);
    return {images,result:{id,alternate,reference:fileSha(reference),referenceChapter:data.sha256,ops,errors}};
  }finally{await ctx.close()}
}
requireSpace(home);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const {images,result}=await replay(browser,'B',false);fs.mkdirSync(out);
  for(const [name,data] of Object.entries(images))fs.writeFileSync(path.join(out,name),data);
  fs.writeFileSync(path.join(out,'camera.json'),JSON.stringify({chapter:sha(source),driver:fileSha(__filename),phase:Number(process.argv[4]),result}));
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
