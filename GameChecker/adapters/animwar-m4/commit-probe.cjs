'use strict';

const assert=require('node:assert/strict');
const {sha}=require('../../core/model.cjs');
const {build,probe}=require('../animwar-m3/probe.cjs');
const saves=require('./saves.cjs');

const before=`  db.setItem(key,s);if(db.getItem(key)!==s)throw Error();
  db.setItem(SX_KEY,String(n));sxStamp=sx.sec;sxLoadError='';return true`;
const after=`  // Empty storage only. A rejected first marker must not leave a live payload.
  const first=!prev&&db.getItem(SX_KEY)===null&&db.getItem(key)===null&&db.getItem(SX_KEY+'.1')===null;
  if(first)db.setItem(SX_KEY,String(n));
  try{
   db.setItem(key,s);if(db.getItem(key)!==s)throw Error();
  }catch(e){
   if(first&&db.getItem(SX_KEY)===String(n)&&db.getItem(key)===null)db.removeItem(SX_KEY);
   throw e
  }
  if(!first)db.setItem(SX_KEY,String(n));
  sxStamp=sx.sec;sxLoadError='';return true`;

// Replace only the in-memory save binding at the existing QA seam. The candidate,
// original HTML and pinned digest stay untouched. No code is read from reports.
function experiment(source){
  const matches=source.match(/^function saveSX\(\)\{[\s\S]*?^\}(?=\r?\nfunction cancelAidSX\()/gm);
  assert.equal(matches?.length,1,'存档函数边界变化');
  const original=matches[0].replace(/\r\n/g,'\n');
  assert.equal(original.split(before).length,2,'提交逻辑已变化');
  const replacement=original.replace(before,()=>after);
  const script='function(){saveSX=('+replacement+');return ('+saves.run.toString()+')()}';
  return {run:{toString:()=>script},analyze:saves.analyze,
    signature:{original:sha(original),replacement:sha(replacement),experiment:sha(script)}};
}

async function compare(browser,candidate,variant,rawSaves){
  const {source,sha256}=build(candidate,variant);
  assert.equal(rawSaves.version,variant);
  assert.equal(rawSaves.sha256,sha256);
  const original=saves.analyze(rawSaves);
  assert.deepEqual(original.checks,rawSaves.checks,'原版观测与报告不一致');
  const trial=experiment(source);
  const rerun=await probe(browser,candidate,variant,trial);
  const failed=r=>r.checks.filter(c=>!c.ok).map(c=>c.id);
  const failure='save:first-denied:commit',focus='first-denied';
  const unrelated=r=>r.rows.filter(row=>row.id!==focus);
  const target=r=>r.rows.find(row=>row.id===focus);
  assert.deepEqual(failed(original),[failure],'原版失败签名变化');
  assert.deepEqual(failed(rerun),[],'补救实验仍有异常');
  assert.deepEqual(rerun.checks.map(c=>c.id),original.checks.map(c=>c.id));
  assert.deepEqual(unrelated(rerun),unrelated(original),'补救影响了其他恢复路径');
  assert.deepEqual(rerun.calibration,original.calibration);
  assert.deepEqual(target(rerun),{...target(original),slot:null,tick:null,sameRun:null,
    alternateChanged:false,label:'',reopenTip:''},'除首次拒绝后的孤立槽外还有其他差异');
  const summary=r=>({failed:failed(r),count:r.checks.length,observed:target(r),
    rowsSha256:sha(JSON.stringify(r.rows))});
  return {version:variant,sha256,signature:trial.signature,
    scope:'隔离 QA 入口内替换 saveSX。只覆盖同步写入被拒，未模拟进程中断、并发标签页和浏览器崩溃。',
    diff:{before,after},baseline:summary(original),experiment:summary(rerun),
    unchanged:unrelated(rerun).map(row=>row.id),checks:rerun.checks,cases:rerun.cases};
}

module.exports={compare};
