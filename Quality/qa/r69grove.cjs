'use strict';
// Run from AnimWar with the Game Checker environment. Observe real unbatched vertices
// then render normally. The authored start poses are diagnostic fixtures, not free play.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const [target,id]=process.argv.slice(2);
assert.ok(['D24R68','D24R69'].includes(target));assert.match(id,/^R69-[\w-]+$/);
const out=path.join(d.root,'Quality/evidence',id);
fs.mkdirSync(out);
const report={target,id,driver:fileSha(__filename),poses:[],errors:[],failures:[]};
const save=()=>fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(report,null,2));
function probe(){
 window.trees69=[];
 window.measure69=(o,y,world=false)=>{
  let lo=1e6,hi=-1e6,lowLeaf=1e6,fruit=0;
  o.updateWorldMatrix(true,true);
  o.traverseVisible(m=>{
   if(!m.isMesh||m.material===outline||m.material.visible===false)return;
   const v=m.geometry.attributes.position,a=V();
   const isLeaf=m.userData.softSight353;
   if(m.geometry.type==='SphereGeometry'&&!isLeaf)fruit++;
   for(let i=0;i<v.count;i++){
    a.fromBufferAttribute(v,i).applyMatrix4(m.matrixWorld);
    if(!world)a.project(camera);
    lo=Math.min(lo,a.y);hi=Math.max(hi,a.y);if(isLeaf)lowLeaf=Math.min(lowLeaf,a.y)
   }
  });
  return {h:world?hi-y:(hi-lo)/2,leaf:lowLeaf-y,fruit,lo,hi}
 };
 window.site69=([x,z,view,pitch])=>{
  const s=freshSX(),p=s.player;
  Object.assign(p,{x,z,view,yaw:view,pitch,stance:0,crouch:0,prone:0,layer:'land'});
  const b=bodyBlockedSX(p,x,z);if(b)return b.id||'blocked';
  beginSX(s);return null
 };
 window.inspect69=()=>{
  const y=hero.position.y,body=measure69(hero,y,true),screen=measure69(hero,0);
  const trees=trees69.map(row=>{
   const {x,y,z,h}=row,foot=V(x,y,z).project(camera),tip=V(x,y+h,z).project(camera);
   const registered=canopyArmSX.find(b=>b.x===x&&b.z===z).leaves;
   return {...row,covered:Math.max(...registered.map(b=>b.t))-y,screenH:(tip.y-foot.y)/2,screenX:foot.x,foot:foot.y,tip:tip.y}
  });
  return {tick:sx.tick,body,screen,visible:hero.visible,trees,eye:camera.position.toArray(),fov:camera.fov,arm:tpsRig.arm}
 };
}
async function run(){
 const entry=d.prepare(target);
 report.source=entry.source;
 assert.equal(entry.source,JSON.parse(fs.readFileSync(path.join(d.root,target,'build.json'))).hash);
 const before=fs.readFileSync(entry.file,'utf8'),marker='function registerCrownSX(root,x,z,scale,type){';
 assert.equal(before.split(marker).length,2);
 fs.writeFileSync(entry.file,before.replace(marker,()=> '('+probe.toString()+')();\n'+marker+
  "\n if(type==='apple')trees69.push({x,z,y:root.position.y,scale,...measure69(root,root.position.y,true)});"));
 const b=await d.launch();
 try{
  const s=await d.open(b,entry,'story',[1597,1024]);
  for(const [name,...at] of [['east',40,32,3.93,.212],['grove',38,30.4,3.82,.182],['road',33,31,3.56,.1],['row',33.45,29.3,3.37,.12],['fence',24.18,29.58,3.1,.1],['field',16.9,17.8,3.38,.12],['orchard',36.6666,21.465,3.162,.1]]){
   const blocked=await s.page.evaluate(a=>site69(a),at);assert.equal(blocked,null,name+' starts blocked: '+blocked);
   await s.wait(352);
   const shot=await s.page.evaluate(()=>inspect69());
   await s.snap(path.join(out,name+'.jpg'));
   const {trees,body,screen,visible}=shot;
   const rows=trees.filter(t=>t.x>24&&t.z>=10&&t.z<27);
   const minRatio=Math.min(...rows.map(t=>t.h/body.h)),minLeaf=Math.min(...rows.map(t=>t.leaf));
   if(rows.length!==12||trees.length<17||!visible||body.h<=0)report.failures.push(name+' invalid scene/visibility');
   if(rows.some(t=>t.fruit!==8))report.failures.push(name+' wrong fruit count');
   if(trees.some(t=>t.covered<t.h-.001))report.failures.push(name+' upper foliage absent from camera sweep');
   if(minRatio<2)report.failures.push(name+' orchard height < 2 standing characters');
   if(minLeaf<body.h+.15)report.failures.push(name+' crown starts below ear clearance');
   console.log(name,'unprotected',trees.filter(t=>t.covered<t.h-.001).length,'trees',trees.length,rows.length,'min height',Math.min(...rows.map(t=>t.h)).toFixed(2),'lowest leaves',minLeaf.toFixed(2),'rabbit',body.h.toFixed(2),'ratio',minRatio.toFixed(3),'rabbit screen',screen.h.toFixed(2),'fov',shot.fov,'visible',visible);
   report.poses.push({name,at,minRatio,minLeaf,...shot});save()
  }
  report.errors.push(...s.errors);await s.ctx.close()
 }finally{await b.close();save()}
 if(report.errors.length||report.failures.length)process.exitCode=2
}
withWorkspace(path.join(d.root,'GameChecker'),path.join(d.root,'.m9-work'),run,{isolateTemp:true}).catch(e=>{console.error(e.stack);report.errors.push(e.message);save();process.exitCode=1});
