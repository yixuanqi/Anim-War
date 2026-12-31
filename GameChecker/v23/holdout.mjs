// node GameChecker/v23/holdout.mjs [--tea <tea-scene.ts>] [--report] [--strict]
// Does not launch games or a browser. No project, case ID or truth in detector calls.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {readFileSync,lstatSync,mkdirSync,realpathSync,writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {dirname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {workRoot} from '../../tools/qa-run.cjs';

const {values}=parseArgs({options:{tea:{type:'string'},report:{type:'boolean'},strict:{type:'boolean'}}});
const digest=b=>createHash('sha256').update(b).digest('hex');
const versions=()=>Object.fromEntries(['holdout.cases.mjs','holdout.mjs','gait.mjs','sight.mjs','drape.mjs']
  .map(name=>[name,digest(readFileSync(new URL(name,import.meta.url)))]));
const report={version:'2.3',groups:{},mismatches:[],skipped:[],completed:false,matched:false,exitCode:2};

function ensureDirectory(dir){
  const parent=dirname(dir);
  if(parent!==dir)ensureDirectory(parent);
  if(!lstatSync(dir,{throwIfNoEntry:false}))mkdirSync(dir);
  assert(lstatSync(dir).isDirectory()&&!relative(dir,realpathSync.native(dir)),dir);
}
function batch(){
  const root=fileURLToPath(new URL('../../',import.meta.url));
  const runs=join(workRoot(root,process.env),'runs');
  ensureDirectory(runs);
  const out=join(runs,'holdout23-'+randomUUID());
  mkdirSync(out);
  ensureDirectory(out);
  return out;
}

// Unknown-input controls, unexpected abstentions and wrong diagnostic
// categories are separate from the binary risk confusion matrix.
function score(group,rows,expectedCount,probe){
  assert.equal(rows.length,expectedCount);
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  const counts={n:rows.length,matched:0,tp:0,tn:0,fp:0,fn:0,unknown:0,invalid:0,abstain:0,wrongKind:0};
  const details=[];
  report.groups[group]={...counts,details};
  for(const row of rows){
    report.current={group,id:row.id};
    const {expected,got,exact,evidence}=probe(row);
    assert(['risk','pass','unknown'].includes(expected));
    assert(['risk','pass','unknown'].includes(got));
    let key;
    if(expected==='unknown')key=got==='unknown'?'unknown':'invalid';
    else if(got==='unknown')key='abstain';
    else if(expected===got&&!exact)key='wrongKind';
    else key=(got===expected?'t':'f')+(got==='risk'?'p':'n');
    counts[key]++;
    if(exact)counts.matched++;
    else report.mismatches.push({group,id:row.id,key,expected:row.expected,got,evidence});
    details.push({id:row.id,key,expected:row.expected,got,evidence});
    Object.assign(report.groups[group],counts);
    delete report.current;
  }
}
try{
  if(values.report)report.output=batch();
  report.sources=versions();
  assert.equal(report.sources['holdout.cases.mjs'],'bfcff5adcccbfef580b79a9f5fe4ffbf2e2563e93a2f1f2ff3010111413cb37d');
  const cases=await import('./holdout.cases.mjs');
  const {inspectGait}=await import('./gait.mjs');
  const {sight}=await import('./sight.mjs');
  const {drape}=await import('./drape.mjs');
  report.commitments=cases.commitments;
  function walk({frames,options,expected:kind}){
    const {issues,ok}=inspectGait(frames,options);
    assert.equal(ok,issues.length===0);
    const kinds=[...new Set(issues.map(r=>r.kind))];
    const expected=kind==='coverage'?'unknown':kind==='pass'?'pass':'risk';
    const got=kinds.includes('coverage')?'unknown':ok?'pass':'risk';
    const exact=got===expected&&(ok||kinds.includes(kind));
    return {expected,got,exact,evidence:{kinds,first:issues[0]?.time}};
  }
  function projection({views,expected:truth}){
    const evidence=views.map(view=>{
      const {status,intersects,reason,overlap}=sight(view);
      assert(['risk','pass','unknown'].includes(status));
      return {status,intersects,reason,overlap};
    });
    // Both correlated views must match, including physical non-intersection.
    const expected=truth.status;
    const got=evidence.find(r=>r.status!==expected)?.status??expected;
    const exact=got===expected&&(expected==='unknown'||evidence.every(r=>r.intersects===truth.intersects));
    return {expected,got,exact,evidence};
  }
  score('gait',cases.gait(),11,walk);
  score('sight',cases.sight(),9,projection);
  score('drape',cases.covers(),10,({mesh,expected:risk})=>{
    const {risk:alert,reason}=drape(mesh);
    assert.equal(typeof alert,'boolean');
    return {expected:risk?'risk':'pass',got:alert?'risk':'pass',exact:risk===alert,evidence:{reason}};
  });
  score('islandProjection',cases.harbor(),32,projection);
  score('islandSyntheticSteps',cases.transfer(),48,walk);
  if(values.tea!==undefined)score('teaProjection',cases.pottery(values.tea),12,projection);
  else report.skipped.push({group:'teaProjection',n:12,reason:'Requires --tea and matching public file'});
  assert.deepEqual(versions(),report.sources);
  report.completed=true;
  report.matched=report.mismatches.length===0;
  report.exitCode=values.strict&&!report.matched?1:0;
}catch(error){
  report.error=error.message;
}finally{
  if(report.output){
    ensureDirectory(report.output);
    const bytes=JSON.stringify(report,null,2)+'\n';
    writeFileSync(join(report.output,'score.json'),bytes,{flag:'wx'});
    report.scoreSha256=digest(bytes);
  }
  const groups=Object.fromEntries(Object.entries(report.groups).map(([name,{details,...counts}])=>[name,counts]));
  console.log(JSON.stringify({...report,groups},null,2));
  process.exitCode=report.exitCode;
}
