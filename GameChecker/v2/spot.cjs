'use strict';
// Additional mixed sample drawn after scoring. No rule adjustment or reuse in the benchmark.
const {extra}=require('./panel.cjs'),{probe}=require('./spatial/index.cjs');
const {home,read,hash,save,digest}=require('./core/integrity.cjs'),{open,session,fileFor}=require('./core/harness.cjs');
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict');
const base=path.join(home,'results'),dir=path.join(base,'field/regression/spatial'),out=path.join(base,'spot');
async function main(){
 require('./cli.cjs').checkField();
 const {samples}=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,'samples.json.gz'))));
 const {flags}=read(path.join(dir,'review.json')),reps=new Set(flags.filter(x=>x.rule==='route.invisible').map(x=>x.id));
 const known=new Set(flags.flatMap(x=>x.members||[x.id]));
 const sortBy=salt=>(a,b)=>hash(salt+a.id).localeCompare(hash(salt+b.id));
 const paths=samples.filter(x=>x.kind==='route').sort(sortBy('review-r71-a'));
 const alerts=paths.filter(x=>reps.has(x.id)).slice(0,16);
 const other=paths.filter(x=>!known.has(x.id)&&!x.restricted&&x.from.layer==='land'&&x.progress<x.intent-.1).slice(0,8);
 const tasks=[...alerts,...other].sort(sortBy('review-r71-b'));assert.equal(tasks.length,24);
 const both={toString:()=>'function(){('+probe.toString()+')();('+extra.toString()+')()}'};
 fs.mkdirSync(out);const b=await open();
 try{
  const rec=await session(b,fileFor('D24R71'),both,async page=>{
   const cards=[];
   for(const [i,s] of tasks.entries()){
    const snap=i=>page.evaluate(([s,i])=>makeCard(s,i),[s,i]);
    const a=await snap(0);await page.keyboard.down('w');const dt=Math.ceil(s.intent/2.88*500)+13;
    await page.clock.runFor(dt);const mid=await snap(1);await page.clock.runFor(dt);const end=await snap(2);await page.keyboard.up('w');
    const id='S'+String(i+1).padStart(2,'0'),file=path.join(out,id+'.jpg');
    fs.writeFileSync(file,Buffer.from(end.jpg,'base64'));
    cards.push({id,sample:s.id,rule:reps.has(s.id)?'route.invisible':'',start:a.b,mid:mid.b,end:end.b,dt,photo:digest(file)})
   }
   return cards
  });
  save(path.join(out,'index.json'),rec);console.log(rec.data.length)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
