'use strict';
// A first/last byte change is not sufficient to detect a permanent sun.
// Preserve that original result separately and test the shape at a fixed view.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const {env}=environment(),sharp=require(require.resolve('sharp',{paths:[env.GC_PLAYWRIGHT_MODULE]}));
const dir=path.resolve(__dirname,'../evidence/R5-night');
async function main(){
 const raw=read(path.join(dir,'checks.json'));assert.equal(raw.tree,frozen());assert.deepEqual(raw.errors,[]);
 const cases=[];
 for(const c of raw.cases){
  const samples=[];
  for(const row of c.rows){
   const f=path.join(dir,row.image);
   assert.equal(fileSha(f),row.digest);
   const {data,info}=await sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true});
   assert.equal(info.width,1280);assert.equal(info.height,720);
   const mask=[];
   for(let y=2;y<25;y++)for(let x=960;x<1110;x++){
    const i=(y*1280+x)*3,r=data[i],g=data[i+1],b=data[i+2];
    if(r>b+30&&g>b+30)mask.push(y*1280+x);
   }
   const set=new Set(mask);
   const ref=samples[0]?.mask||mask;
   const common=ref.filter(z=>set.has(z)).length,union=mask.length+ref.length-common;
   samples.push({time:row.time,file:row.image,area:mask.length,iou:common/union,sky:row.sky,sun:row.disc,mask});
  }
  const night=samples.at(-1);assert.ok(night.time.startsWith('00:'));assert.ok(samples[0].area>500);
  const visible=night.iou>.9&&night.sky[2]>night.sky[0]+80&&night.sun[0]>night.sun[2]+30;
  cases.push({version:c.version,sha256:c.sha256,visible,samples:samples.map(({mask,...row})=>row)});
 }
 const r=cases.find(c=>c.version==='R');
 const checks=[{id:'night/disc',step:r.samples.length-1,ok:!r.visible,message:'午夜不应仍呈现相同机位的白昼蓝天和日轮'}];
 put(path.join(dir,'sun.json'),{tree:raw.tree,sha256:r.sha256,source:fileSha(path.join(dir,'checks.json')),driver:fileSha(__filename),cases,checks});
 for(const c of cases)console.log(c.version,c.visible,c.samples[0],c.samples.at(-1));
 if(!checks[0].ok)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=2});
