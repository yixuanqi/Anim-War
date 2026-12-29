'use strict';
// Compare only automatable R5 product assertions, preserving old fixture failures,
// interrupted work, repetitions and non-equivalent R6 checks separately.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {read,fileSha,put}=require('../../GameChecker/core/model.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const j=path.join,e=j(path.dirname(home),'Quality/evidence');
const [id,mode,...supplements]=process.argv.slice(2);
const baseline='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const a1='R6-20261229070837-9a923517-suiteA1',a2='R6-20261229071400-9a923517-suiteA2',a3='R6-20261229072013-9a923517-suiteA3';
const b=id!=='A';if(b)assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-suiteB[a-z0-9_-]+$/i);
for(const n of supplements)assert.match(n,/^R6-\d{14}-[a-f0-9]{8}-suiteB[a-z0-9_-]+$/i);
const sources=b?[id,...supplements]:[a1+'partial',a2,a3],groups=[],receipts=[],extras=[],prior=[];
let hash;
for(const source of sources){
 const dir=j(e,source),file=n=>j(dir,n),manifest=read(file('manifest.json'));
 for(const [name,sum] of Object.entries(manifest)){
  const f=path.resolve(dir,name);assert.ok(f.startsWith(dir+path.sep));assert.equal(fileSha(f),sum,name);
 }
 const doc=read(file('checks.json'));hash??=doc.sha256;
 assert.equal(doc.sha256,hash);assert.equal(doc.tree,frozen());assert.equal(doc.id,source);
 if(!source.endsWith('partial'))assert.equal(doc.status,'complete');
 receipts.push({source,manifest:fileSha(file('manifest.json')),status:doc.status,invalid:doc.invalid,
  replays:doc.replays,ancillary:doc.ancillary});
 for(const x of doc.groups)groups.push({...x,source});
}
if(!b){
 assert.equal(hash,baseline);
 const file=j(e,a1+'exp','checks.json'),v=read(file);assert.equal(v.sha256,hash);
 assert.equal(v.driver,fileSha(j(__dirname,'experience.cjs')));assert.equal(v.checks.length,5);
 const failed=v.checks.filter(c=>!c.ok);
 groups.push({source:a1+'exp',origin:'checks.json',digest:fileSha(file),id:'R5-experience',total:5,passed:5-failed.length,failed});
}
const suites={
 'M1':[252,/^R5-m1\//], 'M2':[421,/^R5-motion\//], 'M3':[416,/^R5-m3-w\//],
 'M4':[355,/^R5-m4\//], 'M4-restore':[51,/^R5-m4-restore\//],
 'M5-short':[60,/^(av|perf)$/], 'M6':[48,/^R5-m6\//],
 'M7-automated':[10,/^(M7-controls|R5-box-plus)$/], 'M8':[5,/^R5-m8\//],
 'R5-supplement':[9,/^R5-(experience|paired)$/],
 'R5-additional':[69,/^(R5-(sight-probe|near-check|access3|tyre|wheel|ledger-fix|bag-release2)|wolf|title|dusk|night|night-sun|axle)$/]
};
const roster=new Set(),rows=[];
for(const [name,[planned,re]] of Object.entries(suites)){
 const matched=groups.filter(x=>re.test(x.id));
 for(const x of matched){assert.ok(!roster.has(x.id));roster.add(x.id)}
 const count=k=>matched.reduce((n,x)=>n+x[k],0),executed=count('total'),passed=count('passed');
 assert.ok(executed<=planned);
 rows.push({name,planned,executed,passed,failed:executed-passed,unresolved:planned-executed,groups:matched});
}
const sum=k=>rows.reduce((n,x)=>n+x[k],0);
const totals={planned:sum('planned'),executed:sum('executed'),passed:sum('passed'),failed:sum('failed'),unresolved:sum('unresolved')};
assert.equal(totals.planned,1696);
const auxiliary=groups.filter(x=>!roster.has(x.id));
if(b){
 const dir=j(e,id,'Quality/evidence');
 const obs=j(dir,'R5-tips8/observed.json');
 if(fs.existsSync(obs)){
  const v=read(obs),a=read(j(e,a1+'partial/Quality/evidence/R5-tips8/checks.json'));
  assert.equal(v.sha256,hash);assert.equal(a.sha256,baseline);
  for(const [i,r] of v.results.entries()){
   assert.equal(r.reference,a.results[i].reference);assert.deepEqual(r.errors,[]);
   for(const o of r.log)if(o.image)assert.equal(fileSha(j(dir,'R5-tips8',o.image)),o.sha);
  }
  const at=(d,i,n)=>d.results[i].log.findLast(x=>x.seq===n);
  const equal=(i,n)=>['tick','x','z','hp','page'].every(k=>at(a,i,n)[k]===at(v,i,n)[k]);
  const face=v.results[0].log.find(x=>x.seq===17&&x.i===0),box=at(v,0,12),p=at(v,1,48),q=at(v,1,49),end=at(v,1,50);
  const native=fs.existsSync(j(dir,'R5-extra/R5-access3.json'));
  extras.push({id:'R6-access',origin:'R5-tips8/observed.json',nativeReceipt:native,checks:[
    {id:'turn-first',ok:face.cmd.includes('转身朝向桌面')&&!face.cmd.includes('F')&&at(v,0,18).road},
    {id:'retry-no-target',ok:at(v,0,11).tip.includes('靠近')&&box.cmd.includes('掀开箱盖')&&!box.tip.includes('靠近')},
    {id:'board-world',ok:[47,48,49,50].every(n=>equal(1,n))},
    {id:'board-visible',applicable:!native,observed:p.visible,ok:native?null:p.visible&&!p.listen.includes('转动视角')&&q.visible&&!q.listen.includes('转动视角')},
    {id:'board-exit',ok:end.page===''&&end.cmd.includes('岔路')}
  ],samples:[p,q,end]});
 }
 for(const task of ['near-check','access3']){
  const log=j(dir,'R5-extra','R5-'+task+'.log');
  if(fs.existsSync(log)&&!fs.existsSync(log.slice(0,-4)+'.json')){
   prior.push({task,digest:fileSha(log),error:fs.readFileSync(log,'utf8').split(/\r?\n/).find(l=>l.includes('Error'))});
  }
 }
}
const result={sources,sha256:hash,tree:frozen(),driver:fileSha(__filename),totals,rows,prior,receipts,auxiliary,extras};
console.table(rows.map(({groups,...v})=>v));console.log(totals);
for(const row of rows)for(const g of row.groups)if(g.failed.length)console.log(g.id,g.failed.map(x=>x.id));
console.log('Legacy interruption',prior,'Additional',JSON.stringify(extras.map(r=>r.checks)));
if(mode==='save'){
 const out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteLedger');
 fs.mkdirSync(out);put(j(out,'ledger.json'),result);fs.copyFileSync(__filename,j(out,'driver.cjs'));console.log(out);
}

