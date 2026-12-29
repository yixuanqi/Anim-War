'use strict';
// Compare the common prefix, including observations and the resulting choices.
// Elapsed wall time is expected to vary, even when the browser input is identical.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {slug,verify,read,evidencePath}=require('../core/model.cjs');
const {home,versions,archived}=require('../adapters/animwar-m6/acquire.cjs');
const {load}=require('../adapters/animwar-m6/index.cjs');
function studies(label){
  const dir=path.join(home,'reports',slug(label));
  if(!fs.existsSync(path.join(dir,'summary.json')))
    return Object.fromEntries(versions.map(v=>[v,archived(dir,'study',v)]));
  const report=verify(dir);
  assert.equal(report.adapter,'animwar-m6');
  assert.notEqual(report.status,'error');
  const data=load(dir,report.results);
  return Object.fromEntries(versions.map(v=>{
    const r=report.results.find(r=>r.version===v&&r.suite==='study');
    return [v,{raw:data[v].study,meta:read(evidencePath(dir,r.evidence)).meta}];
  }));
}
function main(){
  const a=studies(process.argv[2]||'M6-final'),b=studies(process.argv[3]||'M6-free-B');
  let total=0;
  for(const v of versions){
    assert.equal(a[v].meta.driver,b[v].meta.driver);
    assert.notEqual(a[v].meta.file,b[v].meta.file,'不能用同一份采集自证复现');
    const x=a[v].raw,y=b[v].raw;
    assert.equal(x.sha256,y.sha256);
    assert.equal(x.planSha256,y.planSha256);
    assert.equal(x.browser,y.browser);
    for(const [i,arm] of x.arms.entries()){
      const other=y.arms[i];
      assert.equal(arm.kind,other.kind);
      assert.equal(arm.budgetMs,other.budgetMs);
      const count=Math.min(arm.rows.length,other.rows.length);
      assert.ok(count>0);
      for(let j=0;j<count;j++){
        for(const field of ['spec','result']){
          const left=arm.rows[j][field],right=other.rows[j][field];
          for(const k of new Set([...Object.keys(left),...Object.keys(right)]))
            assert.deepEqual(left[k],right[k],v+' '+arm.kind+' #'+(j+1)+' '+field+'.'+k+' 不同');
        }
      }
      total+=count;
      console.log(v,arm.kind,arm.rows.length,other.rows.length,'共同前缀一致',count);
    }
  }
  console.log('两轮逐条一致',total);
}
try{main()}catch(e){console.error(e.stack?.slice(0,900));process.exitCode=2}
