'use strict';
// Complement the frozen rig checks with actual WebGL frames from the existing
// W laboratory camera. Observe the actors, never write guard state or pose.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {fileSha,slug,sha}=require('../../GameChecker/core/model.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {env,chromium}=environment(),root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const dir=path.resolve(__dirname,'../evidence',slug(process.argv[2]));
const lab=path.join(root,'D24W/review/watch.js'),watch=fs.readFileSync(lab,'utf8');
const runs=[['TPS','D24TPS/dist/river.html'],['W','Quality/evidence/Q0-wolf/river.html'],['R','D24R/dist/river.html']];
const meta={lab:fileSha(lab),driver:fileSha(__filename),clips:[]};
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
function reel(temp,dst){
 const result=spawnSync(env.FFMPEG_PATH,['-loglevel','error','-framerate','24','-i',path.join(temp,'f%d.jpg'),'-an','-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',dst],{encoding:'utf8',windowsHide:true});
 assert.equal(result.status,0,result.stderr);return fileSha(dst);
}
async function shot(browser,temp,[id,relative],clip,start,frames){
 const file=path.join(root,relative),src=fs.readFileSync(file,'utf8'),errors=[];
 const script=once(once(watch,'const app=window.frameElement,clip=app.dataset.scene;', 
  "const app=document.createElement('div'),clip='"+clip+"';app.dataset.pause='1';app.dataset.start='"+start+"';"),
  "app.dispatchEvent(new Event('progress'))",
  "window.observed=[frame,sx.tick,renderer.domElement.toDataURL('image/jpeg',.925),sx.units.find(e=>e.id==='guard').mode]");
 const html=once(once(src,'bindSX();panelSX','panelSX'),'/* SX QA SEAM */',script+'\nif(watchWolves())return;');
 const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:848,height:480}}),page=await ctx.newPage();
 const folder=path.join(temp,id+clip);fs.mkdirSync(folder);
 const tag=id+'-'+clip;
 const rows=[];
 try{
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html;charset=utf-8',body:html}):r.abort());
  await page.goto('http://observation.invalid/');
  for(let i=0;i<frames;i++){
   if(i%100===0)requireSpace(home);
   const [frame,tick,url,mode]=await page.evaluate(advance=>{if(advance)window.reviewControl('step');return window.observed},i>0);
   assert.equal(frame,start+i);assert.ok(url.startsWith('data:image/jpeg;base64,'));
   const data=Buffer.from(url.split(',')[1],'base64');
   assert.ok(data.length>8000);
   fs.writeFileSync(path.join(folder,'f'+i+'.jpg'),data);
   if(i===0||i===50||i===115||i===frames-1)fs.writeFileSync(path.join(dir,tag+'-'+i+'.jpg'),data);
   rows.push([frame,tick,mode,sha(data)]);
  }
  assert.deepEqual(errors,[]);
  const hash=reel(folder,path.join(dir,tag+'.mp4'));
  meta.clips.push({id,clip,start,frames,sha256:fileSha(file),videoSha:hash,rows,errors});
  console.log(tag,frames,rows.filter((x,i)=>!i||x[2]!==rows[i-1][2]).map(x=>x.slice(0,3)));
 }finally{await ctx.close()}
}
requireSpace(home);fs.mkdirSync(dir);
withWorkspace(home,path.join(root,'.m9-work'),async temp=>{
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  for(const run of runs){
   await shot(browser,temp,run,'alert',0,158);
   await shot(browser,temp,run,'patrol',90,230);
  }
  for(const scene of ['alert','patrol']){
   const [t,w,r]=meta.clips.filter(c=>c.clip===scene);
   meta[scene]={total:r.frames,unchanged:r.rows.filter((a,i)=>a[3]===w.rows[i][3]).length,
    sameModes:r.rows.filter((a,i)=>a[2]===w.rows[i][2]&&a[1]===w.rows[i][1]).length};
   console.log(scene,meta[scene]);assert.equal(meta[scene].sameModes,r.frames);
  }
  fs.writeFileSync(path.join(dir,'clips.json'),JSON.stringify(meta,null,1));
 }finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
