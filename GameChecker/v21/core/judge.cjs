'use strict';
const assert=require('node:assert/strict');
const legacy=require('../../v2/core/score.cjs');
const extra={
 route:'bodyRadius step views passageAt',support:'com contacts anchored embed',
 motion:'',encounter:'timeline intelAge memory'
};
const frameKeys={views:'coverage gap overlap',contacts:'point normal radius mu',
 timeline:'sight heard report shot aimed opaque casualty role order task',
 frames:'lateral roll feet stock visibleGun aiming soles planted root yaw phase reset'};
const pick=(o,list)=>Object.fromEntries(list.split(' ').filter(k=>k&&Object.hasOwn(o,k)).map(k=>[k,o[k]]));
function project(s,full=true){
 const base=legacy.filter(s);
 if(!full)return structuredClone(base);
 Object.assign(base,pick(s,extra[s.kind]));
 for(const [key,fields] of Object.entries(frameKeys))if(Array.isArray(s[key])&&(key==='frames'?s.kind==='motion':key in base))
  base[key]=s[key].map(r=>pick(r,fields));
 return structuredClone(base)
}
function judge(s,full=true){
 const name={support:'support',motion:'tempo',encounter:'tempo',route:'route'}[s.kind];
 assert.ok(name);
 const x=require('../'+name+'/index.cjs').classify(project(s,full));
 assert.ok(x&&[true,false,null].includes(x.flag));
 return {id:s.id,kind:s.kind,flag:x.flag,reason:x.reason||'',rules:x.rules||[],metrics:x.metrics||{}}
}
function compare(samples){
 const old=legacy.predict(samples),limited=samples.map(s=>judge(s,false)),current=samples.map(s=>judge(s));
 return {old,limited,current}
}
function evaluate(votes,key){
 const result={};
 for(const [v,list] of Object.entries(votes)){
  const {rows,...summary}=legacy.score(list,key);
  result[v]=summary;
 }
 const newRows=legacy.score(votes.current,key).rows;
 result.rows=newRows.map((r,i)=>({...r,old:votes.old[i].flag,limited:votes.limited[i].flag}));
 for(const k of ['old','limited']){
  const gains=result.rows.filter(r=>r[k]!==null&&r[k]!==r.positive&&r.flag===r.positive);
  const losses=result.rows.filter(r=>r[k]===r.positive&&r.flag!==null&&r.flag!==r.positive);
  result[k].corrected=gains.length;result[k].regressed=losses.length
 }
 return result
}
module.exports={project,judge,compare,evaluate};
