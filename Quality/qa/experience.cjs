'use strict';
// Criteria frozen on W before implementation. Exercise only the two stated
// free-prone camera poses. A sighted or intentionally zoomed view can hide the body.
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {sha,read,slug,fileSha}=require('../../GameChecker/core/model.cjs');
const [tag,cam,sight,proof]=process.argv.slice(2).map(slug);
const data=path.resolve(__dirname,'../evidence'),dir=path.join(data,tag);
const c=read(path.join(data,cam,'camera.json')),s=read(path.join(data,sight,'sight.json'));
const d=read(path.resolve(__dirname,'../../GameChecker/reports',proof,'proof.json'));
assert.equal(c.chapter,s.sha256);assert.equal(s.sha256,d.sha256);
assert.ok(s.checks.every(x=>x.ok)&&!s.errors.length);
assert.ok(c.results.every(x=>!x.errors.length));
const b=c.summary.bank,a=c.summary.desk,door=c.summary.door;
const wet=d.trials.filter(t=>t.name==='wet').map(r=>[r.start,r.steps.at(-1).s]);
assert.equal(wet.length,3);assert.ok(wet.every(([x,y])=>x.inWater&&y.inWater&&x.energy>y.energy));
const msg=s.rows.at(-1).panel;
const checks=[
 ['camera/desk',!a.hidden&&a.visibleAfterTurn&&a.roadAt25,a],
 ['camera/bank',!b.hidden&&b.stationaryHiddenTicks===0&&b.visibleAfterMove,b],
 ['camera/door',door.overlaps===0&&door.alternateEndZ>4.61&&door.alternateEndHP>0,door],
 ['sight/explanation',msg.includes('木桥北岗')&&msg.includes('桥侧')&&msg.includes('直走'),msg],
 ['water/energy',wet.every(pair=>pair.every(r=>r.status.includes('精力 '+Math.ceil(r.energy)))),wet[0].map(({tick,energy,status})=>({tick,energy,status}))]
].map(([id,ok,detail])=>({id,ok:!!ok,detail}));
fs.mkdirSync(dir);
fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify({sha256:c.chapter,driver:fileSha(__filename),checks},null,2));
for(const c of checks)console.log(c.id,c.ok);
if(checks.some(c=>!c.ok))process.exitCode=1;

