'use strict';
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{create,bind,folder}=require('./r6.cjs'),{fileSha}=require('../../GameChecker/core/model.cjs'),fs=require('fs'),assert=require('assert/strict');
const [hash,id]=process.argv.slice(2),target='D24R6',entry=d.prepare(target);
const rows=[{},...Object.entries({fov:[50,58],arm:[4.6,5.8],look:[.5,1.5],shoulder:[0,.3],aimShoulder:[.65,.85,1.05],aimArm:[4,4.6],aimIn:[140,300],aimOut:[150,320],zoom:[6],fixed:[true],release:[60,150]}).flatMap(([key,values])=>values.map(v=>({[key]:v})))];
const b=create(folder(id),target,bind(target,hash),{rows,description:'same standing start. RMB on / off, equal displacement, then 3.168 rad, return.'});
b.manifest.params=fileSha(__filename);b.manifest.diagnostic=entry;
const summary=[];
async function run(browser){
 for(const opt of rows){
  const name=Object.keys(opt).length?Object.entries(opt)[0].join('-'):'default';
  const s=await d.open(browser,entry,'story',[1280,720],false,opt);
  try{
   const mark=()=>s.inner.evaluate(()=>r6Read.n);
   await s.key.press('z');await s.wait(1120);
   const start=await mark();await s.snap(b.f(name+'-free.jpg'));
   await s.mouse.down({button:'right'});await s.wait(560);const aim=await mark();
   await s.snap(b.f(name+'-aim.jpg'));await s.mouse.up({button:'right'});await s.wait(640);
   const turn=async(n)=>{for(let i=0;i<44;i++){
    const dx=Math.round((i+1)*n/44)-Math.round(i*n/44);
    await s.inner.evaluate(dx=>document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{movementX:dx,bubbles:true})),dx);
    await s.wait(32)
   }};
   await turn(704);const equal=await mark();
   if(opt.look)await turn(Math.round(704/opt.look)-704);
   const end=await mark();await s.wait(400);const hold=await mark();await s.wait(1120);
   const raw=await s.read();raw.frames=raw.frames.filter(f=>f.i>=start);const get=i=>raw.frames.find(f=>f.i===i);
   assert.deepEqual(s.errors,[]);assert.ok(get(start).stance===0);
   const r=b.save(name,raw,{...opt,variable:!!opt.zoom},{start,aim,equal,end,hold});
   const frame=f=>({i:f.i,arm:f.arm,dist:f.dist,side:f.side,fov:f.fov,hFov:360/Math.PI*Math.atan(f.aspect*Math.tan(f.fov*Math.PI/360)),height:(f.bounds[3]-f.bounds[2])/2,center:f.bounds[1],pixelsAt15m:720/(30*Math.tan(f.fov*Math.PI/360))});
   const recovery=raw.frames.filter(f=>f.i>=end).find(f=>Math.abs(f.dist-raw.frames.at(-1).dist)<.05);
   const angles=get(equal).view-get(start).view;
   summary.push({name,opt,free:frame(get(start)),ads:frame(get(aim)),angles,eqAngle:get(end).view-get(start).view,recover:recovery?.t-get(end).t,peak:r.stats.residual.max,errors:r.counts});
   fs.writeFileSync(b.f('parameters.json'),JSON.stringify(summary,null,2))
  }finally{await s.ctx.close()}
 }
 b.finish()
}
d.launch().then(async browser=>{try{await run(browser)}finally{await browser.close()}})
