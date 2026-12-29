'use strict';
// Replay a blind play without reading live browser profiles. Measure central
// image variation, nearest rendered surface and simulation state independently.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,sha,slug,read}=require('../../GameChecker/core/model.cjs');
const {parse}=require('../../GameChecker/core/play.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const [label,entry,phase='0',id='B']=process.argv.slice(2);
const out=path.join(root,'Quality/evidence',slug(label)),source=fs.readFileSync(entry,'utf8');
const {env,chromium}=environment();
const url='http://play.invalid/index.html';
const seam='/* SX QA SEAM */';
assert.equal(source.split(seam).length,2);
function drive(){
 let draw=false,t=Number(location.hash.slice(1));
 const render=renderer.render.bind(renderer);
 const cv=document.createElement('canvas');cv.width=80;cv.height=40;
 const c=cv.getContext('2d',{willReadFrequently:true});
 let m;
 renderer.render=(...args)=>{
  if(!draw)return;
  render(...args);
  c.drawImage(renderer.domElement,0,0,80,40);
  const colors=new Set(),pix=c.getImageData(12,8,56,24).data;
  let min=255,max=0;
  for(let i=0;i<pix.length;i+=4){
   colors.add((pix[i]>>3)*1024+(pix[i+1]>>3)*32+(pix[i+2]>>3));
   const l=(pix[i]+pix[i+1]+pix[i+2])/3;min=Math.min(min,l);max=Math.max(max,l);
  }
  const dir=camera.getWorldDirection(V()),hit=new T.Raycaster(camera.position,dir,camera.near,10).intersectObjects(scene.children,true);
  const intersects=[];
  for(const h of hit){
   let a=h.object,visible=true,names=[];
   while(a){if(!a.visible)visible=false;if(a.name)names.push(a.name);a=a.parent}
   if(!visible)continue;
   const p=h.object.userData.parts353?.find(p=>p.start<=h.faceIndex*3&&p.start+p.count>h.faceIndex*3);
   let bounds;
   if(p){
    const bbox=new T.Box3(),g=h.object.geometry;
    for(let i=p.start;i<p.start+p.count;i++)bbox.expandByPoint(V().fromBufferAttribute(g.attributes.position,g.index.getX(i)).applyMatrix4(h.object.matrixWorld));
    bounds=[bbox.min,bbox.max];
   }
   intersects.push({d:h.distance,hit:h.point,names,bounds,uuidIndex:h.object.id});
   if(intersects.length>=3)break;
  }
  m={pouch:goodsMeshesSX?.rolls.parent.visible,colors:colors.size,range:max-min,intersects,dir,cam:camera.position.clone(),near:camera.near};
 };
 sxMute=true;
 window.sim=(ms,shot)=>{
  const from=Math.floor(t/16),end=Math.floor((t+=ms)/16);
  m=null;
  for(let i=from+1;i<=end;i++){
   draw=shot&&(i===end||ms>=3000);frameSX(1000+16*i)
  }
  draw=false;
  const p=sx.player;
  return {tick:sx.tick,x:p.x,z:p.z,yaw:p.view,pitch:p.pitch,hp:p.hp,energy:p.energy,stance:p.stance,hero:hero.visible,
    focus:sxFocus,cmd:$('#sxCmd').textContent,tip:$('#sxTip').textContent,listen:$('#sxListen').textContent,
    road:sx.bag.road,page:sxPage,m};
 };
}
async function run(browser){
 const folder=path.join(home,'reports/QY-blind',id),file=path.join(folder,'result.json'),tape=read(file);
 assert.ok(tape.empty&&!tape.errors.length);
 const ctx=await browser.newContext({viewport:tape.viewport,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html;charset=utf-8',body:source.replace(seam,()=>';('+drive.toString()+')();')}):r.abort());
  await p.goto(url+'#'+Number(phase));
  assert.ok(await p.evaluate(()=>!localStorage.length&&!sessionStorage.length));
  const at=id==='A'?[16,17,18,23,24,30,31,32,34,36]:[5,15,16,17,18,19,34,35,36];
  const log=[];
  await p.evaluate(n=>sim(n,false),tape.warmup);
  for(const row of tape.rows.slice(1,at.at(-1)+1)){
   assert.deepEqual(parse(row.input),row.ops);assert.equal(fileSha(path.join(folder,row.file)),row.digest);
   for(const [i,op] of row.ops.entries()){
    if(op.x!==undefined)await p.mouse.click(op.x,op.y);
    for(const k of op.keys||[])await p.keyboard.down(k);
    const shot=at.includes(row.seq)&&i===row.ops.length-1;
    const s=await p.evaluate(a=>sim(...a),[op.ms,shot]);
    for(const k of [...op.keys||[]].reverse())await p.keyboard.up(k);
    const rec={seq:row.seq,i,...s};
    if(shot){
     const image=id+'-'+row.seq+'.jpg';
     const data=await p.screenshot({type:'jpeg',quality:82,path:path.join(out,image)});
     Object.assign(rec,{image,sha:sha(data),same:sha(data)===row.digest});
     console.log(image,s.tick,s.road,s.page,s.m?.colors,s.m?.intersects[0]?.d,s.x.toFixed(3),s.z.toFixed(3),s.energy.toFixed(1),rec.same);
    }
    log.push(rec)
   }
  }
  assert.deepEqual(errors,[]);
  const data={sha256:sha(source),driver:fileSha(__filename),phase:Number(phase),id,reference:fileSha(file),log,errors,checks:[]};
  const frame=n=>log.filter(t=>t.seq===n).at(-1);
  if(id==='B'){
   for(const seq of [16,17,19,35,36]){
    const r=frame(seq);
    data.checks.push({id:'B'+seq,ok:!!(r.m&&r.m.colors>=12&&r.m.range>30&&(seq===16||r.road)),colors:r.m?.colors,range:r.m?.range});
   }
   data.checks.push({id:'restore',ok:!!(frame(34).page&&frame(35).road&&!frame(35).page&&frame(17).x===frame(35).x&&frame(17).z===frame(35).z)});
  }
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(data,null,1));
  if(data.checks.some(x=>!x.ok))process.exitCode=1;
 }finally{await ctx.close()}
}
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{await run(browser)}finally{await browser.close()}
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
