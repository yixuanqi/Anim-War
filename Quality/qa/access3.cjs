'use strict';
// Reuse the actual A and B decisions, collecting the visible HUD separately
// from the archived photographs. A step uses the original Game Checker clock.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {withWorkspace,requireSpace}=require('../../GameChecker/core/storage.cjs');
const {fileSha,sha,slug,read}=require('../../GameChecker/core/model.cjs');
const {execute,parse}=require('../../GameChecker/core/play.cjs');
const root=path.resolve(__dirname,'../..'),home=path.join(root,'GameChecker');
const [label,entry]=process.argv.slice(2),out=path.join(root,'Quality/evidence',slug(label)),source=fs.readFileSync(entry,'utf8');
const {env,chromium}=environment();
const url='http://play.invalid/index.html',results=[];
const seam='/* SX QA SEAM */';
function drive(){
 let draw=false,t=Number(location.hash.slice(1));
 const render=renderer.render.bind(renderer);
 renderer.render=(...args)=>{if(draw)render(...args)};
 sxMute=true;
 window.sim=(ms,shot)=>{
  const from=Math.floor(t/16),end=Math.floor((t+=ms)/16);
  for(let i=from+1;i<=end;i++){
   draw=shot&&i===end;frameSX(1000+16*i)
  }
  draw=false;
  return {tick:sx.tick,x:sx.player.x,z:sx.player.z,hp:sx.player.hp,visible:hero.visible,cmd:$('#sxCmd').textContent,
    tip:$('#sxTip').textContent,listen:$('#sxListen').textContent,road:sx.bag.road,page:sxPage};
 };
}
async function run(browser,id){
 const folder=path.join(home,'reports/QX-blind',id),file=path.join(folder,'result.json'),tape=read(file);
 const ctx=await browser.newContext({viewport:tape.viewport,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html;charset=utf-8',body:source.replace(seam,()=>';('+drive.toString()+')();')}):r.abort());
  await p.goto(url+'#'+(id==='A'?Number(process.argv[4]):0));
  const at=id==='A'?[10,11,12,13,16,17,18]:[47,48,49,50];
  const log=[];
  for(const row of tape.rows.slice(1,at.at(-1)+1)){
   assert.deepEqual(parse(row.input),row.ops);assert.equal(fileSha(path.join(folder,row.file)),row.digest);
   for(const [i,op] of row.ops.entries()){
    if(op.x!==undefined)await p.mouse.click(op.x,op.y);
    for(const k of op.keys||[])await p.keyboard.down(k);
    const shot=at.includes(row.seq)&&(i===row.ops.length-1||id==='A'&&row.seq===17);
    const s=await p.evaluate(a=>sim(...a),[op.ms,shot]);
    for(const k of [...op.keys||[]].reverse())await p.keyboard.up(k);
    const rec={seq:row.seq,i,...s};
    if(shot){
     const image=id+'-'+row.seq+'-'+i+'.jpg';
     const data=await p.screenshot({type:'jpeg',quality:82,path:path.join(out,image)});
     Object.assign(rec,{image,sha:sha(data),same:sha(data)===row.digest});
     console.log(image,s.tick,s.visible,s.cmd,s.tip,s.listen);
    }
    log.push(rec)
   }
  }
  assert.deepEqual(errors,[]);
  results.push({id,reference:fileSha(file),log,errors});
 }finally{await ctx.close()}
}
requireSpace(home);fs.mkdirSync(out);
withWorkspace(home,path.join(root,'.m9-work'),async()=>{
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{for(const id of ['A','B'])await run(browser,id)}finally{await browser.close()}
 const at=(i,n)=>results[i].log.filter(r=>r.seq===n).at(-1);
 const prev=at(0,11),box=at(0,12),board=at(1,48);
 assert.match(prev.tip,/靠近/);assert.match(box.cmd,/掀开箱盖/);
 assert.ok(!board.visible&&at(1,49).visible&&at(1,50).cmd.includes('岔路'));
 const face=results[0].log.find(q=>q.seq===17&&q.i===0);
 assert.ok(at(0,18).road);
 const checks=[{id:'turn-first',ok:face.cmd.includes('转身朝向桌面')&&!face.cmd.includes('F')},{id:'retry-no-target',ok:!box.tip.includes('靠近')},{id:'exit-camera',ok:board.listen.includes('转动视角')&& !at(1,49).listen.includes('转动视角')}];
 console.log(checks);
 fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({sha256:sha(source),driver:fileSha(__filename),aPhase:Number(process.argv[4]),results,checks},null,1));
 if(checks.some(x=>!x.ok))process.exitCode=1;
},{isolateTemp:true}).catch(e=>{console.error(e);process.exitCode=2});
