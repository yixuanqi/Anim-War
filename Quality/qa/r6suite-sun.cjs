'use strict';
// Additional AW15 measurement. Freeze a single sample coordinate with the first
// daylight image only. Preserve the old coordinate, mask and result throughout.
const path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {fileSha,read}=require('../../GameChecker/core/model.cjs');
const {env}=environment(),sharp=require(require.resolve('sharp',{paths:[env.GC_PLAYWRIGHT_MODULE]}));
const [id]=process.argv.slice(2);assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-suite[AB][a-zA-Z0-9_-]+$/);
const j=path.join,dir=j(__dirname,'../evidence',id,'Quality/evidence/R5-night');
const cfg=read(j(dir,'checks.json')),old=read(j(dir,'sun.json'));
const c=cfg.cases.find(c=>c.version==='R'),summary=old.cases.find(c=>c.version==='R');
assert.equal(cfg.sha256,c.sha256);assert.equal(summary.sha256,c.sha256);assert.equal(old.source,fileSha(j(dir,'checks.json')));
(async()=>{
 const samples=[];let xy,mask;
 for(const row of [c.rows[0],c.rows.at(-1)]){
  const p=j(dir,row.image);assert.equal(row.digest,fileSha(p));
  const {data,info}=await sharp(p).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,1280);assert.equal(info.height,720);
  const rgb=(x,y)=>Array.from(data.subarray((y*1280+x)*3,(y*1280+x)*3+3));
  const points=[];
  // B4 daylight reference. Exclude the green tree in the legacy window.
  for(let y=25;y<118;y++)for(let x=900;x<1007;x++){
   const [r,g,b]=rgb(x,y);if(r>b+30&&g>b+30&&r>=g&&g>=180)points.push([x,y]);
  }
  if(!xy){
    assert.ok(points.length>500);
    const center=[0,1].map(k=>points.reduce((s,p)=>s+p[k],0)/points.length);
    const cost=([x,y])=>Math.hypot(x-center[0],y-center[1]);
    xy=points.reduce((p,q)=>cost(p)<=cost(q)?p:q);
    mask=new Set(points.map(([x,y])=>y*1280+x));
  }
  const common=points.filter(([x,y])=>mask.has(y*1280+x)).length;
  samples.push({time:row.time,image:row.image,area:points.length,iou:common/(points.length+mask.size-common),
    sky:row.sky,legacyPixel:row.disc,daylightReferencePixel:rgb(...xy)});
 }
 const night=samples.at(-1);assert.ok(night.time.startsWith('00:'));
 const visible=night.iou>.9&&night.sky[2]>night.sky[0]+80&&night.daylightReferencePixel[0]>night.daylightReferencePixel[2]+30;
 console.log(JSON.stringify({id,sha256:c.sha256,driver:fileSha(__filename),xy,samples,originalVisible:summary.visible,visible}));
})().catch(e=>{console.error(e.stack);process.exitCode=2});

