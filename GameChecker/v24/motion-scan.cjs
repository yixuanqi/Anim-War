'use strict';
const {launch,open,fileSha,batch,put,candidate}=require('../campaign/input.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const url='data:text/javascript;base64,'+fs.readFileSync(require.resolve('../v23/stage.mjs')).toString('base64');
async function sample(url){
  const {tableau}=await import(url),{actor}=await import('aw/web/actors.mjs');
  const s=await tableau(document.createElement('canvas'));
  function markers(a,i){
    const {legs,torso,arms}=a.userData;
    a.updateMatrixWorld(true);
    const pos=o=>o.getWorldPosition(new s.T.Vector3()).sub(a.position).toArray();
    const points={center:pos(torso)};
    for(const [n,k] of legs.entries()){
      points['ankle'+n]=pos(k.foot);
      points['shin'+n]=pos(k.calf);
      points['hand'+n]=pos(arms[n].paw);
    }
    return {time:i/30,points};
  }
  try{
    const walk=pain=>{
      const a=actor(s.root,0x939439,true);a.rotation.y=Math.PI;
      const rows=[];
      for(let i=0;i<=60;i++){
        a.position.set(-6,0,4.5-i*.1);
        a.userData.walk(i*.1*Math.PI/.51,i?1:0,0,i/30,{mode:'walk',pain,dt:i?1/30:0});
        rows.push(markers(a,i));
      }
      return rows;
    };
    const free=walk(.27),injured=walk(.95);
    const side=[[],[]];
    s.pose(9);
    for(let i=1;i<=48;i++){
      s.pose(9+i/30,{x:-6+i*1.6/30,z:4.5});
      for(const [k,track] of side.entries())track.push(markers(s.parts.party[k].a,i));
    }
    return {free,injured,side};
  }finally{s.close()}
}
async function main(){
  const file=candidate(process.argv[2]),out=process.argv.includes('--report')?batch('markers'):null;
  const {compareMotion,cycles}=await import('./movement.mjs');
  const report={out,sha:fileSha(file),errors:[]},b=await launch();
  try{
    const page=await open(await b.newContext({offline:true}),file,report);
    await page.locator('#hike').waitFor();
    const rows=await page.evaluate(sample,url);
    report.difference=compareMotion(rows.free,rows.injured);
    report.lateral=rows.side.map(f=>[0,1].map(i=>cycles(f,'ankle'+i,.022)));
    report.stride=[rows.free,rows.injured].map(f=>[0,1].map(i=>cycles(f,'ankle'+i,.024)));
    assert.deepEqual(report.errors,[]);assert.equal(report.sha,fileSha(file));
    if(out)put(out,'result.json',JSON.stringify({...report,rows}));
    console.log(JSON.stringify(report));
  }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=2});
