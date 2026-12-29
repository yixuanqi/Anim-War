'use strict';
// Source pages are always loaded unmodified. Comparing the same events on
// diagnostic copies is a separate pass. Save keys stay inside fresh contexts.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawnSync}=require('child_process');
const {fileSha,sha}=require('../../GameChecker/core/model.cjs'),d=require('../../GameChecker/adapters/animwar-r68/driver.cjs'),{bind,folder}=require('./r6.cjs');
const [id,mode='film']=process.argv.slice(2),dir=folder(id);fs.mkdirSync(dir);
const fn=x=>path.join(dir,x),log={mode,id,test:fileSha(__filename),cases:[],created:new Date(),complete:false};
const save=()=>fs.writeFileSync(fn('manifest.json'),JSON.stringify(log,null,1));save();
async function pair(browser){
 for(const target of ['D24R','D24R6']){
  const hash=bind(target),entry=d.prepare(target),prefix=target==='D24R'?'tps':'r68';
  for(const clean of [true,false]){
   const name=target+(clean?'-plain':'-probe'),s=await d.open(browser,entry,'story',[1280,720],clean);
   const images={},events=[];
   try{
    const snap=async key=>{const file=name+'-'+key+'.jpg';await s.snap(fn(file));images[key]=fileSha(fn(file))};
    const wait=async ms=>{events.push({wait:ms});await s.wait(ms)};
    const look=async (dx,n)=>{events.push({dx,n});for(let i=0;i<n;i++){await s.move(dx);await s.wait(16)}};
    const tap=async key=>{events.push({tap:key});await s.key.press(key)};
    const hold=async (key,ms)=>{events.push({key,ms});await s.key.down(key);await s.wait(ms);await s.key.up(key)};
    await snap('wake');await look(8,44);await snap('side');await look(-8,44);await tap('z');await wait(1152);await snap('stand');
    await look(8,88);await snap('front');await wait(1536);await look(-8,88);await hold('w',1170);await snap('walk');
    await tap('x');await wait(400);await snap('aim');await tap('m');await wait(144);await tap('m');await wait(256);await tap('Space');await wait(800);await tap('x');await wait(688);
    await snap('release');await tap('m');await wait(112);
    const result=await s.page.evaluate(prefix=>{
     const key='animwar.shuangxi.d24.'+prefix+'.banks.chapter.D',slot=localStorage.getItem(key);
     if(slot===null)return {error:'no save',keys:Object.keys(localStorage)};
     const {run24,...world}=JSON.parse(localStorage.getItem(key+'.'+slot));
     return {world,keys:Object.keys(localStorage)}
    },prefix);
    assert.ok(result.world,name+' missing save '+JSON.stringify(result.keys));
    assert.ok(result.keys.every(x=>x.startsWith('animwar.shuangxi.d24.'+prefix+'.')));
    assert.deepEqual(s.errors,[]);
    fs.writeFileSync(fn(name+'.json'),JSON.stringify({events,images,...result}));
    const row={name,hash,diagnostic:clean?null:entry.hash,images,world:sha(JSON.stringify(result.world)),tick:result.world.tick,position:result.world.player};
    if(!clean){
     const prior=log.cases.at(-1);
     row.worldEqual=prior.world===row.world;row.byteEqual=Object.keys(images).filter(k=>images[k]===prior.images[k]);
     if(!row.worldEqual||row.byteEqual.length!==Object.keys(images).length)process.exitCode=1
    }
    log.cases.push(row);save();console.log(name,row.tick,row.worldEqual,row.byteEqual)
   }finally{await s.ctx.close()}
  }
 }
}
async function film(browser){
 for(const [tag,scene] of [['C03','board'],['C05','yard']]){
  const inputs=[],files=[];
  for(const target of ['D24R','D24R6']){
   const hash=bind(target),entry=d.prepare(target,true),s=await d.open(browser,entry,scene,[1090,565],true);
   const folder=fs.mkdtempSync(path.join(d.tmp||path.join(d.root,'.m9-work'),'r6film-'));
   try{
    for(let i=0;i<=120;i++){
     if(i>0){if(i<=88)await s.move(8);await s.wait(16)}
     const f=path.join(folder,('000'+i).slice(-3)+'.jpg');
     await s.snap(f);inputs.push({target,tag,i,dx:i>0&&i<=88?8:0,ms:i*16,sha:fileSha(f)});
     if([0,32,33,44,52,53,72,73,74,88,120].includes(i))fs.copyFileSync(f,fn(tag+'-'+target+'-'+i+'.jpg'))
    }
    assert.deepEqual(s.errors,[]);
    files.push({folder,hash,shell:entry.source})
   }finally{await s.ctx.close()}
  }
  const out=fn(tag+'-quarter.mp4');
  const proc=spawnSync(d.env.FFMPEG_PATH||'ffmpeg',['-v','error',...files.flatMap(o=>['-framerate','125/8','-i',path.join(o.folder,'%03d.jpg')]),'-filter_complex','[0:v][1:v]hstack=inputs=2,pad=ceil(iw/2)*2:ceil(ih/2)*2','-threads','2','-pix_fmt','yuv420p','-c:v','libx264','-crf','18','-movflags','+faststart',out],{env:d.env,windowsHide:true});
  if(proc.status)throw Error(proc.stderr.toString());assert.ok(fs.statSync(out).size>10000);
  fs.appendFileSync(fn('inputs.jsonl'),inputs.map(x=>JSON.stringify(x)+'\n').join(''));
  log.cases.push({tag,hash:fileSha(out),files,frames:121,speed:0.25});save();console.log(tag,fs.statSync(out).size)
 }
}
d.launch().then(async browser=>{try{await (mode==='pair'?pair:film)(browser);log.complete=true;save()}finally{await browser.close()}})
