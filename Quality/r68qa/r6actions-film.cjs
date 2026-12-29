'use strict';
// Compare the first window traversal and the slope look with the exact action sequences.
// Captures game screenshots on a 32 ms page clock grid; timestamps in the source index.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const d=require('../../GameChecker/adapters/animwar-r68/driver.cjs');
const {bind,folder}=require('./r6.cjs');
const {cases,preparation}=require('./r6actions.cjs');
const clips=[['C12-slope',1696,3648],['C13-side',0,2336]];
async function main(){
 const [id,sha]=process.argv.slice(2);
 if(id==='--help')return console.log('node Quality/qa/r6actions-film.cjs R6-<time>-<sha>-<label> <full-B-sha256>');
 assert.match(sha,/^[0-9a-f]{64}$/);Object.assign(process.env,d.env);
 const A=bind('D24R'),B=bind('D24R6',sha);
 const dir=folder(id),f=n=>path.join(dir,n),put=(n,o)=>fs.writeFileSync(f(n),JSON.stringify(o,null,1),{flag:'wx'});
 const config={A,B,clips,driver:fileSha(__filename),actions:fileSha(require.resolve('./r6actions.cjs')),
  rate:'32ms screenshot / 128ms encoded = 0.25x',view:[1090,565],pointer:'GameChecker virtual',source:'diagnostic copies, normal controls after initial placements'};
 fs.mkdirSync(dir);put('config.json',config);
 const browser=await d.launch(),log={};
 try{
  for(const target of ['D24R','D24R6']){
   const {prepare}=preparation(target),slot=target==='D24R'?'A':'B';
   for(const [name,start,end] of clips){
    const [,fixture,act]=cases.find(c=>c[0]===name);
    const src=prepare(name,fixture),s=await d.open(browser,src,'story',[1090,565]);
    assert.equal(src.source,slot==='A'?A:B);
    try{
     let t=0;
     const segment=(log[name]??={})[slot]={fixture,source:src.source,diagnostic:src.hash,images:[],errors:s.errors};
     const sample=async()=>{
      if(t<start||t>end||t%32!==0)return;
      const file=name+'-'+slot+'-'+String(segment.images.length).padStart(4,'0')+'.jpg';
      const frame=await s.page.evaluate(()=>window.r6Read.frames.at(-1));
      const image=await s.snap(f(file));
      segment.images.push({t,file,frame:frame.i,tick:frame.tick,input:frame.input,clock:frame.t,
        angles:[frame.yaw,frame.dip],view:frame.view,fov:frame.fov,length:frame.dist,source:frame.source,
        bytes:image.byteLength,sha256:fileSha(f(file))});
     };
     const wait=async ms=>{
      assert.equal(ms%16,0);
      for(let n=0;n<ms&&t<end;n+=16){await s.wait(16);t+=16;await sample()}
      if(t>=end)throw end
     };
     const r={
      mark:async()=>{},wait,
      tap:async(k,ms)=>{await s.key.press(k);await wait(ms)},
      hold:async(k,ms)=>{await s.key.down(k);await wait(ms);await s.key.up(k);await wait(48)},
      look:async(dx,dy,n)=>{for(let i=0;i<n;i++){
        await s.move(Math.round(dx*(i+1)/n)-Math.round(dx*i/n),Math.round(dy*(i+1)/n)-Math.round(dy*i/n));await wait(16)
      }},
      aim:async(ms,fire=false)=>{assert.ok(!fire);await s.mouse.down({button:'right'});await wait(ms);await s.mouse.up({button:'right'});await wait(48)}
     };
     await sample();try{await act(r)}catch(err){if(err!==end)throw err}
     const data=await s.read();
     segment.events=data.events;segment.ticks=data.ticks.length;segment.frames=data.frames.length;
     assert.equal(t,end);assert.equal(segment.images.length,1+(end-start)/32);
     assert.deepEqual(s.errors,[]);console.log(name,slot,segment.images.length);
     put(name+'-'+slot+'.json',segment)
    }finally{await s.ctx.close()}
   }
  }
 }finally{await browser.close()}
 const font=path.join(process.env.WINDIR,'Fonts/arial.ttf').replaceAll('\\','/').replace(':','\\:');
 for(const [name] of clips){
  const {A:a,B:b}=log[name];assert.deepEqual(a.images.map(f=>f.t),b.images.map(f=>f.t));
  const ops=events=>events.map(({type,code,dx,dy,down})=>[type,code,dx,dy,down]);
  assert.deepEqual(ops(a.events),ops(b.events),'input mismatch');
  const text=(x,caption)=>"drawtext=fontfile='"+font+"':fontcolor=0xf8eabd:fontsize=25:y=12:x="+x+":text='"+caption+"'";
  const filter='[0:v][1:v]hstack,pad=2180:614:0:48:color=0x142c28,'+text(25,'A   /   R')+','+text(1115,'B   /   R6')+','+text(1880,name+'    0.25x');
  const inputs=['A','B'].flatMap(slot=>['-framerate','125/16','-start_number','0','-i',name+'-'+slot+'-%04d.jpg']);
  const result=spawnSync(d.env.FFMPEG_PATH,['-nostdin','-v','error','-n',...inputs,'-filter_complex',filter,
    '-an','-c:v','libx264','-threads','2','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',name+'.mp4'],
    {env:d.env,cwd:dir,windowsHide:true,encoding:'utf8'});
  if(result.status!==0)throw result.error||Error(result.stderr);
  console.log(name,fileSha(f(name+'.mp4')))
 }
 const files=Object.fromEntries(fs.readdirSync(dir).map(n=>[n,fileSha(f(n))]));
 put('manifest.json',{...config,files,complete:true});
}
main().catch(e=>{console.error(e);process.exitCode=2});
