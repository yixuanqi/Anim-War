'use strict';
// Independent post-score diagnostics, never feeds back into the locked score.
const {extra}=require('./panel.cjs'),{probe}=require('./spatial/index.cjs');
const {checkLock}=require('./core/blind.cjs'),{home,read,save}=require('./core/integrity.cjs');
const {open,session,fileFor}=require('./core/harness.cjs');
const fs=require('node:fs'),z=require('node:zlib'),path=require('node:path');
function cause(){
 window.cause=(s)=>{
  const p=sx.player,[dx,dz]=s.direction;
  let out;
  for(let q=0;q<=.35;q+=.025){
   const b=bodyBlockedSX(p,p.x+dx*q,p.z+dz*q);
   if(!b)continue;
   out={box:b.id,center:[b.x,b.z],aabb:[b.l,b.r,b.b,b.t,b.f,b.k],extra:q};
   break
  }
  return out||null
 }
}
const dir=path.join(home,'results','field','regression','spatial'),out=path.join(home,'results','review71');
async function main(){
 checkLock();const b=await open();
 try{
  const {samples}=JSON.parse(z.gunzipSync(fs.readFileSync(path.join(dir,'samples.json.gz'))));
  const {flags}=read(path.join(dir,'review.json'));
  fs.mkdirSync(out);
  const obs={toString:()=>'function(){('+probe.toString()+')();('+extra.toString()+')();('+cause.toString()+')()}'};
  const result=await session(b,fileFor('D24R71'),obs,async page=>{
   const list=[];
   for(const flag of flags.filter(t=>t.rule.startsWith('route.'))){
    const s=samples.find(r=>r.id===flag.id);
    const snap=i=>page.evaluate(([s,i])=>makeCard(s,i),[s,i]);
    const a=await snap(0);await page.keyboard.down('w');const dt=Math.ceil(s.intent/2.88*500)+13;
    await page.clock.runFor(dt);const mid=await snap(1);
    await page.clock.runFor(dt);const c=await snap(2);
    await page.keyboard.up('w');
    const box=await page.evaluate(s=>cause(s),s);
    const progress=(c.b.x-a.b.x)*s.direction[0]+(c.b.z-a.b.z)*s.direction[1];
    const file=s.id+'.jpg';
    fs.writeFileSync(path.join(out,file),Buffer.from(c.jpg,'base64'));
    list.push({id:s.id,rule:flag.rule,from:s.from,direction:s.direction,expected:s.progress,steps:c.b.tick-a.b.tick,timing:dt,actual:progress,match:Math.abs(s.progress-progress)<.16,box,file})
   }
   return list
  });
  save(path.join(out,'replays.json'),result);console.log(result.data.length,result.data.filter(t=>t.match).length);
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});

