// Run from the repository root. Only an explicit --tea path reads the optional
// external 3D sample. No sibling software, secrets or assets are packaged.
import {parseArgs} from 'node:util';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {forms,solids,harbor,pottery,commitments} from './holdout.cases.mjs';
import {intersect} from './contact.mjs';
import {inspectForm} from './form.mjs';

const {values}=parseArgs({options:{tea:{type:'string'},report:{type:'boolean'},strict:{type:'boolean'}}});
const hash=path=>createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex');
const versions=()=>Object.fromEntries(['holdout.cases.mjs','holdout.mjs','contact.mjs','form.mjs',
  '../../D24TPS/game/three.js'].map(name=>[name,hash(name)]));
const sources=versions();
assert.equal(sources['holdout.cases.mjs'],'d916d062cbd0fbf51c11b12a04dec338164e7a322c93aa097fcb90c386ab3700');
const report={version:'2.2',sources,commitments,groups:{},mismatches:[],completed:false};
function score(group,rows,test){
  const count={n:rows.length,tp:0,tn:0,fp:0,fn:0};
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  const details=[];
  for(const row of rows){
    const r=test(row);
    assert.equal(typeof r.alert,'boolean');
    assert.equal(typeof row.expected,'boolean');
    const key=(row.expected===r.alert?'t':'f')+(r.alert?'p':'n');
    count[key]++;
    if(key[0]==='f')report.mismatches.push({group,id:row.id,key});
    details.push({id:row.id,key,...r});
  }
  const {tp,tn,fp,fn}=count;
  assert(tp+fn&&tn+fp);
  const summary={...count,recall:tp/(tp+fn),falseAlarmRate:fp/(tn+fp)};
  report.groups[group]={summary,details};
}
function mesh({left,right}){
  const {hit,kind,depth}=intersect(left,right);
  return {alert:hit,kind,depth};
}
let store;
if(values.report){
  const {batch,put}=await import('../campaign/input.cjs');
  const out=batch('holdout');
  report.output=out;
  store=()=>put(out,'score.json',JSON.stringify(report,null,2)+'\n');
}
try{
  const art=forms();
  for(const role of ['shoe','sleeve','cover']){
    score(role,art.filter(r=>r.kind===role),({kind,parts})=>{
      const {risk,reason,metrics}=inspectForm(kind,parts);
      return {alert:risk,reason,metrics};
    });
  }
  score('solids',solids(),mesh);
  score('island2.5D',harbor(),({frames})=>{
    const hits=frames.map(track=>track.findIndex(row=>mesh(row).alert));
    return {alert:hits.some(i=>i>=0),firstFrame:hits,agreement:(hits[0]>=0)===(hits[1]>=0)};
  });
  if(values.tea)score('teaware3D',pottery(values.tea),mesh);
  else report.skipped=['teaware3D requires an explicit --tea public asset path'];
  assert.deepEqual(versions(),sources);
  report.completed=true;
  report.matched=report.mismatches.length===0;
  report.exitCode=values.strict&&!report.matched?1:0;
} catch(e){
  report.error=e.message;report.exitCode=2;
} finally{
  store?.();
  const groups=Object.fromEntries(Object.entries(report.groups).map(([k,v])=>[k,v.summary]));
  console.log(JSON.stringify({...report,groups},null,2));
  process.exitCode=report.exitCode;
}
