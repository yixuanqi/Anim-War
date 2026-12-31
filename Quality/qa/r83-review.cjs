'use strict';
// Reconstruct the same soil, weather and scripted poses in two fresh, offline
// contexts. No debug state writes or capture-camera substitutes on the slope.
const {launch,candidate,open,advance,click,batch,put,fileSha}=require('../../GameChecker/campaign/input.cjs');
const {route,waypoints}=require('../../GameChecker/v23/gait-scan.cjs');
const {field,river}=require('./r82-review.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const source=require.resolve('../../GameChecker/v23/stage.mjs');
const views={...require('../../Campaign/r82/views.json'),
  body:[[1.44,1.07,-2.19],[0,.86,0],43],feet:[[1.65,.42,-.79],[0,.31,0],31]};
const scene=fs.readFileSync(source,'utf8').replace('const views={','const views={...'+JSON.stringify(views)+',');
const url='data:text/javascript;base64,'+Buffer.from(scene).toString('base64');
async function slope(p,save){
  await click(p,'#journey');await click(p,'#cutSkip');
  const dom=p.frameLocator('#river');
  await dom.locator('[data-page=new]').waitFor({state:'visible'});
  await p.clock.runFor(192);
  await click(p,'[data-page=new]',dom);await advance(p,500);
  await p.mouse.down({button:'right'});await advance(p,1000);
  await p.mouse.up({button:'right'});await advance(p,320);
  await p.keyboard.press('z');await advance(p,1200);
  await p.keyboard.down('w');await advance(p,1300);await advance(p,360);await p.keyboard.up('w');
  await advance(p,320);
  async function seq(id,times,interval,chosen){
    const clips=[];
    for(let i=0;i<times;i++){
      await advance(p,interval);
      if(chosen.includes(i))clips.push((await p.screenshot({type:'jpeg',quality:95})).toString('base64'));
    }
    assert.equal(clips.length,12);
    const data=await p.evaluate(async clips=>{
      const c=document.createElement('canvas');c.width=1600;c.height=768;
      const g=c.getContext('2d');
      for(const [i,b] of clips.entries()){
        const pic=new Image();pic.src='data:image/jpeg;base64,'+b;await pic.decode();
        g.drawImage(pic,i%4*400,Math.floor(i/4)*256,400,256);
      }
      return c.toDataURL('image/jpeg',.95).split(',')[1];
    },clips);
    save(id,data);
  }
  const range=(base=0,step=1)=>Array.from({length:12},(_,i)=>base+step*i);
  await p.keyboard.press('z');
  await seq('descent',22,40,range(5));
  assert((await dom.locator('#sxState b').innerText()).includes('静伏'));
  await p.keyboard.down('ArrowLeft');await seq('uphill',16,60,range(4));await p.keyboard.up('ArrowLeft');
  await p.keyboard.down('ArrowRight');
  await seq('rim',16,60,range(2));await seq('bank',16,60,range(4));
  await p.keyboard.up('ArrowRight');
  await p.keyboard.down('ArrowLeft');await seq('return',16,60,range(0));await p.keyboard.up('ArrowLeft');
  await p.mouse.down({button:'right'});await seq('scope',12,40,range());await p.mouse.up({button:'right'});
}
async function main(){
  const files=process.argv.slice(2).map(candidate);
  assert.equal(files.length,2);
  if(crypto.randomInt(2))files.reverse();
  const out=batch('angles'),report={out,driver:fileSha(__filename),field:fileSha(require.resolve('./r82-review.cjs')),
    stage:fileSha(source),errors:[],codes:{}};
  console.log(out);
  const b=await launch();
  try{
    for(const [i,file] of files.entries()){
      const id=i?'Y':'X',sha=fileSha(file),sheets={};
      const save=(name,data)=>{
        const bytes=Buffer.from(data,'base64');assert(bytes.length>18000,'empty '+name);
        sheets[name]=put(out,id+'-'+name+'.jpg',bytes);
      };
      for(const kind of ['field','slope']){
        const viewport=kind==='field'?{width:800,height:520}:{width:1000,height:640};
        const ctx=await b.newContext({offline:true,viewport,serviceWorkers:'block'});
        const p=await open(ctx,file,report);
        await p.locator('#hike').waitFor();
        if(kind==='field'){
          const result=await p.evaluate(field,{url,points:waypoints(route),extended:true});
          for(const [k,data] of Object.entries(result))save(k,data);
          await river(p,save);
        }else await slope(p,save);
        await ctx.close();assert.deepEqual(report.errors,[]);
      }
      assert.equal(fileSha(file),sha);assert.equal(Object.keys(sheets).length,27);
      report.codes[id]={sha,sheets};
    }
    report.ok=true;
  }finally{await b.close();put(out,'record.json',JSON.stringify(report,null,2))}
}
main().catch(e=>{console.error(String(e.stack||e).slice(0,900));process.exitCode=2});
