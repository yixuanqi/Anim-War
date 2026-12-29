'use strict';
// Replay the rapid turn on a fresh copy. Try every 1 cm offset inside the
// per-frame diagnostic budget, using the previous local error transformed
// into the new orbit frame. This discrete test is not a proof of optimality.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{bind,folder,create}=require('./r6.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs'),{spawnSync}=require('child_process');
const [id,hash]=process.argv.slice(2),target='D24R6',entry=d.prepare(target);
const b=create(folder(id),target,bind(target,hash),{driver:fileSha(__filename),entry,frames:'real WebGL under virtual 16 ms clock',gridM:.01});
function install(){
 window.placeR6=([x,z,yaw,s])=>{
  const w=freshSX(),p=w.player;
  Object.assign(p,{x,z,view:yaw,yaw,stance:s,prone:+(s===2),crouch:+(s===1)});
  if(bodyBlockedSX(p,x,z))throw Error('invalid start');
  beginSX(w)
 };
 window.alternativesR6=()=>{
  const [old,now]=rx.frames.slice(-2),o=V(...old.pos),p=V(...now.anchor),q=V(...now.end);
  const error=o.clone().sub(V(...old.end)).applyAxisAngle(V(0,1,0),now.view-old.view);
  const center=q.clone().add(error),r=Math.max(.105,camera.near*Math.hypot(1,Math.tan(camera.fov*PI/360)*Math.hypot(1,camera.aspect))+.027);
  const mm=(now.t-old.t)*.25/16.7,grid=.01,k=Math.floor(mm/grid),a=V(),totals={};
  for(let x=-k;x<=k;x++)for(let y=-k;y<=k;y++)for(let z=-k;z<=k;z++){
   if((x*x+y*y+z*z)*grid*grid>mm*mm)continue;
   a.set(x*grid,y*grid,z*grid).add(center);
   const key=traceSX(o,a,r).id||traceSX(p,a,r).id||(a.y-heightSX(a.x,a.z)<r?'ground':'clear');
   totals[key]=(totals[key]||0)+1
  }
  return {tick:now.tick,i:now.i,budget:mm,r,center:center.toArray(),old:old.pos,now:now.pos,from:old.view,to:now.view,totals}
 }
}
fs.writeFileSync(entry.file,fs.readFileSync(entry.file,'utf8').replace('window.r6Read=rx;',()=> '('+install.toString()+')();window.r6Read=rx;'));
b.manifest.fixture=fileSha(entry.file);
async function go(browser){
 for(const [name,site] of [['C08-turn',[-22.96,2.6,Math.PI,2]],['C10-tree',[-9.4,12,2.62,0]],['C10-desk',[19.82338,.01389,3.29159,2]]]){
  const s=await d.open(browser,entry,'story',[1280,720]);
  try{
   await s.page.evaluate(v=>placeR6(v),site);await s.wait(304);
   const start=await s.page.evaluate(()=>r6Read.n);
   const turn=async dx=>s.page.evaluate(dx=>document.pointerLockElement.dispatchEvent(new MouseEvent('mousemove',{movementX:dx,bubbles:true})),dx);
   const hold=async(k,t)=>{await s.key.down(k);await s.wait(t);await s.key.up(k)};
   const marks={},pics=async k=>{marks[k]=await s.page.evaluate(()=>r6Read.n);await s.snap(b.f(name+'-'+k+'.jpg'))};
   if(name==='C08-turn'){
    const dir=fs.mkdtempSync(path.join(d.root,'.m9-work','r6-contact-'));
    let grid;
    for(let i=0;i<=92;i++){
     if(i===32){await pics('before');await turn(349)}
     if(i===36)await s.key.press('Space');
     if(i)await s.wait(16);
     if(i===32){await pics('turned');grid=await s.page.evaluate(()=>alternativesR6())}
     if(i===41)await pics('impact');
     await s.snap(path.join(dir,String(i).padStart(3,'0')+'.jpg'))
    }
    await s.wait(528);console.log(grid);fs.writeFileSync(b.f('clearance.json'),JSON.stringify(grid,null,2));
    const ff=spawnSync(d.env.FFMPEG_PATH||'ffmpeg',['-v','error','-framerate','125/8','-i',path.join(dir,'%03d.jpg'),'-c:v','libx264','-crf','17','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',b.f(name+'.mp4')],{env:d.env,windowsHide:true});
    assert.equal(ff.status,0,ff.stderr?.toString())
   }else{
    // The complete long orbit drew guard fire. Repeat its movement /
    // obstacle / aim portion immediately, preserving the live garrison.
    await pics('before');await hold('a',352);await hold('d',688);await hold('s',464);await s.wait(1536);
    await s.mouse.down({button:'right'});await s.wait(304);await pics('aim');await s.key.press('Space');await s.wait(192);
    await s.mouse.up({button:'right'});await s.wait(1536);await pics('release');
    if(marks.release-marks.aim<90)process.exitCode=1
   }
   const raw=await s.read();raw.frames=raw.frames.filter(f=>f.i>=start);
   raw.events=raw.events.filter(e=>e.frame>start);raw.ticks=raw.ticks.filter(t=>t.t>=raw.frames[0].t);
   const r=b.save(name,raw,{},{marks,site});assert.deepEqual(s.errors,[]);
   if(Object.keys(r.fail).some(k=>!k.startsWith('G5')))process.exitCode=1
  }finally{await s.ctx.close()}
 }
 b.finish()
}
d.launch().then(async browser=>{try{await go(browser)}finally{await browser.close()}})
