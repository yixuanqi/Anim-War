'use strict';
// The archived M2 certificate is a parser fixture. Unit tests do not launch Chrome.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {inspect}=require('./protect.cjs');
const {verify,read}=require('../../core/model.cjs');
const dir=path.resolve(__dirname,'../../reports/M2-protection');
const sample=read(path.join(dir,'raw/protection.json'));
function reject(...changes) {
  for(const change of changes) {
    const doc=structuredClone(sample);
    change(doc);
    assert.throws(()=>inspect(doc),undefined,change.toString());
  }
}
test('recorded full run has 28 accepted commands, excluding both diagnostics',()=>{
  assert.equal(verify(dir).status,'pass');
  const checks=inspect(sample);
  assert.equal(checks.length,28);
  assert.ok(checks.every(x=>x.ok && !x.id.startsWith('raw')));
  assert.equal(checks.find(c=>c.id==='suites').detail.result.node,297);
});
test('filtered, incomplete, substituted and cross-build evidence is refused',()=>{
  reject(d=>d.meta.full=false, d=>d.meta.banks=true,d=>d.meta.complete=false,
    d=>d.meta.results.matrix.exit=1,d=>d.record.commands.pop(),
    d=>d.record.commands[1].args.push('--fast'),d=>d.meta.results.matrix.cmd=['node','skip.cjs'],
    d=>d.cert.sha256='bad',d=>d.cert.atVerificationMatchesDist=false,
    d=>delete d.cert.executions.parity,d=>d.meta.failures=['thresholds'],
    d=>d.cert.nodeChecks.start--,d=>d.dependencies['qa/protect.py']='other');
});
test('historical diagnostics must match the exact reviewed exceptions',()=>{
  reject(d=>d.meta.results['raw-art'].exit=0,d=>d.meta.results['raw-world'].diagnosticOnly=false,
    d=>d.meta['raw-world'].duty.bad.pop(),d=>d.rawArtFailure='assertion failed');
});
test('threshold, injected faults, sampling and parity cannot silently regress',()=>{
  reject(d=>d.thresholdOutput='0',d=>d.cert.groups.matrix.failed++,d=>d.cert.workers.frames--,
    d=>d.cert.detectedFaults[0]='other',d=>d.cert.live.hz.pop(),d=>d.cert.transitions--,
    d=>d.cert.withinCandidateParity.versions.B.traceSha256='0'.repeat(64),
    d=>d.cert.withinCandidateParity.versions.B.namespace='other');
});
