'use strict';
// Run each lane with an immutable page and the complete Checker environment.
// Preserve every exit status and crash log, including expected baseline failures.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {home,frozen}=require('../../GameChecker/portable/check.cjs');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const {env}=environment(),root=path.dirname(home),j=path.join;
const [lane,t,h,...wanted]=process.argv.slice(2);
const page='D24R68/dist/river.html',b='D24R6',prev='1d203ee1c013127ad042b0d89ab8ef0834b9924bd2f3e6f17e788ac653d106d8';
assert.match(t,/^R6-\d+-[a-f0-9]{8}(-[a-zA-Z0-9]+)?$/);
assert.equal(h,fileSha(j(root,page)));assert.ok(t.includes(h.slice(0,8)));
assert.equal(h,read(j(root,'D24R68/build.json')).hash);
assert.equal(prev,fileSha(j(root,'D24R6/dist/river.html')));
const tree=frozen();assert.equal(tree,'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const old='R6-20261229-1d203ee1',raw=old+'-blind';
const jobs={};
const add=(group,name,script,...args)=>(jobs[group]??=[]).push({name,script:script.includes('/')?script+'.cjs':'Quality/r68qa/r6'+script+'.cjs',args:args.map(String)});
add('old','hud-old','Quality/qa/r68hud',b,prev,old+'-hud-old');
add('old','hitch-old','Quality/qa/r68normal',b,prev,old+'-hitch-old','hitch');
add('smoke','hud-tail','Quality/qa/r68hud-tail','D24R68',h,t+'-hud-tail');
add('smoke','hud-new','Quality/qa/r68hud','D24R68',h,t+'-hud-new');
add('smoke','hitch','Quality/qa/r68normal','D24R68',h,t+'-hitch','hitch');
add('smoke','normal','Quality/qa/r68normal','D24R68',h,t+'-calibrate',31);
add('smoke','ab','D24R68/review/test',t+'-ab',h);
add('smoke','classic','D24R68/review/test',t+'-classic',h,'classic');
add('geometry','contact','contact',t+'-contact',h);
add('geometry','fire','fire',b,h,t+'-fire',page,3);
add('geometry','space','space',b,h,t+'-space');
for(const [name,session,player,n] of [['closeA',raw,'A',32],['closeB',raw,'B',5],['closeC',raw,'C',51],
 ['treeC','R6-20261229-61954103-blind','C',21],['mill1','R6-20261229-9893b331-long','D',15],['wolf1','R6-20261229-d534bc44-blind','C',18]]){
 add('replay',name,'retrace',t+'-'+name,h,session,player,n,'probe');
}
add('replay','feedback','-worlds',t);
add('orbit','camera','','camera','--target',b,'--id',t+'-camera','--repeat',3);
for(const n of ['move','move2','move3','space2','space3'])add('orbit',n,n.replace(/\d/,''),b,h,t+'-'+n);
add('orbit','orchard','space',b,h,t+'-orchard','orchard');
add('orbit','orbit2','orbit',b,h,t+'-orbit2');
add('action','actions','actions',b,t+'-actions',h);
add('action','actions23','actions',b,t+'-actions23',h,'.',2);
add('action','cover','chest',b,t+'-cover',h,'C14-(direct|cover)');
add('action','rates','rates',b,h,t+'-rates',page,3);
add('action','settings','settings',b,h,'final68',page);
add('action','params','params',h,t+'-params');
add('film','pair','film',t+'-pair','pair');
add('film','parity','parity',t+'-pair',t+'-ssim');
add('film','film','film',t+'-film','film');
add('film','actfilm','actions-film',t+'-actfilm',h);
add('film','ballistics','ballistics',page);
add('film','clear','suite-fire',h,'.m9-work/'+t+'/river.html','clear');
assert.ok(Object.hasOwn(jobs,lane));
const selected=jobs[lane].filter(x=>!wanted.length||wanted.includes(x.name));
assert.ok(selected.length&&(!wanted.length||selected.length===wanted.length));
const dir=j(root,'Quality/evidence',t+'-batch-'+lane+'-'+new Date().toISOString().replace(/\D/g,'').slice(8,17));fs.mkdirSync(dir);
console.log(path.basename(dir));
const rows=[];
const save=()=>fs.writeFileSync(j(dir,'progress.json'),JSON.stringify({driver:fileSha(__filename),tree,t,h,rows},null,2));
for(const row of selected){
 assert.equal(fileSha(j(root,page)),h);assert.equal(tree,frozen());
 if(row.name==='clear'){
  const dst=j(root,'.m9-work',t,'river.html');
  fs.mkdirSync(path.dirname(dst),{recursive:true});
  if(!fs.existsSync(dst))fs.copyFileSync(j(root,page),dst);
  assert.equal(fileSha(dst),h)
 }
 const log=j(dir,row.name+'.log'),fd=fs.openSync(log,'wx');
 row.sha=fileSha(j(root,row.script));row.start=new Date();rows.push(row);save();console.log(row.name,row.start);
 const p=cp.spawnSync(process.execPath,[row.script,...row.args],{env,cwd:root,windowsHide:true,stdio:['ignore',fd,fd],timeout:1000*60*25});
 fs.closeSync(fd);row.code=p.status;row.end=new Date();row.log=fileSha(log);
 if(p.error)row.error=p.error.message;
 console.log(row.name,row.code,row.end);save();
 if(row.code!==0)process.exitCode=1;
}

put(j(dir,'checks.json'),{driver:fileSha(__filename),tree,t,h,rows});
