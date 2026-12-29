'use strict';
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{assess}=require('../../GameChecker/adapters/animwar-r68/check.cjs'),{fileSha}=require('../../GameChecker/core/model.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const A='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe',tree='c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8';
const read=f=>JSON.parse(fs.readFileSync(f)),write=(f,s)=>fs.writeFileSync(f,JSON.stringify(s,null,1));
function bind(target,sha){
 assert.ok(['D24R','D24R6'].includes(target),'target');
 assert.equal(require('../../GameChecker/portable/check.cjs').frozen(),tree);
 const file=path.join(d.sourceDir(target),'dist/river.html'),hash=fileSha(file);
 assert.equal(hash,sha||(target==='D24R'?A:read(path.join(d.sourceDir(target),'build.json')).hash),'digest');if(target==='D24R')assert.equal(hash,A);return hash
}
function folder(id){assert.match(id,/^R6-[a-zA-Z0-9-]+$/);return path.join(d.root,'Quality/evidence',id)}
function verify(dir){
 const m=read(path.join(dir,'manifest.json'));assert.ok(m.complete);
 for(const [name,sha] of Object.entries(m.files))assert.equal(fileSha(path.join(dir,name)),sha,name);
 const cases=read(path.join(dir,'checks.json'));
 for(const c of cases){
  const raw=read(path.join(dir,c.id+'.json')),r=assess(raw,c.opt);assert.deepEqual(JSON.parse(JSON.stringify(r.fail)),c.fail);assert.equal(raw.frames.length,c.length)
 }
 console.log('verified',cases.length,m.hash)
}
function create(dir,target,hash,config){
 fs.mkdirSync(dir);
 const f=name=>path.join(dir,name),checks=[];
 write(f('config.json'),config);
 const manifest={target,hash,tree,created:new Date(),complete:false,files:{},driver:Object.fromEntries([__filename,require.resolve('../../GameChecker/adapters/animwar-r68/driver.cjs'),require.resolve('../../GameChecker/adapters/animwar-r68/check.cjs'),path.join(d.root,'GameChecker/adapters/animwar-r68/sample.js'),path.join(d.root,'GameChecker/core/browser.cjs')].map(n=>[path.basename(n),fileSha(n)]))};
 write(f('manifest.json'),manifest);
 function save(id,raw,opt={},extra={}){
  write(f(id+'.json'),raw);
  const {metrics,...r}=assess(raw,opt);write(f(id+'-metrics.json'),metrics);
  const append=(name,rows)=>fs.appendFileSync(f(name+'.jsonl'),rows.map(row=>JSON.stringify({id,...row})+'\n').join(''));
  append('inputs',raw.events);append('frames',raw.frames);
  checks.push({id,opt,length:raw.frames.length,...extra,...r});write(f('checks.json'),checks);
  console.log(id,raw.frames.length,r.travel.toFixed(1),Object.keys(r.fail).join(','),'body',r.stats.body.max.toFixed(2),'err',r.stats.error.max.toFixed(2),'jump',r.stats.rawDelta.max.toFixed(3));
  return r
 }
 function finish(){
  for(const name of fs.readdirSync(dir))if(name!=='manifest.json'&&fs.statSync(f(name)).isFile())manifest.files[name]=fileSha(f(name));
  manifest.complete=true;write(f('manifest.json'),manifest);verify(dir)
 }
 return {save,f,finish,checks,manifest}
}
async function main(){
 const [cmd,...args]=process.argv.slice(2),arg=k=>args[args.indexOf('--'+k)+1];
 if(cmd==='--help')return console.log('baseline | camera | full --target D24R|D24R6 --id R6-<time>-<sha>-<unique> [--sha <digest>] [--plain] [--repeat 3] | verify --id ... --read-only');
 const dir=folder(arg('id'));
 if(cmd==='verify'){
  assert.ok(args.includes('--read-only'));verify(dir);
  if(read(path.join(dir,'config.json')).cmd==='full')require('./r6full.cjs').review(dir,read(path.join(dir,'manifest.json')));
  return
 }
 assert.ok(['baseline','camera','full'].includes(cmd));const target=arg('target'),hash=bind(target,args.includes('--sha')?arg('sha'):null);
 const rep=args.includes('--repeat')?+arg('repeat'):cmd==='full'?3:1;
 assert.ok(Number.isSafeInteger(rep)&&rep>0);
 if(cmd==='full')assert.ok(target==='D24R6'&&!args.includes('--plain')&&rep>=3,'full requires D24R6 comparison and at least 3 repetitions');
 const b=create(dir,target,hash,{cmd,args,rep}),shell=!args.includes('--plain'),entry=d.prepare(target,shell);
 b.manifest.diagnostic=entry;
 if(target==='D24R'&&shell)assert.equal(entry.source,'58a3e6d9905c9c03108397f5d6e7bad682fca7f3e5c7f683c123fc5bbdf0cd0a');
 const browser=await d.launch();
 try{
 for(let j=1;j<=rep;j++)for(const [i,scene] of ['story','story','board','desk','yard'].entries()){
  if(!shell&&i>1)break;
  const id='C0'+(i+1)+(rep>1?'-'+j:''),s=await d.open(browser,entry,scene);
  if(i===1){await s.key.press('z');await s.wait(1152)}
  await s.snap(b.f(id+'-0.jpg'));
  const zero=await s.inner.evaluate(()=>window.r6Read.n);
  for(let k=1;k<=88;k++){
   await s.move(8);await s.wait(16);
   if([44,88].includes(k)||[[55,56],[73,74],[30,31],[32,33,52,53]][i-1]?.includes(k))await s.snap(b.f(id+'-'+k+'.jpg'))
  }
  await s.wait(736);const hold=await s.inner.evaluate(()=>window.r6Read.n);await s.wait(800);
  const r=await s.read();await s.ctx.close();assert.deepEqual(s.errors,[]);
  r.frames=r.frames.filter(f=>f.i>=zero);assert.equal(r.events.filter(e=>e.type==='look').length,88);assert.ok(r.frames[0].lock);
  b.save(id,r,{pure:true},{hold,zero,scene})
 }
 }finally{await browser.close()}
 if(cmd==='full')require('./r6full.cjs').run(dir,hash,rep);
 b.finish();
 if(target==='D24R6'&&b.checks.some(c=>Object.keys(c.fail).some(key=>!/^G[57]/.test(key))))process.exitCode=1
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={bind,create,folder,verify,main}
