'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {get,put,iso,out,locked,checkPredictions}=require('./archive.cjs');
const {open,session,fileFor}=require('../../v2/core/harness.cjs');
const {digest,read,hash,tree,walk}=require('../../v2/core/integrity.cjs');
const {extra}=require('../../v2/panel.cjs'),{probe}=require('../../v2/spatial/index.cjs');
const {readData}=require('./field.cjs');
const {judge}=require('./judge.cjs');
function choose(target,which,used){
 const data=readData(target,'route');
 const old=read(path.join(target,'original','spatial','review.json'));
 const alerts=new Map(old.flags.flatMap(x=>(x.members||[x.id]).map(id=>[id,x.rule])));
 const pool=data.samples.filter(s=>!s.overlap&&!s.restricted&&s.from.layer==='land')
  .map(s=>{const a=alerts.get(s.id)||'',v=judge(s);
   return {sample:s,which,priority:hash('site-v21-'+which+s.id),old:a,flag:v.flag,rule:v.rules[0]||''}
  }).sort((a,b)=>a.priority.localeCompare(b.priority));
 const chosen=[];
 function draw(n,test){
  for(const t of pool){
   if(chosen.length>=16||!n)break;
   const p=t.sample.from;
   if(!test(t)||used.some(a=>Math.hypot(p.x-a.x,p.z-a.z)<2.1))continue;
   chosen.push(t);used.push(p);n--
  }
 }
 draw(3,t=>t.old&&t.flag===false);
 draw(3,t=>!t.old&&t.flag===true);
 draw(2,t=>t.old&&t.rule==='route.penetration');
 draw(2,t=>t.old&&t.rule==='route.invisible');
 draw(1,t=>t.flag===null);
 draw(3,t=>!t.old&&t.flag===false&&t.sample.progress<t.sample.intent-.2);
 draw(2,t=>!t.old&&t.flag===false&&t.sample.progress>=t.sample.intent-.2);
 draw(16,t=>Boolean(t.old)||t.flag===true);draw(16,t=>true);
 return chosen
}
async function run(){
 const a=get('field-seal'),m=locked();checkPredictions();assert.equal(tree(walk(path.join(out,'field'))).tree,a.tree);
 const used=[],cards=m.samples.flatMap(which=>{
  const dir=path.join(out,'field',which);
  return fs.existsSync(path.join(dir,'route'))?choose(dir,which,used):[]
 }).sort((x,y)=>hash(x.priority).localeCompare(hash(y.priority)));
 const dir=path.join(out,'panel');fs.mkdirSync(dir);
 const both={toString:()=>'function(){('+probe.toString()+')();('+extra.toString()+')()}'};
 const b=await open(),env={},items=[];
 try{
  for(const which of m.samples){
   const selected=cards.filter(c=>c.which===which);if(!selected.length)continue;
   const r=await session(b,fileFor(which),both,async page=>{
    const records=[];
    for(const item of selected){
     const s=item.sample,id='T'+String(cards.indexOf(item)+1).padStart(2,'0');
     const snap=i=>page.evaluate(([s,i])=>makeCard(s,i),[s,i]);
     const start=await snap(0),dt=Math.ceil(s.intent/2.88*500)+13;
     let mid,last;await page.keyboard.down('w');
     try{await page.clock.runFor(dt);mid=await snap(1);await page.clock.runFor(dt);last=await snap(2)}
     finally{await page.keyboard.up('w')}
     const file=path.join(dir,id+'.jpg');
     fs.writeFileSync(file,Buffer.from(last.jpg,'base64'),{flag:'wx'});
     const actual=(last.b.x-start.b.x)*s.direction[0]+(last.b.z-start.b.z)*s.direction[1];
     records.push({id,which,old:item.old,flag:item.flag,rule:item.rule,sample:s.id,sha:digest(file),dt,
      expected:s.progress,actual,match:mid.b.held&&last.b.held&&Math.abs(s.progress-actual)<.16,
      start:start.b,mid:mid.b,last:last.b})
    }
    return records
   });
   env[which]=r.environment;items.push(...r.data)
  }
 }finally{await b.close()}
 items.sort((a,b)=>a.id.localeCompare(b.id));put('panel/index',{at:iso(),items,env});
 put('panel-seal',{at:iso(),...tree(walk(dir))});
 console.log(items.length,'sampled',items.filter(x=>x.match).length,'matched')
}
module.exports={run,choose};
