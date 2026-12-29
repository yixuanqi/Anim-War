'use strict';
// Reassess the original independent runs in complete worlds. Keep each
// discontinuity, including first-frame geometry, in the companion record.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {assess}=require('../../GameChecker/adapters/animwar-r68/check.cjs');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const {folder,verify}=require('../r68qa/r6.cjs');
const base=process.argv[2],out=folder(base+'-players');
const data={driver:fileSha(__filename),worlds:[],sources:{},restarts:[]};
for(const suffix of ['blindA','blindB','blindC','endA','endB','endC']){
  const dir=folder(base+'-'+suffix),file=f=>path.join(dir,f+'.json'),read=f=>JSON.parse(fs.readFileSync(file(f)));
  verify(dir);
  const [c]=read('checks'),raw=read(c.id),a=raw.frames,steps=read('steps');
  assert.equal(read('manifest').hash,require('../../D24R68/build.json').hash);
  data.sources[suffix]={id:c.id,sha:fileSha(file(c.id)),original:c.fail,steps:steps.map(s=>[s.k,s.seq,s.tick,s.length,s.source,s.visible])};
  let start=0,scored=0;
  for(let i=1;i<=a.length;i++){
    if(i<a.length&&a[i].tick>=a[i-1].tick)continue;
    const frames=a.slice(start,i);
    const shots=raw.shots.filter(s=>s.frame>=frames[0].i&&s.frame<=frames.at(-1).i);
    const r=assess({...raw,frames,shots},c.opt),first=frames[0];
    scored+=r.shotsPx.length;
    const row={suffix,begin:first.i,end:frames.at(-1).i,n:frames.length,fail:r.fail,stats:r.stats,
      first:{tick:first.tick,clip:first.clip,inside:first.inside,wall:first.wall,path:first.path,clear:first.clear},
      shots:r.shotsPx,hard:Object.keys(r.fail).filter(v=>!/^G[57]/.test(v))};
    data.worlds.push(row);
    if(i<a.length)data.restarts.push({suffix,from:a[i-1],to:a[i]});
    start=i;
  }
  assert.equal(scored,raw.shots.length);
}
fs.mkdirSync(out);
fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(data,null,1));
console.log(data.worlds.map(x=>[x.suffix,x.begin,x.end,x.hard,x.stats.residual.max]));
if(data.worlds.some(x=>x.hard.length))process.exitCode=1;
