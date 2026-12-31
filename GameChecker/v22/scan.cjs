'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {open,candidate,batch,put,launch,fileSha}=require('../campaign/input.cjs');
const frozen='9ab544dbd17537a853e9eaa0bda261330a711910c5dd79a54e5df5a109700b67';
const source=name=>path.join(__dirname,name+'.mjs');
const asUrl=name=>'data:text/javascript;base64,'+fs.readFileSync(source(name)).toString('base64');
const shots=[
  [0.8,'film'],[2.9,'film'],[4.3,'film'],[7.4,'film'],[7.4,'side'],[7.4,'front'],
  [7.4,'high'],[7.4,'hands'],[7.4,'boots'],[7.4,'sleeve'],[7.4,'low'],
  [9.6,'side'],[9.9,'boots'],[10.2,'front']
];
async function scan(file,{out,photos=true}={}){
  const report={version:'2.2',sha:fileSha(file),errors:[],pictures:[],modules:{}};
  const urls={};
  for(const key of ['animwar','contact','form']){
    urls[key]=asUrl(key);report.modules[key]=fileSha(source(key));
  }
  const browser=await launch();
  try{
    const ctx=await browser.newContext({viewport:{width:960,height:600},serviceWorkers:'block'});
    const page=await open(ctx,file,report);
    await page.locator('#hike').waitFor({state:'visible'});
    const result=await page.evaluate(async ({urls,captures})=>{
      const [map,contact,form]=await Promise.all([import(urls.animwar),import(urls.contact),import(urls.form)]);
      const canvas=document.createElement('canvas');
      const stage=await map.tableau(canvas);
      // Capture during the measured sequence, including the accumulated walk phase.
      const images={};
      window.captureAngle=(time,view)=>images[time+'@'+view];
      return map.analyze(stage,form,contact,frame=>{
        for(const [time,view] of captures)if(frame===Math.round(time*30)){
          stage.draw(view);
          images[time+'@'+view]=canvas.toDataURL('image/jpeg',.932).split(',')[1];
        }
      });
    },{urls,captures:out&&photos?shots:[]});
    Object.assign(report,result);
    assert(report.frames.length>270);
    if(out&&photos)for(const [t,view] of shots){
      const name=view+'-'+Math.round(1000*t)+'.jpg';
      const bytes=Buffer.from(await page.evaluate(([t,v])=>window.captureAngle(t,v),[t,view]),'base64');
      assert(bytes.length>6000,'empty '+name);
      report.pictures.push({t,view,name,sha:put(out,name,bytes)});
    }
    await ctx.close();
    assert.equal(fileSha(file),report.sha);
    assert.deepEqual(report.errors,[]);
    report.pass=!Object.keys(report.first).length&&!report.risks.length;
    return report;
  } finally {await browser.close()}
}
function catchesOriginal(r){
  assert.equal(r.sha,frozen,'wrong control');
  for(const id of ['support.head','fabric.head','grip.0.0','grip.1.1','ground.sole.0.0'])assert(r.first[id],id+' missed');
  for(const id of ['shoe.0.0','sleeve.0.0','cover'])assert(r.risks.includes(id),id+' missed');
}
async function main(){
  const {positionals,values}=parseArgs({allowPositionals:true,options:{
    control:{type:'boolean'},report:{type:'boolean'},fast:{type:'boolean'}
  }});
  assert.equal(positionals.length,1);
  const file=candidate(positionals[0]),out=values.report?batch('mesh'):null;
  if(out)console.log(out);
  let report;
  try{
    report=await scan(file,{out,photos:!values.fast});
    if(values.control)catchesOriginal(report);
    report.exitCode=values.control||report.pass?0:1;
    process.exitCode=report.exitCode;
    console.log(JSON.stringify({sha:report.sha,pass:report.pass,frames:report.frames.length,counts:report.counts,
      risks:report.risks,exitCode:report.exitCode}));
  }catch(e){
    process.exitCode=2;
    report={...report,exitCode:2,failure:String(e.stack||e).slice(0,800)};
    console.error(report.failure);
  }finally{
    if(out)put(out,'result.json',JSON.stringify(report,null,2)+'\n');
  }
}
module.exports={scan,catchesOriginal,frozen};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
