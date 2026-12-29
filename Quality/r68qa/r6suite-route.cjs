'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {fileSha,sha,read,put}=require('../../GameChecker/core/model.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const root=path.dirname(home),j=path.join,e=j(root,'Quality/evidence');
const [id,hash,privatePage]=process.argv.slice(2);
const page=privatePage?fs.realpathSync(path.resolve(root,privatePage)):j(root,'D24R68/dist/river.html');
if(privatePage)assert.ok(page.startsWith(fs.realpathSync(j(root,'.m9-work'))+path.sep)&&path.basename(page)==='river.html');
assert.match(id,/^R6-\d{14}-[a-f0-9]{8}-suite[A-Za-z0-9_-]+$/);
assert.match(hash,/^[a-f0-9]{64}$/);assert.equal(frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const route=j(e,id,'guard-route/routes.cjs'),source=fs.readFileSync(route,'utf8');
const src=source.slice(source.indexOf('function drive()'),source.indexOf('(async()=>{'));
function mount(){
 const input=moveSX,blocked=bodyBlockedSX;
 window.historyR6=[];let step;
 moveSX=function(p,dx,dz){
  if(sx.tick<1080||sx.tick>1430)return input(...arguments);
  const row=step={tick:sx.tick,x:p.x,z:p.z,body:p.yaw,view:p.view,dx,dz,keys:[...sxKeys],job:m6Job?.id,blocks:[]};
  window.historyR6.push(row);
  const result=input(...arguments);
  row.xFinal=p.x;row.zFinal=p.z;step=null;return result;
 };
 bodyBlockedSX=function(){
   const v=blocked(...arguments);
   if(v&&step)step.blocks.push({x:arguments[1],z:arguments[2],id:v.id||'edge'});
   return v;
 };
}
const fixture=src.replace("['orchard','west','coat','window','ditch']","['window']");
assert.notEqual(fixture,src);
const out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteTrace');
fs.mkdirSync(out);
withWorkspace(home,j(root,'.m9-work'),async()=>{
 const {env,chromium}=environment(),url='http://routes.test/';
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 const records={},errors=[];
 try{
  for(const [name,digest] of [['D24R','9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe'],['D24R6',hash]]){
   const html=fs.readFileSync(name==='D24R6'?page:j(root,name,'dist/river.html'),'utf8');
   assert.equal(sha(html),digest);
   const body=html.replace('/* SX QA SEAM */',()=>';('+mount.toString()+')();window.driveR6='+fixture+';');
   const p=await b.newPage({serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({body,contentType:'text/html; charset=utf-8'}):r.abort());
   await p.goto(url);records[name]={digest,body:sha(body),...await p.evaluate(()=>({route:window.driveR6(),log:window.historyR6}))};
   await p.context().close();
  }
 }finally{await b.close()}
 assert.deepEqual(errors,[]);
 const a=records.D24R.log,beta=records.D24R6.log;
 const i=a.findIndex((z,k)=>Math.abs(z.xFinal-beta[k]?.xFinal)+Math.abs(z.zFinal-beta[k]?.zFinal)>.000001);
 const first=i===-1?null:{A:a.slice(i-3,i+2),B:beta.slice(i-3,i+2)};
 const v=read(j(e,id,'guard-route/reference.json')).routes.data[3];
 const summary={route:fileSha(route),driver:fileSha(__filename),tree:frozen(),...inputPolicy,errors,first,
    observed:records.D24R6.route[0].path,expected:v.path};
 put(j(out,'raw.json'),records);put(j(out,'checks.json'),summary);console.log(out,JSON.stringify(summary));
},{isolateTemp:true}).catch(e=>{console.error(e.stack);process.exitCode=2});

