'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {open,session,fileFor}=require('./harness.cjs');
const {home,root,save,read,digest,hash,check,rules}=require('./integrity.cjs');
const modules={explore:'experiments/explore.cjs',video:'experiments/video.cjs',spatial:'spatial/index.cjs',kinetics:'kinetics/index.cjs'};
const outpath=(tag)=>{if(!/^[\w-]+$/.test(tag))throw Error('bad label');return tag.startsWith('dev-')?path.resolve(root,'.m9-work/gc2-'+tag):path.join(home,'results',tag)};
async function run(b,target,dir,names){
 const file=fileFor(target),summary={hash:digest(file),modules:{},errors:[]};
 fs.mkdirSync(dir);
 for(const key of names){
  const out=path.join(dir,key);fs.mkdirSync(out);console.log(path.basename(dir),key,new Date().toISOString());
  try{
   const m=require(path.join(home,modules[key])),rep=await session(b,file,m.probe,async page=>{
    const data=await m.collect(page,out);
    const packed=zlib.gzipSync(Buffer.from(JSON.stringify(data)));fs.writeFileSync(path.join(out,'samples.json.gz'),packed);
    const flags=m.analyse(data),decisions=(data.samples||[]).map((v,i)=>({i,...m.classify(v)}));
    const replay=m.replay?await m.replay(page,data,out):[];
    const info={entries:decisions.length,flags,decisions,replay};
    save(path.join(out,'review.json'),info);
    const tally=array=>array.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{});
    return {observations:hash(packed),coverage:data.coverage||data.stats||{},entries:decisions.length,flags:tally(flags.map(f=>f.rule)),alerts:tally(decisions.filter(r=>r.flag).map(v=>data.samples[v.i].kind)),replays:replay.length}
   },m.options||{});
   summary.modules[key]=rep;console.log(JSON.stringify(rep.data).slice(0,1100))
  }catch(e){summary.errors.push({key,message:e.stack});console.error(key,e.stack.slice(0,1100))}
 }
 save(path.join(dir,'run.json'),summary);
 if(summary.errors.length)process.exitCode=1;return summary;
}
async function main(){
 const [tag,...names]=process.argv.slice(2);if(!tag.startsWith('dev-'))throw Error('Use trial harness with dev- labels only');
 const b=await open();try{await run(b,'D24R69',outpath(tag),names)}finally{await b.close()}
}
if(require.main===module)main().catch(e=>{console.error(e.stack);process.exitCode=2});
module.exports={outpath,run,modules};

