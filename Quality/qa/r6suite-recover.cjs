'use strict';
// Seal only the completed receipts from a disconnected run. The original partial
// logs, process state and interrupted run stay untouched. No gameplay occurs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha,read,put}=require('../../GameChecker/core/model.cjs');
const j=path.join,root=path.resolve(__dirname,'../..'),folder=j(root,'Quality/evidence');
const id=process.argv[2];assert.match(id,/^R6-\d{14}-[0-9a-f]{8}-suite[a-zA-Z0-9_-]+$/);
const prior=j(folder,id),meta=read(j(prior,'progress.json'));
assert.equal(meta.id,id);assert.equal(meta.status,'running');assert.equal(path.dirname(meta.base),j(root,'.m9-work'));
assert.equal(fileSha(j(meta.base,'D24R/dist/river.html')),meta.hash);
const out=j(folder,id+'partial');
const copy=(src,dst)=>{fs.mkdirSync(path.dirname(dst),{recursive:true});fs.cpSync(src,dst,{recursive:true,errorOnExist:true,force:false})};
fs.mkdirSync(out);
copy(j(prior,'drivers'),j(out,'drivers'));
const done=meta.jobs.filter(job=>job.ended&&job.log);
for(const row of done)copy(j(prior,row.name+'.log'),j(out,row.name+'.log'));
for(const dir of ['Quality/evidence','GameChecker/reports'])for(const name of fs.readdirSync(j(meta.base,dir)).filter(n=>n.startsWith('R5-'))){
 const src=j(meta.base,dir,name);
 if(fs.existsSync(j(src,'run.json'))&&!read(j(src,'run.json')).ended)continue;
 copy(src,j(out,dir,name));
}
put(j(out,'config.json'),{...meta,id:path.basename(out),subset:'interrupted',status:'interrupted',jobs:done,progress:fileSha(j(prior,'progress.json'))});
require('./r6suite-report.cjs')(out,false);

