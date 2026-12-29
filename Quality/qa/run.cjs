'use strict';
// Rebind page identities in disposable plugin copies. Never rewrite the checker,
// archived builds, input fixtures, rules, signatures or expected outcomes.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'), home=path.join(root,'GameChecker');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,slug}=require('../../GameChecker/core/model.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const {env}=require('../../GameChecker/core/run.cjs').environment();
const {builds}=require('../../GameChecker/adapters/animwar-m3/probe.cjs');
const qa=path.join(root,'Quality');
const copy=(s,d)=>{fs.mkdirSync(path.dirname(d),{recursive:true});fs.cpSync(s,d,{recursive:true})};
const node=process.execPath;
function exec(cmd,args,cwd,vars=env){
 const p=spawnSync(cmd,args,{cwd,env:{...vars,TEMP:process.env.TEMP,TMP:process.env.TMP,TMPDIR:process.env.TMPDIR},windowsHide:true,stdio:'inherit'});
 if(p.error)throw p.error;
 return p.status??2;
}
async function run(stage,tag,job,...args){
 assert.ok(['W','R'].includes(stage));slug(tag);
 const prefix=stage==='W'?'Q0':/^(R5|Q5|QF|QX|QY)-/.exec(tag)?.[1]||'QZ';
 // Keep running scans tied to their immutable snapshots after a candidate changes.
 const after=['Q5','QF','QX','QY'].includes(prefix)?path.join(qa,'evidence',prefix+'-build'):path.join(root,'D24R');
 const m12=['m1','m2','start'].includes(job), wolf=job==='wolf';
 const dir=path.join(qa,'evidence',tag);
 requireSpace(home);const tree=frozen();
 fs.mkdirSync(dir);
 await withWorkspace(home,path.join(root,'.m9-work'),async base=>{
  const gc=path.join(base,'GameChecker'), reports=path.join(gc,'reports');
  const copyRepo=n=>copy(path.join(root,n),path.join(base,n));
  const tps=path.join(base,'D24TPS'),w=path.join(base,'D24W');
  const build=m12?tps:w;
  for(const name of ['game','motion','make.py','qa','SHA256SUMS','baseline.json','evidence/routes/release05/routes.json',
      ...(m12||wolf?['M71','design','review','tests']:[])])copyRepo('D24TPS/'+name);
  for(const name of ['game','motion']){
   if(!m12)copy(path.join(tps,name),path.join(w,name));
   copy(path.join(root,'D24W',name),path.join(build,name));
   if(stage==='R'&&fs.existsSync(path.join(after,name)))copy(path.join(after,name),path.join(build,name));
  }
  if(!m12)copy(path.join(tps,'make.py'),path.join(w,'make.py'));
  if(wolf)for(const n of ['qa','tests','M71','design','review','baseline.json'])copy(path.join(tps,n),path.join(w,n));
  const make=cwd=>assert.equal(exec('py',['-3','-B','-X','utf8','make.py'],cwd),0);
  make(build);
  if(!m12){make(tps);assert.equal(fileSha(path.join(tps,'dist/river.html')),builds.TPS[1])}
  const file=path.join(build,'dist/river.html'),digest=fileSha(file);
  if(prefix==='R5'){
   assert.equal(tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
   assert.equal(digest,'9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe');
   assert.ok(!env.M5_SOAK,'本轮长测禁止使用已有样本');
  }
  if(stage==='W')assert.equal(digest,builds.W[1]);
  else assert.equal(digest,fileSha(path.join(after,'dist/river.html')));
  const meta={stage,tag,tree,digest,job,args,started:new Date(),bindings:[],codes:[]};
  const save=()=>fs.writeFileSync(path.join(dir,'run.json'),JSON.stringify(meta,null,2));save();
  const check=(name,cmd,params,cwd=base)=>{
   requireSpace(home);
   const start=Date.now(),code=exec(cmd,params,cwd);
   meta.codes.push({name,code,seconds:(Date.now()-start)/1000});save();
   console.log(name,code);
   process.exitCode=Math.max(process.exitCode||0,code);
   return code;
  };
  if(wolf){
   copyRepo('D24C/evidence/blind/F04');
   const wqa=path.join(root,'D24W/qa');
   const task=(script,out,input,...p)=>check(out,node,[path.join(wqa,script+'.cjs'),input,path.join(dir,out+'.json'),...p],w);
   const old=path.join(tps,'dist/river.html');
   if(stage==='W'){
    task('wolf-check','tps-wolf',old);
    task('clearance','tps-clearance',old,'1800');
    task('wall-check','tps-terrain',old);
   }
   task('wolf-check','wolf',file);
   task('clearance','clearance',file,'1800');
   task('wall-check','terrain',file,stage==='W'?path.join(dir,'tps-terrain.json'):path.join(qa,'evidence/Q0-wolf/tps-terrain.json'));
   task('clearance','long',file,'9490');
   for(const script of ['launch','crew24','d-steps','d-preview']){
    if(script==='d-preview')check('preview','py',['-3','-B','-X','utf8','qa/preview.py'],w);
    check(script,node,['qa/'+script+'.cjs'],w);
   }
   copy(path.join(w,'evidence'),path.join(dir,'extra'));
   if(stage==='W')copy(file,path.join(dir,'river.html'));
  }else{
   for(const n of ['GameChecker/cli.cjs','GameChecker/core','GameChecker/portable','GameChecker/adapters','GameChecker/pad.cjs','GameChecker/choice.cjs'])copyRepo(n);
   assert.equal(require(path.join(gc,'portable/check.cjs')).frozen(),tree);
   fs.mkdirSync(reports);
   function bind(rel,from,to){
    const name=path.join(gc,'adapters',rel),s=fs.readFileSync(name,'utf8');
    assert.equal(s.split(from).length,2,rel);
    if(from!==to){fs.writeFileSync(name,s.replace(from,()=>to));meta.bindings.push({rel,from,to})}
   }
   if(/^R5-(?:v2-|W-explore)/.test(tag)&&['m6','sweep'].includes(job)){
    // The virtual grant can survive a whole synchronous synthetic input tape.
    // Release only after the final observation; the next launch still checks
    // all original free/activation conditions, with no change to game input.
    bind('animwar-m6/engine.cjs',
      'function(spec,trace){return this.m6Explore(spec,trace)}',
      'function(spec,trace){try{return this.m6Explore(spec,trace)}finally{if(document.pointerLockElement)document.exitPointerLock()}}');
    copy(path.join(gc,'adapters/animwar-m6/engine.cjs'),path.join(dir,'episode-driver.cjs'));
   }
   if(prefix==='R5'&&['m5','quiet'].includes(job)){
    require('./r5-sampling.cjs')(bind,dir);
    copy(path.join(gc,'adapters/animwar-m5/soak.cjs'),path.join(dir,'sample-driver.cjs'));
   }
   if(m12){
    for(const n of ['animwar/suites.cjs','animwar-m2/driver.cjs','animwar-m2/protect.cjs'])bind(n,builds.TPS[1],digest);
    // The gate command embeds the page literal. Check that it targeted the
    // new digest, then normalize only that literal for the locked TPS signature.
    if(job==='m2')bind('animwar-m2/protect.cjs','assert.equal(fingerprint(actual),',
     "assert.equal(actual.thresholds.cmd[3].split(page).length,2);\n"+
     "  actual.thresholds.cmd[3]=actual.thresholds.cmd[3].replace(page,'"+builds.TPS[1]+"');\n"+
     "  assert.equal(fingerprint(actual),");
   }else{
    for(const n of ['animwar-m3/probe.cjs','animwar-m8/index.cjs'])bind(n,builds.W[1],digest);
   }
   if(['m1','m2','m3-w','m4'].includes(job))
    for(const name of ['D24/dist/river.html','D24C/dist/river.html','D24D/dist/river.html','D24C/evidence/blind/F04'])copyRepo(name);
   if(job==='m8')copy(file,path.join(base,'game/index.html'));
   if(job==='start'){
    check(job,'py',['-3','-B','-X','utf8','qa/protect.py','river','--label',tag,'--only','raw','suites','start'],build);
    copy(path.join(build,'evidence/protection/'+tag+'-river'),path.join(dir,'diagnostics'));
   }else if(['save','collision','av'].includes(job)){
    check(job,node,[path.join(qa,'qa/target.cjs'),gc,dir,job]);
   }else if(job==='quiet'){
    check(job,node,['GameChecker/adapters/animwar-m5/soak.cjs',tag,'W','90']);
   }else if(job==='sweep'){
    check(job,node,[path.join(qa,'qa/sweep.cjs'),gc,dir]);
   }else if(job==='study'){
    // New label per acquisition. Decisions are locked by the original choice tool.
    const q=slug(args[0]);
    env.GC_STUDY=prefix+'-cards';
    let name=prefix+'-'+q;
    if(q==='cards'||['A','B','C'].includes(q)){
     if(q!=='cards'){copyRepo('GameChecker/reports/'+env.GC_STUDY);name=env.GC_STUDY+'-'+q}
     check(q,node,['GameChecker/choice.cjs',...(q==='cards'?['prepare']:[q,'play'])]);
    }else{
     assert.ok(['proof','meter','replay'].includes(q));
     if(q==='replay')copyRepo('GameChecker/reports/'+prefix+'-blind');
     check(q,node,['GameChecker/adapters/animwar-m7/'+q+'.cjs',name,...(q==='replay'?[prefix+'-blind','A','B','C']:[])]);
    }
    const dst=path.join(home,'reports',name);
    assert.ok(!fs.existsSync(dst));copy(path.join(reports,name),dst);
   }else if(job==='phase'){
    const participant=args[0]||'B';
    assert.match(participant,/^[ABC]$/);
    copy(path.join(home,'reports',prefix+'-blind',participant),path.join(reports,'M7-blind',participant));
    const script='GameChecker/adapters/animwar-m7/phase.cjs';
    if(!check('scan',node,[script,'M7-phase-scan',participant,'0','2','4','6','8','10','12','14']))
     check('validation',node,[script,'M7-phase-result',participant,'--validate','M7-phase-scan']);
   }else if(job==='score'){
    check('score',node,[path.join(qa,'qa/score.cjs'),gc,prefix,dir]);
   }else{
    const adapter='animwar'+(job==='m1'?'':'-'+job);
    const cli=(mode,label,extra=[])=>check(mode,node,['GameChecker/cli.cjs',mode,adapter,'--label',label,...extra]);
    const ret=cli('run',tag);
    if(ret>1&&job==='m2'&&fs.existsSync(path.join(build,'evidence/protection')))
      copy(path.join(build,'evidence/protection'),path.join(dir,'diagnostics'));
    if(ret<=1&&['m8','m1','m2'].includes(job))cli('replay',tag+'-replay',['--from',tag]);
   }
   if(job!=='study')for(const name of fs.readdirSync(reports))if(name!=='M7-blind')copy(path.join(reports,name),path.join(dir,name));
   assert.equal(require(path.join(gc,'portable/check.cjs')).frozen(),tree);
  }
  assert.equal(fileSha(file),digest);assert.equal(frozen(),tree);meta.ended=new Date();save();
 },{isolateTemp:true});
}
if(require.main===module)run(...process.argv.slice(2)).catch(e=>{console.error(e.stack);process.exitCode=2});

