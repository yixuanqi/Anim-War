'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {host,scene}=require('./session.cjs');
const {sha,fileSha,slug}=require('../../core/model.cjs');
const {put}=require('../../core/play.cjs');
const {spawnSync}=require('node:child_process');
const driver=()=>sha([__filename,require.resolve('./scenes.cjs'),require.resolve('./session.cjs')].map(fileSha).join('\n'));
async function title(srv,page,start,save){
  // Pause to let the game save, then load a byte-identical uninstrumented release.
  await page.keyboard.press('m');
  await page.clock.runFor(96);
  const key='animwar.shuangxi.d24.tps.banks.chapter.D';
  const tick=await page.evaluate(k=>JSON.parse(localStorage.getItem(k+'.'+localStorage.getItem(k)))?.tick,key);
  assert.equal(tick,start.tick,'没有保存到岔路');
  const url='http://play.invalid/release.html';
  await page.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:srv.source}));
  const response=await page.goto(url);
  assert.equal(sha(await response.body()),srv.digest);
  await page.clock.runFor(192);
  const panel=()=>page.locator('#sxPage').innerText();
  const menu=await panel();
  assert.ok(await page.locator('[data-page=load]').isVisible());
  if(save)await page.screenshot({path:path.join(srv.out,'title.jpg'),quality:86});
  await page.keyboard.press('Enter');
  await page.clock.runFor(300);
  assert.ok(await page.locator('#sxCmd').isVisible(),'读档后未看到指令 '+(await panel()).slice(0,60));
  const cmd=await page.locator('#sxCmd').innerText();
  await page.keyboard.press('f');await page.clock.runFor(100);
  const outcome=await panel();
  if(save)await page.screenshot({path:path.join(srv.out,'outcome.jpg'),quality:86});
  await page.keyboard.press('m');await page.clock.runFor(100);
  return {tick,menu,cmd,outcome,resumed:await page.locator('#sxCmd').isVisible(),sha256:srv.digest};
}
async function collect(srv,clips=true){
  const shots={},trials=[],started=new Date().toISOString();
  for(let round=1;round<=3;round++){
    for(const name of ['early','late','wet','dry','back']){
      srv.space();
      const trial=await scene(srv,name,async({page,start,tape,action})=>{
        const steps=[],take=async tag=>{const s=await action(tag);steps.push({tag,s});return s};
        if(['early','late'].includes(name))await take('walk');
        if(['wet','dry'].includes(name))await take('still');
        if(name==='back'){await take('inspect');await take('return')}
        return {round,name,start,steps,tapeSha:sha(JSON.stringify(tape)),tape:round===1?tape:undefined};
      });
      trials.push(trial);
    }
    for(const name of ['late','back']){
      const t=await scene(srv,name,async({page,start,tape,action})=>{
        if(name==='back')return {name:'label',round,release:await title(srv,page,start,round===1)};
        return {name:'alternative',round,start,steps:[{tag:'inspect',s:await action('inspect')},{tag:'ford',s:await action('ford')}]};
      });
      trials.push(t);
    }
    console.log('独立上下文',round,'/ 3');
  }
  for(const file of ['title.jpg','outcome.jpg'])shots[file]=fileSha(path.join(srv.out,file));
  const media=[];
  if(clips)for(const name of ['early','late','wet','dry']){
    await scene(srv,name,async({page,start,state})=>{
      const walking=['early','late'].includes(name);
      const frames=[],ms=walking?7000:6000;
      const folder=path.join(srv.scratch,name);fs.mkdirSync(folder);
      if(walking)await page.keyboard.down('w');
      for(let i=0;i<=ms/100;i++){
        if(i)await page.clock.runFor(100);
        const s=await state();
        await page.screenshot({path:path.join(folder,String(i).padStart(3,'0')+'.jpg'),quality:85});
        frames.push([s.tick,s.x,s.z,s.energy,s.layer,s.inWater,s.hint,s.status]);
      }
      if(walking)await page.keyboard.up('w');
      const video=name+'.mp4',target=path.join(srv.out,video);
      const result=spawnSync(srv.env.FFMPEG_PATH,['-v','error','-framerate','10','-i',path.join(folder,'%03d.jpg'),'-an',
        '-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-crf','21','-movflags','+faststart',target],{encoding:'utf8',windowsHide:true});
      assert.equal(result.status,0,result.stderr||'ffmpeg unavailable');
      media.push({name,video,ms,frames,digest:fileSha(target),input:walking?'W':'wait'});
      console.log(name,frames.length,frames.at(-1).slice(0,5));
    });
  }
  const result={sha256:srv.digest,driver:driver(),started,ended:new Date().toISOString(),browser:srv.browser.version(),trials,shots,media};
  put(srv.out,'proof.json',result);
  return result;
}
if(require.main===module)host(slug(process.argv[2]),srv=>collect(srv,!process.argv.includes('--fast'))).catch(e=>{console.error(e.stack?.slice(0,1000));process.exitCode=2});
module.exports={driver,collect};
