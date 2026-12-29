'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {fileSha,sha,read,put}=require('../../GameChecker/core/model.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const root=path.dirname(home),j=path.join,e=j(root,'Quality/evidence');
const [hash,privatePage]=process.argv.slice(2);
const page=privatePage?fs.realpathSync(path.resolve(root,privatePage)):j(root,'D24R68/dist/river.html');
if(privatePage)assert.ok(page.startsWith(fs.realpathSync(j(root,'.m9-work'))+path.sep)&&path.basename(page)==='river.html');
assert.match(hash,/^[a-f0-9]{64}$/);assert.equal(frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const {env}=environment(),out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteParity');
const dir=fs.mkdtempSync(j(root,'.m9-work','p6')),stage=j(dir,'D24TPS'),src=j(root,'D24TPS'),track=j(dir,'D24-track/r6-river');
fs.mkdirSync(out);console.log(out);assert.equal(fileSha(page),hash);
for(const folder of ['M71','motion'])fs.cpSync(j(src,folder),j(stage,folder),{recursive:true});
for(const folder of ['motion'])if(fs.existsSync(j(root,'D24W',folder)))fs.cpSync(j(root,'D24W',folder),j(stage,folder),{recursive:true});
fs.mkdirSync(j(stage,'qa'));fs.mkdirSync(j(stage,'dist'));fs.copyFileSync(page,j(stage,'dist/river.html'));
const py=fs.readFileSync(j(src,'qa/protect.py'),'utf8').replace('"tps.banks.chapter"','"r68.banks.chapter"').replace('prefix="animwar.shuangxi.d24.tps."','prefix="animwar.shuangxi.d24.r68."');
fs.writeFileSync(j(stage,'qa/protect.py'),py);
function run(cwd,tool,args,name){
 const r=cp.spawnSync(tool,args,{cwd,env,windowsHide:true,encoding:'utf8'});
 if(r.error)throw r.error;
 const log=r.stdout+r.stderr;fs.writeFileSync(j(out,name+'.log'),log);
 console.log(log.slice(0,1350));return r.status;
}
const result=run(stage,'py',['-3','-B','-X','utf8','qa/protect.py','river','--label','r6','--only','parity'],'run');
const evidence=j(stage,'evidence/protection/r6-river');fs.cpSync(evidence,j(out,'raw'),{recursive:true});
const summary=read(j(evidence,'summary.json'));assert.equal(summary.sha256,hash);
if(result){
 const parity=fs.readFileSync(j(track,'tests/parity.cjs'),'utf8');
 const diagnostic=parity.replace("'expected target '+expected","'expected target '+expected+' '+JSON.stringify({hit,hp:guard.hp,preview,eye:camera.position.toArray(),muzzle:muzzleSX().toArray()})");
 assert.notEqual(diagnostic,parity);fs.writeFileSync(j(track,'tests/diagnostic.cjs'),diagnostic);
 run(track,'node',['tests/diagnostic.cjs'],'diagnostic');
}else fs.copyFileSync(j(track,'reports/parity.json'),j(out,'parity.json'));
put(j(out,'checks.json'),{result,summary,driver:fileSha(__filename),tree:frozen(),binding:sha(py),...inputPolicy});
process.exitCode=result;

