'use strict';
const {classify}=require('./rules.cjs'),{depth}=require('./depth.cjs');
const {probe:geometry}=require('../../v2/spatial/index.cjs');
const {extra}=require('../../v2/panel.cjs');
const fs=require('node:fs'),path=require('node:path');
function measure(){
 window.gcRoute=(rows,raster)=>{
  const api=window.gcSpatial;
  if(!api||api.unavailable)throw Error(api?.unavailable||'Spatial adapter missing');
  const tall={stance:0,prone:0,crouch:0,yaw:0},estimates=[];
  // Find the physically blocked edge by bisection, independently of visuals.
  // Use only axis-aligned probes with a contact at both sides of the bracket.
  for(const s of rows){
   if(s.progress>s.intent-.09)continue;
   const [a,b]=s.direction,p=s.from;
   const blocked=t=>bodyBlockedSX(tall,p.x+t*a,p.z+t*b,0,0,0,p.layer);
   let lo=s.progress-.001,hi=s.progress+.101;
   const box=blocked(hi);
   if(!box||box.local||box.axes24||blocked(lo))continue;
   for(let j=0;j<12;j++){const mid=(hi+lo)/2;if(blocked(mid))hi=mid;else lo=mid}
   if(blocked(hi)!==box)continue;
   const edge=a?(a>0?box.l:box.r):(b>0?box.f:box.k);
   const radius=(edge-(a?p.x:p.z))*(a||b)-lo;
   if(Number.isFinite(radius)&&radius>0)estimates.push(radius);
   if(estimates.length>=96)break
  }
  estimates.sort((a,b)=>a-b);
  const radius=estimates.length>=6?Math.round(estimates[Math.floor(estimates.length/2)]*1e3)/1e3:api.actor.radius;
  const height=typeof bodyHeightSX==='function'?bodyHeightSX(tall):api.actor.body;
  // Some animated meshes are direct scene children, outside the static
  // map traversal. Treat their visible vertices like all other geometry.
  const moving=typeof shutters71==='undefined'?[]:shutters71.map(e=>e.mesh);
  const expanded={...api,geometry(add){
   api.geometry(add);
   for(const root of moving){
    if(!root?.visible)continue;
    root.updateWorldMatrix(true,true);
    root.traverseVisible(m=>{
     if(!m.isMesh||m.userData.ink||m.material?.side===T.BackSide||m.material?.visible===false)return;
     const v=new T.Vector3(),g=m.geometry,a=g.attributes.position,idx=g.index,points=[];
     for(let i=0;i<(idx?.count??a.count);i++){
      v.fromBufferAttribute(a,idx?idx.getX(i):i).applyMatrix4(m.matrixWorld);
      points.push([v.x,v.y,v.z])
     }
     add({points})
    })
   }
  }};
  return {rays:raster(expanded,rows,radius,height),profile:{radius,height,calibration:estimates.length,
    spread:estimates.length?estimates.at(-1)-estimates[0]:null,source:estimates.length>=6?'collision boundary':'adapter fallback'}}
 }
}
const probe={toString:()=>'function(){('+geometry.toString()+')();('+extra.toString()+')();('+measure.toString()+')();window.gcDepth='+depth.toString()+'}'};
async function collect(page,data,dir){
 const raw=data.samples.filter(s=>s.kind==='route');
 if(!raw.length)return {samples:[],screens:[],coverage:{routes:0,reason:'无可用直行样本'}};
 const measured=await page.evaluate(rows=>gcRoute(rows,gcDepth),raw.map(({intent,from,direction,progress,path,overlap})=>({intent,from,direction,progress,path,overlap})));
 const samples=raw.map((s,i)=>({...s,...measured.rays[i]}));
 const byType={},screens=[],choices=new Map();
 for(const s of samples){
  const v=classify(s),key=v.rules[0]||(v.flag===null?'unresolved':'clear');
  byType[key]=(byType[key]||0)+1;
  const kind=key==='clear'?(s.intent-s.progress>.3&&s.views.every(x=>x.gap!=null)?'contact':'clear'):key;
  if(kind==='clear')continue;
  const quality=(s.intent-s.progress)+Math.min(...s.views.map(v=>v.coverage));
  if(!choices.has(kind)||choices.get(kind).quality<quality)choices.set(kind,{s,quality})
 }
 if(dir){
  for(const [kind,{s}] of choices){
   const snap=i=>page.evaluate(([s,i])=>makeCard(s,i),[s,i]);
   const start=await snap(0),dt=Math.ceil(s.intent/2.88*500)+13;
   let mid,end;
   await page.keyboard.down('w');
   try{
    await page.clock.runFor(dt);mid=await snap(1);await page.clock.runFor(dt);end=await snap(2)
   } finally {await page.keyboard.up('w')}
   const file=kind+'.jpg';
   fs.writeFileSync(path.join(dir,file),Buffer.from(end.jpg,'base64'),{flag:'wx'});
   screens.push({id:s.id,kind,file,start:start.b,mid:mid.b,end:end.b,dt,held:end.b.held,
    actual:Math.hypot(end.b.x-start.b.x,end.b.z-start.b.z),expected:s.progress})
  }
 }
 return {samples,coverage:{routes:samples.length,...measured.profile,byType},screens}
}
module.exports={classify,probe,collect};
