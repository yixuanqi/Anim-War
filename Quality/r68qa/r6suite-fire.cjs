'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {fileSha,sha,read,put}=require('../../GameChecker/core/model.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const root=path.dirname(home),j=path.join,e=j(root,'Quality/evidence');
const [hash,privatePage]=process.argv.slice(2);
const page=privatePage?fs.realpathSync(path.resolve(root,privatePage)):j(root,hash.startsWith('9a92351729e596f2')?'D24R/dist/river.html':'D24R68/dist/river.html');
if(privatePage)assert.ok(page.startsWith(fs.realpathSync(j(root,'.m9-work'))+path.sep)&&path.basename(page)==='river.html');
assert.match(hash,/^[a-f0-9]{64}$/);assert.equal(frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const {env,chromium}=environment(),out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteFire');
const {inspect}=require('../../GameChecker/adapters/animwar/suites.cjs');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const wall=require('../../GameChecker/adapters/animwar-m2/wall.cjs'),driver=require('../../GameChecker/adapters/animwar-m2/driver.cjs');
const source=fs.readFileSync(page,'utf8');assert.equal(sha(source),hash);fs.mkdirSync(out);console.log(out);
const rows=[];
function log(row){
 rows.push(row);assert.deepEqual(row.errors,[]);const failed=row.checks.filter(c=>!c.ok);
 console.log(row.suite,row.checks.length-failed.length+'/'+row.checks.length,JSON.stringify(failed).slice(0,750));
 if(failed.length)process.exitCode=1;
 if(row.suite==='clear')put(j(out,'checks.json'),{sha256:hash,driver:fileSha(__filename),tree:frozen(),...inputPolicy,rows});
}
withWorkspace(home,j(root,'.m9-work'),async cwd=>{
 for(const n of ['qa','motion'])fs.cpSync(j(root,'D24TPS',n),j(cwd,n),{recursive:true});
 fs.mkdirSync(j(cwd,'dist'));fs.writeFileSync(j(cwd,'dist/river.html'),source);
 if(process.argv[4]!=='clear')for(const [suite,name,file,args] of [['feedback','tps-feedback','tps/gc-feedback',['gc-feedback']],['layers','layers','banks/layers',[]]]){
   const r=cp.spawnSync(process.execPath,['qa/'+name+'.cjs',...args],{cwd,env,windowsHide:true,encoding:'utf8'});
   fs.writeFileSync(j(out,suite+'.log'),r.stdout+r.stderr);if(r.error)throw r.error;
   const row={suite,version:'TPS',sha256:hash,exitCode:r.status,errors:[],checks:[]};
   const data=read(j(cwd,'evidence/'+file+'.json'));inspect(row,data);put(j(out,suite+'.json'),data);log(row);
 }
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const scene=wall.scenes().find(x=>x.group==='clear'),base=await driver.play(b,source,scene,null),frames=await driver.play(b,source,scene,wall.read);
  const stream=driver.watch(scene,wall,base,frames[0]),observations=frames.slice(1).map((f,i)=>stream.sample(f,i+1));
  put(j(out,'clear.json'),{scene,observations});
  log({suite:'clear',sha256:hash,errors:[],checks:stream.finish()});
 }finally{await b.close()}
},{isolateTemp:true}).catch(e=>{console.error(e.stack);process.exitCode=2});



