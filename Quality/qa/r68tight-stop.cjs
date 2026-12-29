'use strict';
// Reduced static geometry only. Test tangent reversals, stopping and settling
// including the user's recovery half-life. Keep control cases with a wall only
// and a settled full aim to detect interference outside predictive free look.
const {build,read,sources,original,root}=require('./r68tight.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const id=process.argv[2];
if(id)assert.match(id,/^R6-[A-Za-z0-9-]+$/);
const model=JSON.parse(read(original+'contact/C08-turn.json')).frames.find(f=>f.i===67);
const tests=[],post=[],make=(name,tree,wall)=>{
 const t=build(name);
 if(wall)t.sxBox(-22,2,3.2,.26,4,3.6,'wall');
 if(tree)t.sxBox(-25,2.72*.94,3.31,.51*.94,5.44*.94,.51*.94,'trunk');
 return t
};
const pair=(tree,wall=true)=>[make('D24R6',tree,wall),make('D24R68',tree,wall)];
const close=pair(true),control=pair(false),isolated=pair(true,false);
function stats(rows,stop,dt){
 const sorted=rows.map(v=>v.residual).sort((a,b)=>a-b),q=p=>sorted[Math.ceil(p*sorted.length)-1];
 const turns=[],flips=[],stopped=rows.slice(stop),cycles=[],detected=[];
 let direction=0,sign=0;
 for(let i=1;i<rows.length;i++){
  const v=rows[i].dist-rows[i-1].dist;
  if(rows[i].visible!==rows[i-1].visible)flips.push(i);
  // Match the adapter's >3 mm sign change and 300 ms window separately
  // from the higher-resolution diagnostic extrema retained below.
  if(Math.abs(v)>.003){
   if(sign&&sign!==Math.sign(v))detected.push(i);
   sign=Math.sign(v)
  }
  if([flips,detected].some(a=>a.length>=2&&a.at(-2)*dt*1000>=i*dt*1000-300))cycles.push(i);
  if(Math.abs(v)<1e-6)continue;
  if(direction&&direction!==Math.sign(v))turns.push(i);
  direction=Math.sign(v)
 }
 const repeated=turns.filter((v,i)=>i&&(v-turns[i-1])*dt<=.30);
 const postTurns=turns.filter(i=>i>stop),tail=stopped.slice(-Math.ceil(.3/dt)).map(v=>v.dist);
 const terminal=rows.at(-1).dist;
 return {n:rows.length,stop,terminal,initial:rows[0].dist,atStop:rows[stop].dist,
  p95:q(.95),p99:q(.99),peak:q(1),rawPeak:Math.max(...rows.map(v=>v.displacement)),
  firstPeak:rows.find(v=>v.residual>.25)?.i??null,clip:rows.find(v=>v.clipped)?.i??null,
  angle:Math.max(...rows.map(v=>v.angular)),flips,turns,repeated,postTurns,detected,cycles,
  postFlips:flips.filter(i=>i>stop),tailRange:Math.max(...tail)-Math.min(...tail),
  closeMs:(stopped.findLastIndex(v=>Math.abs(v.dist-terminal)>.01)+1)*dt*1000,
  reserved:rows.filter(v=>v.reserved).length}
}
function test(name,pair,angles,opts,exact=false){
 const {dt,release}=opts,stop=angles.length-1;
 const all=angles.concat(Array(Math.ceil(2.5/dt)).fill(angles.at(-1)));
 const frames=all.map((a,i)=>({...model,i,tick:24+Math.floor(i*dt*30),view:Math.PI-a,aim:+!!opts.aimed}));
 const [before,after]=pair.map(t=>t.run(frames,false,opts));
 const A=stats(before,stop,dt),B=stats(after,stop,dt);
 const drift=Math.max(...before.map((v,i)=>Math.hypot(...v.eye.map((n,k)=>n-after[i].eye[k]))));
 const alerts=[];
 if(B.clip!==null)alerts.push('clip');
 if(B.angle>.0001)alerts.push('optical axis');
 if(B.peak>.25)alerts.push('peak');
 if(B.postTurns.length>1||B.postFlips.length||B.tailRange>.001)alerts.push('unstable after stop');
 if(exact&&(drift>1e-8||B.reserved))alerts.push('control divergence');
 if(name==='leave')post.push({dt,release,ms:B.closeMs,final:B.terminal});
 tests.push({name,dt,release,A,B,drift,alerts})
}
const radius=.51*.94/2+.105,beta=Math.atan2(.15,5.2*Math.cos(model.pitch)),edges=[];
for(const dx of [-radius,radius])for(const dz of [-radius,radius])
 edges.push(beta-Math.atan2(-25-model.x+dx,3.31-model.z+dz));
for(const dt of [1/30,.016,1/120])for(const release of [60,100,180]){
 const opts={dt,release},ramp=(dur,a,b)=>{
  const n=Math.round(dur/dt);
  return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
 };
 const leave=ramp(1.7,0,Math.PI);
 test('leave',isolated,leave,opts);
 test('half-turn',close,leave,opts);
 test('return',close,[...leave,...leave.slice(0,-1).reverse()],opts);
 test('aim',close,leave,{...opts,aimed:true},true);
 test('wall',control,ramp(1.7,-Math.PI/2,Math.PI/2),opts,true);
 for(const center of [Math.min(...edges),Math.max(...edges)]){
  const side=center===Math.min(...edges)?'near':'far';
  const angles=Array.from({length:Math.round(1.8/dt)+1},(_,i)=>center+.055*Math.sin(i*dt*Math.PI*10));
  test('tangent-'+side,close,angles,opts);
 }
}
// An explicit speed cap must not erase the recovery preference.
const preference=[...new Set(post.map(r=>r.dt))].map(dt=>{
 const m=post.filter(r=>r.dt===dt);
 return {dt,ok:m[0].ms<m[1].ms&&m[1].ms<m[2].ms&&Math.abs(m[0].final-m[2].final)<.001}
});
const failures=tests.filter(t=>t.alerts.length);
const cycleGroups={};
for(const name of new Set(tests.map(t=>t.name))){
 const rows=tests.filter(t=>t.name===name);
 const counts=k=>({groups:rows.filter(t=>t[k].cycles.length).length,
  frames:rows.reduce((n,t)=>n+t[k].cycles.length,0)});
 cycleGroups[name]={A:counts('A'),B:counts('B')}
}
const report={driver:fileSha(__filename),sources,post,preference,tests,cycleGroups,
 failures:failures.map(({name,dt,release,alerts})=>({name,dt,release,alerts}))};
if(id){
 const dir=path.join(root,'Quality/evidence',id);
 fs.mkdirSync(dir);
 fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(report,null,1),{flag:'wx'})
}
console.log(JSON.stringify({n:tests.length,preference,post,cycleGroups,failures:report.failures}));
if(failures.length||preference.some(t=>!t.ok))process.exitCode=1;
