'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {env}=require('../../GameChecker/core/run.cjs').environment(),{fileSha}=require('../../GameChecker/core/model.cjs');
const {bind,folder}=require('./r6.cjs');
const [input,output]=process.argv.slice(2),dir=folder(input),out=folder(output);fs.mkdirSync(out);
const {cases,complete}=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));assert.ok(complete);
const result=[];
for(const probe of cases.filter(q=>q.diagnostic&&q.name.endsWith('-probe'))){
 const target=probe.name.split('-')[0],clean=cases.find(c=>c.name===target+'-plain');
 assert.equal(bind(target),clean.hash);assert.equal(clean.hash,probe.hash);
 assert.ok(probe.worldEqual);
 for(const tag of Object.keys(clean.images)){
  const args=[clean,probe].flatMap(v=>{
   const f=path.join(dir,v.name+'-'+tag+'.jpg');assert.equal(fileSha(f),v.images[tag]);return ['-i',f]
  });
  const r=spawnSync(env.FFMPEG_PATH||'ffmpeg',['-nostdin','-hide_banner',...args,'-filter_complex','ssim','-f','null','-'],{env,windowsHide:true});
  if(r.status!==0)throw Error(r.stderr?.toString());const line=r.stderr.toString().match(/All:([\d.]+)/);
  assert.ok(line);
  result.push({target,tag,hash:clean.hash,world:probe.worldEqual,byteEqual:clean.images[tag]===probe.images[tag],ssim:+line[1]})
 }
}
assert.equal(result.length,14);
fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(result,null,1));console.log(result.map(i=>[i.target,i.tag,i.ssim]));
