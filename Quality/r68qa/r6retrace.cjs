'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('assert/strict');
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{folder,create,bind}=require('./r6.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs'),{execute}=require('../../GameChecker/core/play.cjs');
const [id,hash,session,player,until='15',mode='probe',target='D24R6']=process.argv.slice(2);
assert.match(session,/^R6-[\w-]+$/);assert.match(player,/^[A-Z]$/);
const actionFile=path.join(d.root,'GameChecker/reports',session,player,'actions.jsonl');
const script=fs.readFileSync(actionFile,'utf8').trim().split('\n').map(x=>JSON.parse(x)).slice(1,1+Number(until));
const entry=d.prepare(target),clean=mode==='clean',b=create(folder(id),target,bind(target,hash),{session,player,script,clean,driver:fileSha(__filename)});
function probe(){
 const inputs=[];window.inputHistory=inputs;
 const original=inputSX;
 inputSX=function(code,down=true,...args){
   if(!down||!sx?.player)return original(code,down,...args);
   const p=sx.player,row={code,f:rx.n,tick:sx.tick,stance:p.stance,low:p.prone,crouch:p.crouch,cool:p.cool,ammo:p.ammo};
   const r=original(code,down,...args);inputs.push({...row,paid:row.ammo-p.ammo,job:m6Job?.id||'',tip:sxTip});return r
 };
 window.inspectRay=()=>{
  const dir=V();camera.getWorldDirection(dir);
  const caster=new T.Raycaster(camera.position,dir,camera.near,12);
  const visible=o=>o.visible&&(!o.parent||visible(o.parent));
  const hits=caster.intersectObject(scene,true).filter(h=>visible(h.object)).slice(0,4).map(h=>{
   const o=h.object;let root=o,chain=[];
   for(;root;root=root.parent)chain.push([root.name,root.type,root.position.toArray().map(v=>+v.toFixed(3))]);
   return {name:o.name,type:o.geometry?.type,dist:h.distance,point:h.point.toArray(),color:o.material?.color?.getHexString(),chain,bounds:new T.Box3().setFromObject(o).getSize(V()).toArray()}
  });
  const f=rx.frames.at(-1);return {guards:sx.units.map(u=>[u.id,u.x,u.z,u.mode,u.hp]),tip:sxTip,ammo:sx.player.ammo,hits,seq:f.i,tick:f.tick,eye:f.pos,p:[f.x,f.z,f.stance,f.view,f.pitch],anchor:f.anchor,source:f.source,visible:f.visible,length:f.dist,clear:f.clear}
 }
}
let html=fs.readFileSync(clean?entry.original:entry.file,'utf8');
if(!clean)html=html.replace('window.r6Read=rx;',()=> '('+probe.toString()+')();window.r6Read=rx;');
async function main(browser){
 const url='http://play.invalid/index.html',ctx=await browser.newContext({viewport:{width:1024,height:576},deviceScaleFactor:1,serviceWorkers:'block'}),s=await ctx.newPage(),errors=[];
 await ctx.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body:html}):r.abort());
 s.on('pageerror',e=>errors.push(e.message));
 await s.clock.install({time:new Date('2026-01-01T00:00:00Z')});await s.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));await s.goto(url);await s.clock.runFor(192);
 const steps=[];
 for(const cmd of script){
  await execute(s,cmd.ops);
  const file=cmd.seq+'.jpg';await s.screenshot({path:b.f(file),quality:82});
  const image=await s.evaluate(async url=>{
   const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');c.width=128;c.height=72;const ctx=c.getContext('2d');ctx.drawImage(im,0,0,128,72);
   const a=ctx.getImageData(17,14,94,33).data,levels=[];
   for(let i=0;i<a.length;i+=4)levels.push((a[i]*.299+a[i+1]*.587+a[i+2]*.114));
   const mean=levels.reduce((s,x)=>s+x,0)/levels.length;return {mean,sigma:Math.sqrt(levels.reduce((s,x)=>s+(x-mean)**2,0)/levels.length)}
  },'data:image/jpeg;base64,'+fs.readFileSync(b.f(file)).toString('base64'));
  const info=clean?{}:await s.evaluate(()=>inspectRay());
  steps.push({k:cmd.seq,file,image,...info});
  console.log(cmd.seq,image.sigma.toFixed(3),info.p,info.source,info.hits?.[0]?.color);
  fs.writeFileSync(b.f('steps.json'),JSON.stringify(steps,null,1))
 }
 assert.deepEqual(errors,[]);
 if(!clean){
  fs.writeFileSync(b.f('decisions.json'),JSON.stringify(await s.evaluate(()=>inputHistory),null,1));
  const raw=await s.evaluate(()=>r6Read);
  b.save('retrace-'+player,raw,{axisFromView:true},{screens:steps.map(e=>({file:e.file,frame:e.seq}))});b.finish()
 }else{
  fs.writeFileSync(b.f('checks.json'),'[]');b.finish()
 }
 await ctx.close();
 if(steps.some(s=>s.image.sigma<3))process.exitCode=1
}
d.launch().then(async browser=>{try{await main(browser)}finally{await browser.close()}})
