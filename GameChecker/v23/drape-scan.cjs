'use strict';
const {launch,candidate,open,fileSha,put,batch}=require('../campaign/input.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
async function scan(file){
  const {drape}=await import('./drape.mjs'),report={sha:fileSha(file),errors:[]};
  const url='data:text/javascript;base64,'+fs.readFileSync(require.resolve('../v22/animwar.mjs')).toString('base64');
  const browser=await launch();
  try{
    const page=await open(await browser.newContext({offline:true}),file,report);
    await page.locator('#hike').waitFor();
    const input=await page.evaluate(async url=>{
      const stage=await (await import(url)).tableau(document.createElement('canvas'));
      stage.pose(stage.duration);
      const {cover}=stage.parts,g=cover.geometry,pos=g.attributes.position;
      const points=Array.from({length:pos.count},(_,i)=>new stage.T.Vector3().fromBufferAttribute(pos,i).multiply(cover.scale).toArray());
      stage.close();
      return {points,indices:g.index?Array.from(g.index.array):null};
    },url);
    assert.deepEqual(report.errors,[]);
    return {...report,...drape(input)};
  }finally{await browser.close()}
}
module.exports={scan};
if(require.main===module)(async()=>{
  const r=await scan(candidate(process.argv[2]));
  if(process.argv.includes('--report')){
    const out=batch('drape');console.log(out,put(out,'result.json',JSON.stringify(r)));
  }
  console.log(r);
  if(process.argv.includes('--control')){
    assert.equal(r.sha,'9ab544dbd17537a853e9eaa0bda261330a711910c5dd79a54e5df5a109700b67');
    assert(r.risk);
  }else if(r.risk)process.exitCode=1;
})();
