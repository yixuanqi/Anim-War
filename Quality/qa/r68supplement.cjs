'use strict';
// An interrupted old check is a missing receipt. Require the old manifest
// comparison to stay red. Do not feed supplemental results into either ledger.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {fileSha,put,read}=require('../../GameChecker/core/model.cjs');
const {folder}=require('../r68qa/r6.cjs');
const c=require('./r68compat.cjs'),j=path.join;
const [review,page,id]=process.argv.slice(2);
const d=c.load(review,page),out=folder(id);
assert.throws(()=>c.inspect(d),/ledger\/groups/);
assert.equal(d.jobs.length,28);assert.equal(new Set(d.jobs).size,28);
assert.deepEqual(d.raw.invalid,d.ledger.receipts[0].invalid);
assert.deepEqual(d.raw.invalid,d.baseline.receipts[0].invalid);
const expected=[...d.baseline.rows.flatMap(x=>x.groups),...d.baseline.auxiliary];
const slots=x=>x.map(g=>g.id+'/'+g.total).sort();
const missing=slots(expected).filter(k=>!slots(d.raw.groups).includes(k));
assert.deepEqual(missing,['R5-access3/3']);
assert.deepEqual(slots(d.raw.groups).concat(missing).sort(),slots(expected));
assert.deepEqual(d.ledger.totals,{planned:1696,executed:1651,passed:1633,failed:18,unresolved:45});
assert.deepEqual(d.audit.missing.map(x=>[x.id,x.count]),[['R5-near-check',2],['R5-access3',3],['R5-tyre',12]]);
for(const [i,r] of d.ledger.rows.entries()){
 const old=d.baseline.rows[i];assert.equal(r.name,old.name);assert.equal(r.planned,old.planned);
 assert.equal(r.failed,old.failed);assert.equal(r.unresolved,old.unresolved+(r.name==='R5-additional'?3:0));
 for(const {source,...group} of r.groups){
  assert.equal(source,d.id);assert.deepEqual(d.raw.groups.filter(g=>g.id===group.id),[group]);
  assert.equal(group.total,group.passed+group.failed.length);
 }
}
const dir=j(folder(d.id),'Quality/evidence'),log=j(dir,'R5-extra/R5-access3.log');
assert.equal(fileSha(log),d.audit.missing.find(x=>x.id==='R5-access3').log);
assert.match(fs.readFileSync(log,'utf8'),/!board\.visible/);
const observed=j(dir,'R5-tips8/observed.json'),sample=read(observed);
assert.equal(sample.sha256,d.sha);
const at=(k,n)=>sample.results[k].log.filter(x=>x.seq===n).at(-1);
const face=sample.results[0].log.find(x=>x.seq===17&&x.i===0),box=at(0,12),p=at(1,48),q=at(1,49),end=at(1,50);
for(const rec of [at(0,11),box,face,at(0,18),p,q,end])if(rec.image)assert.equal(fileSha(j(dir,'R5-tips8',rec.image)),rec.sha);
const original=[
 {id:'turn-first',ok:face.cmd.includes('转身朝向桌面')&&!face.cmd.includes('F')},
 {id:'retry-no-target',ok:!box.tip.includes('靠近')},
 {id:'exit-camera',ok:p.listen.includes('转动视角')&&!q.listen.includes('转动视角')}
];
assert.deepEqual(original.map(v=>v.ok),[true,true,false]);
assert.equal(d.ledger.extras.length,1);
const access=d.ledger.extras[0];
assert.equal(access.nativeReceipt,false);
assert.deepEqual(access.checks.map(x=>[x.id,x.ok]),['turn-first','retry-no-target','board-world','board-visible','board-exit'].map(x=>[x,true]));
assert.ok(p.visible&&q.visible&&!p.listen.includes('转动视角')&&!q.listen.includes('转动视角')&&end.cmd.includes('岔路'));
const checks=Object.fromEntries(Object.entries(c.score).map(([k,fn])=>[k,fn(d[k])]));
const controls=checks.turn.filter(x=>x.control),turns=checks.turn.filter(x=>!x.control);
assert.deepEqual(d.raw.failed,[['R5-m3-w/paths',turns.map(x=>({id:x.id+'/motion/turn',ok:false,step:x.midpoint}))],['axle',[{id:'axle/body-reaches-hubs',ok:false}]]]);
assert.equal(d.tapes.length,8);assert.equal(new Set(d.tapes.map(x=>x.tape)).size,8);
assert.ok(d.tapes.every(x=>x.matched&&x.before===x.after&&(x.version==='TPS'?x.sha256===d.sha:x.version==='D1')));
const counts=[checks.pose.length,turns.length,checks.near.length,checks.wheel.length];
assert.deepEqual(counts,[12,17,2,12]);assert.equal(controls.length,3);
const result={driver:fileSha(__filename),strictDriver:fileSha(require.resolve('./r68compat.cjs')),review,main:d.id,candidate:d.sha,
 originalCertificate:false,originalCompatibility:false,stop:'ledger/groups',missing,ledger:d.ledger.totals,unresolved:d.audit.missing,
 log:fileSha(log),observation:fileSha(observed),originalFromObservation:original,access,counts,checks,tapes:d.tapes,refs:d.fingerprints};
fs.mkdirSync(out);put(j(out,'checks.json'),result);
console.log(id,counts,original,d.ledger.totals);
