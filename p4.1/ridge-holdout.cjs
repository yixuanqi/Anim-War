// node ridge-holdout.cjs [--old=../../outputs/Anim-War-P4.1-C.html] [--file=dist/index.html] [--workers=4]
// Held-out timings frozen before running the comparison. Keep shortfalls.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
const {extract,verify}=require('./p3-release.cjs');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const frozen='8e9d89d1b196c00ab1c69a40d66c5d61d3e6a7d6db504fa7d7bf7e03560dfdfe';
const phases=[6,19,32,45,58,71],rates=[15,30],plans=['now','wait','dress'],delay=2.4;
// Same keys and six groups as ridge-keys. Mirror the perturbations and
// keep total key-down time constant. All durations below are milliseconds.
const base=[[['wd',2800],['w',4300],['wd',2300]],[['wa',1150],['w',8700]],
 [['w',1070],['wa',4350]],[['wa',9400]],[['w',4400]],[['w',3700]]];
const offsets=[100,-120,60,-40,120,80,-100,-180,140,-60];
assert.equal(offsets.reduce((a,b)=>a+b),0);
const scripts=[1,-1].map(sign=>{
 let i=0;
 return base.map(group=>group.map(([keys,ms])=>[keys,ms+sign*offsets[i++]]))
});

// Executed inside an isolated copy of the original game on every run.
async function replay(){
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2))
 }
 assert(readied,$('#loading span').textContent);
 const {phase,plan}=trial;
 startRidge41('C',phase,34);
 assert.equal(life.hp,34);assert.equal(alive41().length,6);
 const num=n=>+n.toFixed(4),now=()=>num(ridge41.elapsed);
 const shots=[],hits=[],marks=[];
 let bleedingAt=null,bleedLoss=0,bulletLoss=0,otherLoss=0,bell=null;
 // Transparent call observers distinguish a shot from the blood loss in
 // the same animation frame. All input arguments and return values pass through.
 const shoot=enemyFire31,metabolism=tickLife;
 enemyFire31=function(e,...rest){
  const actor=front31.actors[e.id],count=actor.shots,before=life.hp;
  const result=shoot(e,...rest);
  if(actor.shots>count){
   const hp=before-life.hp,event={t:now(),id:guardInfo41(e).id,loss:num(hp)};
   shots.push(event);
   if(hp>0){hits.push(event);bulletLoss+=hp}
  }
  return result
 };
 tickLife=function(...params){
  const before=life.hp,time=life.time,bleed=life.bleeding;
  const result=metabolism(...params);
  const loss=before-life.hp;
  // The two releases both charge 5.5 HP per game hour when bleeding.
  if(bleed){
   assert(Math.abs(loss-Math.min(before,(life.time-time)*5.5))<1e-7,'mixed survival loss');
   bleedLoss+=loss
  }else otherLoss+=loss;
  return result
 };
 const key=(code,on)=>window[on?'onkeydown':'onkeyup']({code,preventDefault(){}});
 const tap=code=>{key(code,true);key(code,false)};
 const advance=ms=>{
  while(ms>1e-6&&ridge41.status==='play'){
   const dt=Math.min(ms,1000/fps);
   queue.shift()(last+dt);ms-=dt;
   if(life.bleeding)bleedingAt??=now();
   const r=ridge41.relay;
   if(r?.sent&&!bell)bell={t:now(),wing:r.wing,westCover:!!r.westCover}
  }
 };
 tap('KeyM');advance(120);tap('KeyM');
 queue.shift()(1);assert.equal(now(),0);
 if(plan==='dress'){tap('KeyB');assert.equal(task?.kind,'bandage')}
 if(plan!=='now')advance(waitSeconds*1000);
 const departure=now(),startHP=life.hp;
 assert.equal(departure,plan==='now'?0:waitSeconds);
 assert.equal(startHP,plan==='dress'?56:34);
 assert.equal(getQty('bandage'),plan==='dress'?0:1);
 assert.equal(player.x,-3);assert.equal(player.z,-26);
 for(const group of groups){
  for(const [letters,ms] of group){
   if(ridge41.status!=='play')break;
   const keys=['ShiftLeft',...letters.toUpperCase().split('').map(c=>'Key'+c)];
   for(const k of keys)key(k,true);
   advance(ms);
   for(const k of keys.reverse())key(k,false);
  }
  marks.push([now(),num(player.x),num(player.z),num(life.hp)]);
  if(ridge41.status!=='play')break;
  advance(120)
 }
 const status=ridge41.status;
 assert(['won','dead','captured','play'].includes(status));
 if(status==='won')assert.equal(ridge41.crossing,'road');
 assert.equal(ridge41.shots,0);
 assert(Math.abs(startHP-life.hp-bleedLoss-bulletLoss-otherLoss)<1e-6,'unaccounted health change');
 return {...trial,departure,startHP,status,endTime:now(),hp:num(life.hp),gate:ridge41.crossing,
  end:[num(player.x),num(player.z)],bell,shots,hits:hits.length,bleedingAt,
  bulletLoss:num(bulletLoss),bleedLoss:num(bleedLoss),otherLoss:num(otherLoss),marks}
}

