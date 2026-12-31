'use strict';
// Post-detection replay in isolated pages. These subjects came from the
// frozen detector's R7.1 calibration pass, never the anonymous trial.
const path=require('node:path'),fs=require('node:fs'),z=require('node:zlib');
const {spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const {open,fileFor,env,session}=require('../../v2/core/harness.cjs');
const {digest}=require('../../v2/core/integrity.cjs');
const {probe}=require('../tempo/index.cjs');
function cameraProbe(){
 const stage=document.createElement('canvas');
 stage.width=960;stage.height=444;
 const g=stage.getContext('2d');
 let unit,rig,cams;
 const step=()=>{stepSX();if(typeof prepareMotionSX==='function')prepareMotionSX(SX_STEP);drawDutySX(sx,SX_STEP)};
 window.shotStart=(t,offset=0)=>{
   const d=freshSX();if(typeof setupDutySX==='function')setupDutySX(d);
   beginSX(d);
   while(sx.tick<t.tick&&!sxPage)step();
   unit=sx.units.find(x=>x.id===t.actor);
   if(sx.tick!==t.tick||Math.hypot(unit.x-t.at[0],unit.z-t.at[1])>.001)throw Error('起点重播不符');
   const p=sx.player;Object.assign(p,t.player);
   if(offset){
    const yaw=t.bearing+offset;
    Object.assign(p,{x:unit.x+Math.sin(yaw)*t.range,z:unit.z+Math.cos(yaw)*t.range,yaw:yaw+Math.PI,view:yaw+Math.PI});
    p.layer=riverLane24(p.x,p.z,unit.layer||'land',sx.river)
   }
   const valid=!!p.layer&&!bodyBlockedSX(p,p.x,p.z,0,0,p.yaw,p.layer)&&seeSX(unit,p)>.56&&
     !sx.units.some(u=>!u.gone&&!u.riding&&Math.hypot(u.x-p.x,u.z-p.z)<1.7);
   rig=dutyActorsSX.get(unit.id);
   const center=V(unit.x,floorAtSX(unit)+1.25,unit.z);
   // Choose the oblique view with more clearance from other soldiers.
   const room=yaw=>{
    const eye=center.clone().add(V(Math.sin(yaw)*4.35,.92,Math.cos(yaw)*4.35));
    if(traceSX(center,eye).id)return -1;
    return Math.min(...sx.units.filter(e=>e!==unit&&!e.gone&&!e.riding).map(e=>{
     const dx=e.x-unit.x,dz=e.z-unit.z,along=Math.max(0,Math.min(4.35,dx*Math.sin(yaw)+dz*Math.cos(yaw)));
     return Math.hypot(dx-along*Math.sin(yaw),dz-along*Math.cos(yaw))
    }))
   };
   const view=[t.bearing+.87,t.bearing-.87].sort((a,b)=>room(b)-room(a))[0];
   cams=[0,1].map(i=>{
    const c=new T.PerspectiveCamera(i?47:39,480/390,.03,160);
    if(i)c.position.copy(center).add(V(.02,8.5,1.4));
    else c.position.copy(center).add(V(Math.sin(view)*4.35,.92,Math.cos(view)*4.35));
    c.lookAt(center);return c;
   });
   return {valid,player:[p.x,p.z],target:[unit.x,unit.z],offset,lens:cams.map(c=>c.position.toArray())};
 };
 window.shotFrame=(film)=>{
   if(sxPage)return null;
   step();
   const e=unit,a=muzzleGuardSX(e),q=targetSX(sx.player,!!e.highShot),b=traceSX(a,q);
   const allies=sx.units.filter(u=>u!==e&&u.hp>0&&!u.gone&&!u.riding&&acrossSX(a,q,solidSX(u.x,floorAtSX(u)+1,u.z,.85,2,.85,'ally'))<1);
   const body=rig.root.rotation.y;
   const r={tick:sx.tick,at:[e.x,e.z],rendered:body,mode:e.mode,sim:e.yaw,shots:e.shots||0,stuck:e.stuck||0,
    obstacle:b.id,ally:allies.map(u=>u.id),visible:seeSX(e,sx.player)};
   if(!film)return r;
   const prev=scene.background;
   try{
    if(!prev)scene.background=new T.Color(0xbfd7e4);
    g.fillStyle='#122e30';g.fillRect(0,0,960,444);
    cams.forEach((c,i)=>{renderer.render(scene,c);g.drawImage(canvas,i*480,0,480,390)});
    g.fillStyle='#ede8dc';g.font='bold 18px "Microsoft YaHei"';
    g.fillText(e.name+'   /   斜前方   第 '+sx.tick+' 步     朝向 '+(body*180/Math.PI).toFixed(1)+'°',16,423);
    g.fillText('固定俯视     '+(sx.tick*SX_STEP).toFixed(2)+' s     0.5 ×',498,423);
    g.fillStyle='#d9b06b';g.fillRect(479,0,2,390);
    r.frame=stage.toDataURL('image/jpeg',.91).split(',')[1];
   }finally{scene.background=prev}
   return r;
 }
}
function encode(file,images){
 for(const [args,input] of [
  [['-f','image2pipe','-framerate','15','-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-n',file],Buffer.concat(images)],
  [['-xerror','-i',file,'-f','null','-'],null]]){
  const r=spawnSync(env.FFMPEG_PATH||'ffmpeg',['-v','error',...args],{env,input,windowsHide:true,timeout:60000});
  if(r.status!==0)throw Error(r.stderr?.toString()||r.error?.message||'FFmpeg')
 }
}
const arc=x=>Math.abs(Math.atan2(Math.sin(x),Math.cos(x)));
function summary(frames){
 const during=frames.slice(73,120);
 return {n:during.length,simRange:Math.max(...during.map(f=>f.sim))-Math.min(...during.map(f=>f.sim)),
  yawRange:Math.max(...during.map(f=>f.rendered))-Math.min(...during.map(f=>f.rendered)),
  maxStep:Math.max(...during.slice(1).map((f,i)=>arc(f.rendered-during[i].rendered))),
  peakOffset:Math.max(...during.map(f=>Math.hypot(...f.at.map((u,i)=>u-during[0].at[i])))),
  blocked:during.filter(f=>f.obstacle).length,friendly:during.filter(f=>f.ally.length).length,
  shots:during.at(-1).shots-during[0].shots,stuck:during.at(-1).stuck-during[0].stuck,
  contacts:during.filter(f=>f.mode==='contact').length};
}
async function run(){
 const file=path.resolve(__dirname,'../../v2/results/field/regression/kinetics/samples.json.gz');
 const d=JSON.parse(z.gunzipSync(fs.readFileSync(file)));
 const out=process.argv[2]?path.resolve(process.argv[2]):path.join(__dirname,'film');
 fs.mkdirSync(out);const b=await open();
 const compose={toString:()=>'function(){('+probe.toString()+')();('+cameraProbe.toString()+')()}'};
 const results=[];
 try{
  for(const id of ['corporal7','scout7']){
   const t=d.incidents.find(i=>i.fixture.actor===id).fixture;
   const rec=await session(b,fileFor('D24R71'),compose,async p=>{
    const ref=await p.evaluate(t=>window.gcKinetics.encounter(t,5).trace.map(s=>s.frame.facing),t);
    const start=await p.evaluate(t=>window.shotStart(t),t);assert.ok(start.valid);
    const frames=[],images=[];
    for(let i=0;i<ref.length;i++){
     const {frame,...r}=await p.evaluate(()=>window.shotFrame(true));
     frames.push(r);images.push(Buffer.from(frame,'base64'));
     if(i===73||i===77||i===80)fs.writeFileSync(path.join(out,id+'-'+i+'.jpg'),images[i]);
    }
    const maxError=Math.max(...frames.map((f,i)=>arc(f.rendered-ref[i])));assert.ok(maxError<.00001,maxError+' yaw mismatch');
    let control=null;
    for(const offset of [.35,-.35,.52,-.52,.22,-.22,.16,-.16,.67,-.67]){
     const setup=await p.evaluate(([t,k])=>window.shotStart(t,k),[t,offset]);
     if(!setup.valid)continue;
     const rows=await p.evaluate(n=>Array.from({length:n},()=>window.shotFrame(false)).filter(Boolean),ref.length);
     if(rows.length<120){if(!control)control={setup,frames:rows,summary:null,censored:true};continue;}
     control={setup,frames:rows,summary:summary(rows)};break
    }
    const movie=path.join(out,id+'.mp4');encode(movie,images);
    return {id,t,start,frames,ref,maxError,summary:summary(frames),control,video:id+'.mp4',sha256:digest(movie)}
   });
   const {data:r}=rec;console.log(id,r.maxError,r.summary,r.control?.summary);
   results.push(rec)
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(results,null,2));
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
