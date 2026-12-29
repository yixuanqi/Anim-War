'use strict';
// Work inside a unique shadow repository. "D24R", "W", "R5" and "TPS"
// below are private compatibility slots, never paths to a different candidate.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawn}=require('node:child_process'), {randomBytes}=require('node:crypto');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const {requireSpace}=require('../../GameChecker/core/storage.cjs');
const root=path.dirname(home), e=path.join(root,'Quality/evidence');
const A='9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe';
const TREE='c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8';
const {env,chromium}=environment(), [mode,target,hash,key,subset]=process.argv.slice(2);
const j=path.join, copy=(src,dst)=>{fs.mkdirSync(path.dirname(dst),{recursive:true});fs.cpSync(src,dst,{recursive:true})};
const text=file=>fs.readFileSync(file,'utf8'), sha=file=>fileSha(file);
const astra=path.resolve(root,'../../taptap-publisher/workspace/astra-trae/offline/ASTRA.html');
const driver=sha(__filename);
const B=target==='D24R6',privateRoot=process.env.R6_SUITE_SOURCE&&fs.realpathSync(path.resolve(root,process.env.R6_SUITE_SOURCE));
if(privateRoot)assert.ok(B&&privateRoot.startsWith(fs.realpathSync(j(root,'.m9-work'))+path.sep));
const page=j(privateRoot||j(root,B?'D24R68':target||''),'dist/river.html');
function gate(active=page){
 assert.ok(['D24R','D24R6'].includes(target));assert.match(hash,/^[0-9a-f]{64}$/);
 assert.equal(sha(j(root,'D24R/dist/river.html')),A);assert.equal(sha(active),hash);
 assert.equal(B,hash!==A);assert.equal(frozen(),TREE);
 assert.equal(require(env.PLAYWRIGHT_PATH).chromium,chromium);
 assert.deepEqual(inputPolicy,{headless:true,input:'playwright',pointerLock:'virtual-v1'});
 assert.ok(!env.M5_SOAK&&!env.GC_VERIFIED_GUARD);requireSpace(home);
}
function prepare(base,out,meta){
 const stage=(n,t=n)=>copy(j(root,n),j(base,t));
 const binding=(name,edit)=>{
   const file=j(base,name),before=sha(file),a=text(file),b=edit(a);
   if(b!==a){fs.writeFileSync(file,b);meta.bindings.push({name,before,after:sha(file)});copy(file,j(out,'drivers',name))}
 };
 for(const n of ['cli.cjs','core','portable','adapters','pad.cjs','choice.cjs','tests'])stage('GameChecker/'+n);
 for(const n of ['Q0-blind','QX-blind','QY-blind','Q5-blind','M7-blind','Q0-m6'])stage('GameChecker/reports/'+n);
 for(const n of ['Q0-east/east.json','QF-near/camera.json','Q0-wolf/river.html','Q0-wolf/tps-terrain.json'])stage('Quality/evidence/'+n);
 for(const n of ['D24/dist/river.html','D24D/dist/river.html','D24C/dist/river.html','D24C/evidence/blind/F04','D24W/game','D24W/motion','D24W/qa','D24W/review/watch.js','D24R/game'])stage(n);
 for(const n of ['game','motion','make.py','qa','SHA256SUMS','baseline.json','evidence/routes/release05/routes.json','M71','design','review','tests','dist/river.html'])stage('D24TPS/'+n);
 for(const n of ['game','motion','dist/river.html']){
   const source=j(privateRoot||j(root,B?"D24R68":target),n);if(fs.existsSync(source))copy(source,j(base,'D24R',n));
 }
 assert.equal(sha(j(base,'D24R/dist/river.html')),hash);
 fs.mkdirSync(j(base,'Quality/logs'));fs.mkdirSync(j(base,'Quality/qa'));
 for(const n of fs.readdirSync(j(root,'Quality/qa')).filter(x=>x.endsWith('.cjs')&&!x.startsWith('r6')))stage('Quality/qa/'+n);
 const qa=(n,edit)=>binding('Quality/qa/'+n+'.cjs',edit);
 // Shorten both private workspace names for Windows ZIP extraction limits.
 qa('r5-portable',s=>s.replace('withWorkspace(home,null,execute','withWorkspace(home,path.join(root,".w"),execute')
    .replace("return text.slice(0,start)+","return text.replace('withWorkspace(home,null,scratch','withWorkspace(home,path.join(root,\".w\"),scratch').slice(0,start)+")
    .replace('text.slice(end);',"text.slice(end).replace('withWorkspace(home,null,scratch','withWorkspace(home,path.join(root,\".w\"),scratch');"));
 assert.equal(sha(j(base,'GameChecker/tests/pointer-lock.cjs')),'791f49e1de88f91d5667716d6dcaf78c2e8f336534876dc42fcc639fe4fe9203');
 if(B){
   copy(page,j(base,target,'dist/river.html'));
   binding('GameChecker/tests/pointer-lock.cjs',s=>s.replace("['D24TPS','D24R']","['D24TPS','D24R','D24R6']"));
   for(const n of ['run','r5-title','r5-dusk','r5-portable','r5-extra','wheel-candidate','r5-axle','r5-night'])qa(n,s=>s.replaceAll(A,hash));
   adapt(base,out,meta,binding,qa);
 }
 qa('run',s=>s.replace('if(/^R5-(?:v2-|W-explore)/.test(tag)',"if(prefix==='R5'"));
 // No extrapolation or reuse of long runs. M5 performance diagnostics are
 // separate from the isolated 1,200 s session. Keep the original analyzers.
 qa('target',s=>s.replace("av:[['m5'", "perf:[['m5','performance',null]],av:[['m5'").replace('assert.equal(list.length,n);','if(n===null)assert.ok(list.length>0);else assert.equal(list.length,n);'));
 qa('run',s=>s.replace("['save','collision','av']","['save','collision','av','perf']"));
 assert.equal(require(j(base,'GameChecker/portable/check.cjs')).frozen(),TREE);
}
function adapt(base,out,meta,binding,qa){
 require('./r6suite-adapt.cjs')({base,out,meta,binding,qa});
}
function jobs(){
 const m=(label,task=label,...args)=>[label,'Quality/qa/run.cjs','R','R5-'+label,task,...args];
 const ext=k=>['extra-'+k,'Quality/qa/r5-extra.cjs',k];
 const study=k=>m(k,'study',k);
 const misc=k=>[k,'Quality/qa/r5-'+k+'.cjs'];
 const d=[
   [m('motion','m2'),m('m1'),m('m8'),m('wolf')],
   [m('m4-restore'),m('m4'),m('m3-w'),m('m6'),m('sweep')],
   [study('proof'),study('meter'),study('cards'),misc('title'),misc('dusk'),misc('axle'),['portable','Quality/qa/r5-portable.cjs','R5-portable',astra],m('av'),m('perf')],
   [ext('box'),misc('night'),misc('sky')],
   [ext('camera'),ext('vehicle'),ext('media'),ext('watch'),ext('control')]
 ];
 return d;
}
async function run(){
 gate();assert.match(key,/^[a-zA-Z0-9_-]{1,14}$/);
 const id='R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suite'+key;
 const out=j(e,id),base=j(root,'.m9-work','s6'+randomBytes(4).toString('hex'));
 fs.mkdirSync(out);fs.mkdirSync(base);
 const meta={id,target,hash,tree:TREE,driver,started:new Date(),inputPolicy,base,privateRoot,bindings:[],subset:subset||'all',jobs:[],status:'preparing'};
 const progress=()=>fs.writeFileSync(j(out,'progress.json'),JSON.stringify(meta,null,2));
 console.log(id,base);progress();copy(__filename,j(out,'drivers/r6suite.cjs'));
 prepare(base,out,meta);
 if(mode==='prepare'){
   meta.status='prepared';progress();console.log('Ready',meta.overlay,meta.bindings.length);return;
 }
 meta.status='running';progress();
 const selected=subset?.split(',');
 const queue=jobs(),active=queue.flat().map(t=>t[0]);
 if(selected)assert.ok(selected.every(n=>[...active,'pointer','extra-finish'].includes(n)));
 const single=async ([name,...args])=>{
   // Stop after active jobs finish. Never alter their inputs or signal browsers.
   if(fs.existsSync(j(out,'pause.request'))){
     meta.status='interrupted';throw Error('Stopped before '+name+' by pause.request');
   }
   gate(j(base,'D24R/dist/river.html'));
   const row={name,started:new Date(),args};meta.jobs.push(row);progress();console.log(name,row.started.toISOString());
   const log=j(out,name+'.log'),fd=fs.openSync(log,'wx');
   try{
     row.code=await new Promise((resolve,reject)=>{
       const p=spawn(process.execPath,args,{cwd:base,env,windowsHide:true,stdio:['ignore',fd,fd]});
       p.on('error',reject);p.on('close',code=>resolve(code??2));
     });
   }finally{fs.closeSync(fd)}
   row.ended=new Date();row.log=sha(log);progress();console.log(name,row.code,row.ended.toISOString());
   if(row.code>1)console.error(text(log).slice(-1000));
   return row.code;
 };
 try{
   assert.equal(await single(['pointer','GameChecker/tests/pointer-lock.cjs',target]),0);
   const ptr=read(j(out,'pointer.log'));assert.equal(ptr.version,target);assert.equal(ptr.sha256,hash);
   assert.ok(ptr.headless&&ptr.pointerLock==='virtual-v1'&&!ptr.nativeSystemLockTested&&ptr.passed===32&&ptr.cases===32);
   const n=Number(process.env.R6_LANES||2);
   assert.ok(Number.isInteger(n)&&n>=1&&n<=3);
   const schedule=queue[0].map((_,i)=>queue.map(lane=>lane[i])).flat().filter(Boolean);
   for(const lane of queue)if(lane.length>queue[0].length)schedule.push(...lane.slice(queue[0].length));
   const lanes=Array.from({length:n},async()=>{while(schedule.length){
     const job=schedule.shift();
     if(job[0]==='sky')continue;
     if(!selected||selected.includes(job[0]))await single(job);
   }});
   const settled=await Promise.allSettled(lanes);for(const v of settled)if(v.status!=='fulfilled')throw v.reason;
   if(!selected||selected.includes('sky'))await single(['sky','Quality/qa/r5-sky.cjs']);
   if(!selected||selected.includes('extra-finish'))await single(['extra-finish','Quality/qa/r5-extra.cjs','finish']);
   gate(j(base,'D24R/dist/river.html'));meta.status='complete';
 }finally{
   for(const dir of ['Quality/evidence','GameChecker/reports']){
    for(const n of fs.readdirSync(j(base,dir)).filter(n=>n.startsWith('R5-')))copy(j(base,dir,n),j(out,dir,n));
   }
   meta.finished=new Date();progress();put(j(out,'config.json'),meta);
   require('./r6suite-report.cjs')(out,false);
 }
}
if(['run','prepare'].includes(mode))run().catch(err=>{console.error(err.stack);process.exitCode=2});
else if(mode==='verify'){
 assert.match(target,/^R6-\d{14}-[0-9a-f]{8}-suite[a-zA-Z0-9_-]+$/);
 require('./r6suite-report.cjs')(j(e,target),true);
}else console.log('node Quality/qa/r6suite.cjs run D24R|D24R6 SHA256 tag [subset] | verify id');