async function worker(){
 const {old,file,jobs,sha}=workerData;
 process.argv=[process.execPath,__filename,'--release','--file='+file];
 const {context,code}=require('./p3test.cjs');
 const before=fs.readFileSync(old),after=verify(file);
 assert.equal(hash(before),frozen);assert.equal(hash(after),sha);
 const a=extract(before.toString('utf8')),b=extract(after.toString('utf8'));
 assert.equal(hash(a.three),hash(b.three),'engine changed');assert.equal(hash(b.game),hash(code));
 const make=trial=>{
  let n=123;
  const math=Object.create(Math),data=new Map();
  math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
  return {...context(),localStorage,location:{search:''},trial,groups:scripts[trial.script],waitSeconds:delay,fps:trial.fps,Math:math}
 };
 const compile=src=>Function(...Object.keys(make({})),src+'\nreturn ('+replay.toString()+')()');
 const run={C:compile(a.game),'D1.5':compile(code)},rows=[];
 for(const j of jobs)rows.push(await run[j.version](...Object.values(make(j))));
 parentPort.postMessage(rows)
}

function summary(results){
 const lines=[];
 for(const version of ['C','D1.5'])for(const plan of plans){
  const xs=results.filter(r=>r.version===version&&r.plan===plan),won=xs.filter(r=>r.status==='won');
  const count=f=>xs.filter(f).length,avg=k=>+(xs.reduce((a,b)=>a+b[k],0)/xs.length).toFixed(3);
  const paired=xs.filter(r=>r.fps===15).map(r=>[r,xs.find(b=>b.fps===30&&b.phase===r.phase&&b.script===r.script)]);
  lines.push({version,plan,n:xs.length,won:won.length,short:count(r=>r.status==='play'),
   dead:count(r=>r.status==='dead'),captured:count(r=>r.status==='captured'),
   hit:count(r=>r.hits>0),hitWon:won.filter(r=>r.hits>0).length,noHitWon:won.filter(r=>!r.hits).length,
   bled:count(r=>r.bleedLoss>0),bledWithoutHit:count(r=>r.bleedLoss>0&&!r.hits),
   untouchedWon:won.filter(r=>r.hp===r.startHP).length,
   meanBullet:avg('bulletLoss'),meanBleed:avg('bleedLoss'),meanEndHp:avg('hp'),
   fpsDifferences:paired.filter(([a,b])=>a.status!==b.status||a.hits!==b.hits).length})
 }
 return lines
}
async function main(){
 const arg=(k,f)=>process.argv.slice(2).find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)??f;
 const old=path.resolve(__dirname,arg('old','../../outputs/Anim-War-P4.1-C.html'));
 const file=path.resolve(__dirname,arg('file','dist/index.html')),workers=+arg('workers',4);
 assert(Number.isInteger(workers)&&workers>=1&&workers<=12);
 assert.equal(hash(fs.readFileSync(old)),frozen,'expected the original C release');
 const bytes=verify(file),sha=hash(bytes);
 assert(bytes.includes('westCover')&&bytes.includes('tickWound41'),'rebuild D1.5 before testing');
 const jobs=[];
 for(const phase of phases)for(const script of [0,1])for(const fps of rates)
  for(const plan of plans)for(const version of ['C','D1.5'])jobs.push({index:jobs.length,phase,script,fps,plan,version});
 const pool=[];
 let results;
 try{
  results=(await Promise.all(Array.from({length:workers},(_,i)=>new Promise((resolve,reject)=>{
   const w=new Worker(__filename,{workerData:{old,file,sha,jobs:jobs.filter(j=>j.index%workers===i)}});
   pool.push(w);w.once('message',resolve);w.once('error',reject);
   w.once('exit',n=>{if(n)reject(Error('worker failed '+n))})
  })))).flat().sort((a,b)=>a.index-b.index)
 }finally{await Promise.all(pool.map(w=>w.terminate()))}
 assert.equal(results.length,jobs.length);
 assert.equal(hash(fs.readFileSync(file)),sha,'build changed during comparison');
 const lines=summary(results),report={sha256:{C:frozen,'D1.5':sha},phases,rates,delay,base,offsets,scripts,
  protocol:'34 HP, C mode, seed 123, fresh game each run. Shift plus each group in ms, 120 ms group gaps. Trigger map pause before RAF origin. Immediate departure vs waiting 2.4 seconds vs pressing B and departing at the same 2.4 seconds. No steering correction. Pair both builds by phase, script, rate and plan.',
  metrics:'Marks are [time, X, Z, HP] at group ends. A play result means keys expired without reaching the goal. Hit counts runs with at least one damaging shot. NoHitWon ignores bleeding. UntouchedWon compares with departure HP after any dressing. Losses measured separately at enemyFire31 and tickLife. Means include all attempts. FPS differences compare status or number of hits.',
  limits:'Twelve paired phase/script combinations per condition, each measured twice at different frame rates. Node DOM, storage, rendering, audio and RAF substitutes. Results describe this input family only. Whole releases differ in wound handling and guard response, so neither change is isolated.',
  summary:lines,results};
 const out=path.join(__dirname,'qa','411','holdout.json');
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 console.log('Saved',out,sha);console.table(lines)
}
(isMainThread?main:worker)().catch(e=>{console.error(e);process.exitCode=1})
