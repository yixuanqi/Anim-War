'use strict';
// Guards against misclassifying an idle menu, mismatched sampling and stale binaries as benchmark data.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {check}=require('./check.cjs'),root=path.resolve(__dirname,'..');
const input=JSON.parse(fs.readFileSync(path.join(root,'evidence/perf/calibration.json')));
assert.equal(check(input,root),'OK');
const tests=[
 ['stale binary',a=>a.artifacts.A.sha256='0000'],
 ['unexpected script exception',a=>a.errors.push('runtime')],
 ['wrong viewport',a=>a.dynamic[0].size=[1024,768]],
 ['missing actor work',a=>a.dynamic[0].trace.forEach(x=>x.units=[])],
 ['same player position',a=>a.dynamic[0].trace.forEach(x=>x.z=34)],
 ['missing moving NPCs',a=>a.dynamic[0].trace.forEach(x=>x.units=a.dynamic[0].trace[0].units)],
 ['insufficient frames',a=>a.dynamic[0].frames.length=1],
 ['repeated timestamps',a=>a.dynamic[0].frames[2].t=a.dynamic[0].frames[1].t],
 ['blank render',a=>a.dynamic[0].frames[0].calls=0],
 ['change of renderer',a=>a.staticInfo[0].renderer='other'],
 ['missing static view',a=>a.staticSamples.pop()],
 ['invalid startup event',a=>a.loads[0].ready=0]
];
for(const [name,alter] of tests){
 const changed=structuredClone(input);
 alter(changed);assert.throws(()=>check(changed,root),name);
}
console.log('Measured calibration accepted. Invalid controls rejected:',tests.length);