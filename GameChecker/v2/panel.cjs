'use strict';
// Post-prediction audit, not part of the detector. Draw a balanced review sample.
// Keep frames and measured movement apart from status and map coordinates.
const {home,read,save,digest,hash}=require('./core/integrity.cjs');
const {open,session,fileFor}=require('./core/harness.cjs'),{checkLock}=require('./core/blind.cjs');
const {probe}=require('./spatial/index.cjs');
const path=require('node:path'),fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict');
const field=path.join(home,'results','field'),out=path.join(home,'results','panel');
function extra(){
 const pane=document.createElement('canvas');pane.width=1080;pane.height=450;
 const g=pane.getContext('2d'),lens=new T.PerspectiveCamera(42,360/202,.05,150);let a;
 window.makeCard=(s,i)=>{
  if(!i){
   beginSX(freshSX());gcSpatial.place(s);a=gcSpatial.read()
  }
  const b=gcSpatial.read(),[dx,dz]=s.direction;
  const t=V(a.x+dx*s.intent*.5,heightSX(a.x,a.z)+.94,a.z+dz*s.intent*.5);
  const old=scene.background;
  try{
   sxRender(.016);
   g.fillStyle='#b4e0eb';g.fillRect(i*360,0,360,450);
   g.drawImage(canvas,i*360,0,360,202);
   if(!old)scene.background=new T.Color(0xb4e0eb);
   const v1=V(-5.8*dz,3.9,5.8*dx),v2=V(5.8*dz,3.9,-5.8*dx);
   const v=[v1,v2].find(v=>!traceSX(t,t.clone().add(v)).id)||V(.03,7,.3);
   lens.position.copy(t).add(v);lens.lookAt(t);renderer.render(scene,lens);g.drawImage(canvas,i*360,202,360,202)
  }finally{scene.background=old}
  g.fillStyle='#163234';g.fillRect(i*360,404,360,46);g.fillStyle='white';g.font='16px "Microsoft YaHei"';
  g.fillText('按 W   '+(b.tick-a.tick)+' 步      位移 '+Math.hypot(b.x-a.x,b.z-a.z).toFixed(2)+' m',i*360+24,432);
  return {b,jpg:i===2?pane.toDataURL('image/jpeg',.9).split(',')[1]:null}
 }
}
const version={north:'D24C',south:'D24D'};
function sample(which,seen){
 const dir=path.join(field,which,'spatial'),{samples}=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,'samples.json.gz'))));
 const {flags}=read(path.join(dir,'review.json'));
 const ids=new Map(flags.flatMap(f=>(f.members||[f.id]).map(id=>[id,f.rule])));
 const reps=new Set(flags.map(x=>x.id));
 const pool=samples.filter(s=>s.kind==='route'&&!s.restricted&&s.from.layer==='land').map(s=>({s,which,priority:hash(which+'|'+s.id+'|sample1'),rule:ids.get(s.id)||''})).sort((a,b)=>a.priority.localeCompare(b.priority));
 const chosen=[];
 function pick(n,fn){
  for(const t of pool){
   const {s}=t;
   if(seen.some(b=>Math.hypot(b.x-s.from.x,b.z-s.from.z)<2.1)||!fn(t))continue;
   seen.push(s.from);chosen.push(t);if(!--n)break
  }
  assert.equal(n,0,'short pool')
 }
 pick(2,t=>reps.has(t.s.id)&&t.rule==='route.penetration');
 pick(3,t=>reps.has(t.s.id)&&t.rule==='route.invisible');
 pick(3,t=>!t.rule&&t.s.progress<t.s.intent-.1);
 pick(2,t=>!t.rule&&t.s.progress>=t.s.intent-.1);
 return chosen
}
async function panel(){
 checkLock();
 const seen=[],cases=['north','south'].flatMap(k=>sample(k,seen)).sort((a,b)=>hash(a.priority).localeCompare(hash(b.priority)));
 fs.mkdirSync(out);const index=[];const b=await open();
 try{
  for(const [i,{s,which,rule}] of cases.entries()){
   const id='P'+String(1+i).padStart(2,'0');
   const both={toString:()=>'function(){('+probe.toString()+')();('+extra.toString()+')()}'};
   const rec=await session(b,fileFor(version[which]),both,async page=>{
    const snap=i=>page.evaluate(([s,i])=>makeCard(s,i),[s,i]);
    const start=await snap(0);await page.keyboard.down('w');
    const duration=Math.ceil(s.intent/2.88*1000)+25;
    await page.clock.runFor(Math.ceil(duration*.5));const mid=await snap(1);
    await page.clock.runFor(Math.floor(duration*.5));const last=await snap(2);
    await page.keyboard.up('w');
    const f=path.join(out,id+'.jpg');fs.writeFileSync(f,Buffer.from(last.jpg,'base64'));
    return {start:start.b,mid:mid.b,end:last.b,duration,photo:digest(f)}
   },{viewport:{width:800,height:450}});
   index.push({id,which,rule,sample:s,...rec});console.log(id)
  }
  save(path.join(out,'index.json'),index)
 }finally{await b.close()}
}
module.exports={extra};
if(require.main===module)panel().catch(e=>{console.error(e);process.exitCode=2});

