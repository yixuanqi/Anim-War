'use strict';
// node tools/qa-run.cjs Quality/qa/r82-offline.cjs
// Rebuild the viewer independently, then exercise both save spaces in one tab.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {candidate,open,click,advance,put,fileSha,launch,root,batch}=require('../../GameChecker/campaign/input.cjs');
process.chdir(root);
assert(!fs.existsSync('.git'),'run through qa-run');
const {env}=require('../../GameChecker/core/run.cjs').environment();
const out=batch('offline'),report={errors:[],rows:[],out};
const modern=process.argv[2]==='r83';
console.log(out);
function run(cmd,args){
  const p=spawnSync(cmd,args,{cwd:root,env,encoding:'utf8',windowsHide:true});
  if(p.error)throw p.error;
  assert.equal(p.status,0,(p.stderr||p.stdout).slice(-1200));
  return p.stdout.trim();
}
const node=(...args)=>run(process.execPath,args);
async function saves(file){
  const browser=await launch();
  try {
    const p=await open(await browser.newContext({offline:true,viewport:{width:1440,height:900}}),file,report);
    const read=async key=>p.evaluate(prefix=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith(prefix))),key);
    const pairs=(modern?['r82','r83']:['r8','r82']).map(k=>['#'+k,'animwar.'+k+'.']);
    for(let i=0;i<2;i++){
      await p.locator('body[data-ready=true]').waitFor({state:'attached'});
      const [button,prefix]=pairs[i],other=pairs[1-i][1],prior=await read(other);
      if(i)assert(Object.keys(prior).length>0);
      assert.deepEqual(await read(prefix),{});
      await click(p,button);
      const menu=p.frameLocator('#game');
      await click(p,'#journey',menu);await click(p,'#cutSkip',menu);
      const river=menu.frameLocator('#river');
      await river.locator('[data-page=new]').waitFor({state:'visible'});
      await p.clock.runFor(200);
      await click(p,'[data-page=new]',river);await advance(p,560);
      if(i){await p.keyboard.press('z');await advance(p,1200)}
      await p.keyboard.press('m');await advance(p,200);
      const saves=await read(prefix),key=prefix+'prologue.banks.chapter.D',slot=saves[key];
      assert(slot==='0'||slot==='1');
      const {player,units}=JSON.parse(saves[key+'.'+slot]);
      assert.equal(player.stance,i?0:2);
      assert.equal(units.length,18);assert.deepEqual(await read(other),prior);
      report.rows.push({key,slot,stance:player.stance,units:units.length,otherUnchanged:true});
      await click(p,'#return');await advance(p,150);
      await p.reload();
      await p.locator('body[data-ready=true]').waitFor({state:'attached'});
      assert.deepEqual(await read(prefix),saves);assert.deepEqual(await read(other),prior);
      report.rows.at(-1).afterRefresh=true;
    }
    assert.deepEqual(await read('animwar.shuangxi.'),{});
    assert.deepEqual(await read('animwar.campaign.'),{});assert.deepEqual(report.errors,[]);
  }finally{await browser.close()}
}
async function main(){
  const win=process.platform==='win32';
  run(win?'py':'python3',[...(win?['-3']:[]),'-I','-B','-X','utf8','Campaign/build.py',
    '--label','offline',modern?'--r83':'--r82','--work-root',path.resolve('.m9-work')]);
  const directory='.m9-work/runs/campaign-offline/';
  const pair=directory+'compare.html',game=directory+'Homeward.html',old=directory+(modern?'R82.html':'R8.html');
  const file=candidate(pair);
  report.sha=fileSha(file);
  report.games=[old,game].map(f=>fileSha(candidate(f)));
  const comparison=JSON.parse(node('Quality/qa/r8-compare.cjs',pair));
  assert(comparison.ok);assert.equal(comparison.sha,report.sha);
  assert.deepEqual(comparison.games.map(g=>g.sha),report.games);
  await saves(file);
  const movie=node(modern?'Quality/qa/r83-review.cjs':'Quality/qa/r82-review.cjs',old,game);
  const id=path.basename(movie.split(/\r?\n/)[0]);
  const viewer=node('tools/motion-review.cjs',id);
  const gallery=viewer.slice(0,viewer.lastIndexOf(' '));
  report.gallery=fileSha(gallery);
  const b=await launch();
  try{
    const p=await open(await b.newContext({offline:true,viewport:{width:1050,height:680}}),gallery,report);
    await p.locator('p').filter({hasText:'12 帧'}).waitFor();
    await click(p,'#play');
    const buttons=p.locator('nav button');
    report.clips=await buttons.count();assert.equal(report.clips,modern?27:19);
    for(let i=0;i<report.clips;i++){
      const rect=await buttons.nth(i).boundingBox();
      await p.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2);
      await p.waitForFunction(()=>images.length===2,null,{polling:50});
      const samples=()=>p.evaluate(()=>panels.map(c=>c.toDataURL()));
      const first=await samples();assert(first.every(d=>d.length>9000));
      await click(p,'#next');
      const next=await samples();assert(first.every((s,j)=>s!==next[j]));
      assert.equal(await p.locator('input').inputValue(),'1');
    }
    assert.deepEqual(report.errors,[]);
  }finally{await b.close()}
  report.ok=true;
}
main().catch(e=>{process.exitCode=1;report.errors.push(String(e.stack||e).slice(0,1000))})
  .finally(()=>{put(out,'result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))});
