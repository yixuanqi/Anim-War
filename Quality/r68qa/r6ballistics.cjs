'use strict';
const {launch,env}=require('../../GameChecker/adapters/animwar-r68/driver.cjs');
const fs=require('fs'),{fileSha}=require('../../GameChecker/core/model.cjs');
function tests(){
 let rows=[];
 for(let [name,x,z,yaw,s,pitch] of [['up',6.42,29,PI,2,0],['hit',6.42,29,PI,2,-.435],['down',6.42,29,0,2,.37],['across',6.42,29,PI/2,2,-.07],['rock',10.58,17.9,PI,0,0],['frame',15.8,.2,-PI/2,1,0]]){
  const d=freshSX();
  for(const u of d.units)u.hp=0;
  Object.assign(d.player,{x,z,view:yaw,yaw,stance:s,pitch,prone:+(s===2),crouch:+(s===1)});
  Object.assign(d.units[0],{x:x+sin(yaw)*5-cos(yaw)*.75,z:z+cos(yaw)*5+sin(yaw)*.75,hp:80,yaw:yaw+PI,mode:'contact',fact:{x,z,at:0,why:'see',until:16},cool:4});
  beginSX(d);inputSX('KeyX');inputSX('KeyX',false);
  for(let k=0;k<15;k++){stepSX();sxRender(1/30)}
  const a=camera.position.clone(),dir=camera.getWorldDirection(V());
  inputSX('Space');inputSX('Space',false);
  const m=muzzleSX(),ray=firePathSX(a,dir,m);
  rows.push({name,eye:a.toArray(),m:m.toArray(),q:ray.q.toArray(),tip:sxTip,hp:d.units[0].hp,log:sxLog.at(-1)})
 }
 const w=freshSX();Object.assign(w.player,{x:8,z:-6,yaw:-PI/2,view:-PI/2,pitch:0,stance:0,crouch:0,prone:0}); Object.assign(w.units[0],{x:-2,z:-6,yaw:PI/2,post:1});beginSX(w);
 for(let tick=0;tick<113;tick++){
  if(tick===58){inputSX('KeyX');inputSX('KeyX',false)}
  if(tick===64||tick===109){
   inputSX('Space');inputSX('Space',false);
   rows.push({name:'cross',tick,eye:camera.position.toArray(),hit:typeof tpsRig.hit==='string'?tpsRig.hit:null,m:muzzleSX().toArray(),guard:[w.units[0].x,w.units[0].z],tip:sxTip,hp:w.units[0].hp,log:sxLog.at(-1)})
  }
  stepSX();sxRender(1/30)
 }
 return rows
}
launch().then(async b=>{try{
 for(const file of process.argv.slice(2)){
  const ctx=await b.newContext(),page=await ctx.newPage(),url='http://shot.test/';
  const source=fs.readFileSync(file,'utf8').replace('/* SX QA SEAM */',()=>';window.ballisticTests='+tests.toString()+';');
  await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:source,contentType:'text/html;charset=utf-8'}):r.abort());
  await page.goto(url);const rows=await page.evaluate(()=>ballisticTests());
  console.log(JSON.stringify({file,hash:fileSha(file),rows}));await ctx.close()
 }
}finally{await b.close()}})
