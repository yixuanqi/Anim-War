'use strict';
// Separate M7 intake: current guests, historical box input and current
// playbacks have distinct provenance. No substitution of historic guest data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [gc,q,out]=process.argv.slice(2);
const v=require(path.join(gc,'adapters/animwar-m7/verify.cjs'));
const {fileSha,sha,read}=require(path.join(gc,'core/model.cjs'));
const build=require(path.join(gc,'adapters/animwar-m3/probe.cjs')).builds.W[1];
const evidence=path.resolve(__dirname,'../evidence'),reports=path.resolve(__dirname,'../../GameChecker/reports');
const f=(label,name)=>path.join(reports,q+'-'+label,name),get=(a,b)=>read(f(a,b));
const media=(a,b,video=false)=>'data:'+(video?'video/mp4':'image/jpeg')+';base64,'+fs.readFileSync(f(a,b),'base64');
const checks=[],people=[],guest=[];
const plan=get('cards','plan.json');
for(const id of ['A','B','C']){
 const raw=get('blind',id+'/result.json'),receiptHash=fileSha(f('blind',id+'/result.json'));
 assert.equal(raw.driver,fileSha(path.join(gc,'core/play.cjs')));
 const frames=raw.rows.map(r=>media('blind',id+'/'+r.file));
 const logHash=fileSha(f('blind',id+'/actions.jsonl'));
 checks.push(...v.guest({raw,frames,logHash,receiptHash}).map(c=>({...c,id:id+'-'+c.id})));
 const replay=get('replay',id+'.json');
 assert.equal(replay.reference,receiptHash);assert.equal(replay.sha256,build);
 assert.deepEqual(replay.errors,[]);assert.equal(replay.samples.length,raw.rows.length);
 for(const [i,r] of replay.samples.entries()){assert.equal(r.seq,i);assert.equal(r.same,raw.rows[i].digest===r.frame)}
 const label='cards-'+id,results=get(label,'trials.json'),after=get(label,'after.json');
 const locked=plan.items.map((p,i)=>get('cards',id+'-'+(i+1)+'.json'));
 assert.ok(locked.every(a=>Date.parse(a.when)>Date.parse(raw.ended)));
 people.push({id,results,after,locked,images:results.trials.map(t=>media(label,t.image))});
 guest.push({id,count:raw.rows.length,stop:raw.stop,ms:raw.ms,receiptHash,logHash,
  exact:replay.samples.filter(r=>r.same).length,choices:locked,after:after.note});
}
checks.push(...v.forecasts({plan,people,pictures:plan.items.map(p=>media('cards',p.image))}));
const phase=path.join(evidence,q+'-phase/M7-phase-result'),result=read(path.join(phase,'B.json')),ranking=read(path.join(phase,'plan.json'));
assert.equal(result.reference,guest[1].receiptHash);assert.equal(result.sha256,build);
assert.equal(result.samples.length,guest[1].count);assert.deepEqual(result.errors,[]);
assert.equal(result.offset,ranking.choice);assert.equal(result.offset,ranking.ranking[0].offset);
assert.deepEqual(result.training,[0,9]);assert.equal(result.holdoutFrom,10);
const b=get('blind','B/result.json');
assert.equal(result.holdout.exact,result.samples.slice(10).filter(s=>s.frame===b.rows[s.seq].digest).length);
for(const r of b.rows)assert.equal(fileSha(path.join(phase,r.file)),result.samples[r.seq].frame);
const proof=get('proof','proof.json'),meter=get('meter','meter.json'),images={};
for(const item of plan.items){
 const ref=proof.trials.find(t=>t.name===item.name);
 assert.equal(item.tapeSha,ref.tapeSha);assert.equal(item.stateSha,sha(JSON.stringify(ref.start)));
}
for(const k of Object.keys(proof.shots))images[k]=media('proof',k);
for(const trial of meter.tests)for(const r of [trial.before,trial.after])if(r.image)images[r.image]=media('meter',r.image);
const videos=Object.fromEntries(proof.media.map(m=>[m.name,media('proof',m.video,true)]));
checks.push(...v.controls({proof,meter,images,videos}));
const boxdir=path.join(evidence,q+'-boxaligned'),box=read(path.join(boxdir,'box.json'));
assert.equal(box.sha256,build);assert.equal(box.driver,fileSha(path.join(__dirname,'box-plus.cjs')));
assert.equal(box.reference,fileSha(path.join(reports,'M7-blind/A/result.json')));
assert.equal(box.trials.length,9);assert.equal(box.release.length,2);assert.equal(box.checks.length,3);
for(const t of [...box.trials,...box.release]){
 assert.deepEqual(t.errors,[]);
 for(const m of t.shots||t.images)assert.equal(m.digest,fileSha(path.join(boxdir,m.file)));
}
for(const c of box.checks){
 const rows=box.trials.filter(r=>c.id==='meds-'+r.name);
 assert.deepEqual(rows.map(r=>r.round),[1,2,3]);
 assert.equal(c.ok,rows.every(r=>r.conflicts.length===0)&&!c.hud?.tip.includes('伏得太低'));
}
checks.push(...box.checks);
assert.equal(checks.length,19);
fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({sha256:build,guest,holdout:result.holdout,checks},null,2));
console.log(checks.filter(c=>c.ok).length,checks.length);
if(checks.some(c=>!c.ok))process.exitCode=1;

