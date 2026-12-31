'use strict';
// Post-score diagnostics, independent of classification. Render unmodified meshes
// from alternative cameras and measure repeated progress with page keyboard only.
const {session,open,fileFor}=require('../../v2/core/harness.cjs');
const {probe:spatial}=require('../../v2/spatial/index.cjs');
const {extra}=require('../../v2/panel.cjs');
const {out}=require('../core/archive.cjs');
const {readData}=require('../core/field.cjs');
const {read,save}=require('../../v2/core/integrity.cjs');
const fs=require('node:fs'),path=require('node:path');
function inspect(){
 window.stopBox=(s)=>{
  const p=sx.player,[dx,dz]=s.direction;
  for(let a=0;a<=.24;a+=.005){
   const b=bodyBlockedSX(p,p.x+dx*a,p.z+dz*a);
   if(b)return {key:b.id,margin:a,bounds:[b.l,b.r,b.b,b.t,b.f,b.k],center:[b.x,b.z],player:[p.x,p.z]}
  }
  return null
 };
 window.renderSupport=s=>{
  const [x,y,z]=s.com;
  const img=document.createElement('canvas');img.width=960;img.height=270;
  const g=img.getContext('2d'),cam=new T.PerspectiveCamera(46,480/270,.04,260);
  const radius=Math.max(...s.contacts.map(t=>Math.hypot(t.point[0]-x,t.point[2]-z)));
  const r=Math.max(s.height*1.55,radius*1.85,1);
  const positions=[V(.8,.49,.65),V(-.58,.23,-.83)];sxRender(0);
  for(let i=0;i<positions.length;i++){
   cam.position.copy(V(x,y,z)).add(positions[i].multiplyScalar(r));
   cam.lookAt(V(x,y,z));renderer.render(scene,cam);
   g.drawImage(canvas,480*i,0,480,270)
  }
  return img.toDataURL('image/jpeg',.9).split(',')[1]
 }
}
async function main(){
 const dir=path.join(__dirname,'physics');fs.mkdirSync(dir);
 const raw=path.join(out,'field/regression'),route=readData(raw,'route'),surface=readData(raw,'support');
 const stops=read(path.join(raw,'route/review.json')).rows.filter(x=>x.rules.includes('route.invisible'));
 const bases=read(path.join(raw,'support/review.json')).rows;
 const b=await open();
 try{
  const both={toString:()=>'function(){('+spatial.toString()+')();('+extra.toString()+')();('+inspect.toString()+')()}'};
  const rec=await session(b,fileFor('D24R71'),both,async page=>{
   const statics=[],journeys=[];
   for(const r of bases){
    const s=surface.samples.find(x=>x.id===r.id),file=r.id+'.jpg';
    const pic=await page.evaluate(x=>renderSupport(x),s);
    fs.writeFileSync(path.join(dir,file),Buffer.from(pic,'base64'));statics.push({file,s,review:r})
   }
   for(const r of stops){
    const t=route.samples.find(x=>x.id===r.id);
    if(t.overlap)continue;
    for(const offset of [0,-.8,.8,-1.6,1.6]){
     const s=structuredClone(t);s.from.z+=offset;
     const valid=await page.evaluate(x=>!!gcSpatial.legal(x.x,x.z,x.layer),s.from);
     if(!valid){journeys.push({id:s.id,offset,valid});continue}
     const snap=i=>page.evaluate(([s,i])=>makeCard(s,i),[s,i]);
     const a=await snap(0);await page.keyboard.down('w');
     let mid,end;
     try{await page.clock.runFor(650);mid=await snap(1);await page.clock.runFor(650);end=await snap(2)}
     finally{await page.keyboard.up('w')}
     const box=await page.evaluate(s=>stopBox(s),s),file=r.id+'-'+offset+'.jpg';
     fs.writeFileSync(path.join(dir,file),Buffer.from(end.jpg,'base64'));
     journeys.push({id:s.id,offset,valid,file,box,start:a.b,mid:mid.b,last:end.b,distance:Math.hypot(end.b.x-a.b.x,end.b.z-a.b.z)})
    }
   }
   return {statics,journeys}
  });
  save(path.join(dir,'report.json'),rec);console.log(rec.data.journeys.map(x=>[x.id,x.offset,x.distance,x.box?.key]))
 }finally{await b.close()}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1});
