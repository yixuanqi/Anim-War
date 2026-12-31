'use strict';
// node Quality/qa/p55-station.cjs .m9-work/runs/<batch>/Homeward.html [case ...]
// Seed only the isolated practice slot. After resuming, all actions use page inputs.
const assert=require('node:assert/strict');
const path=require('node:path');
const {root,candidate,batch,put,launch,open,advance,click,fileSha}=require('../../GameChecker/campaign/input.cjs');
const cases={
  both:  {radio:true, hits:1,seconds:42},
  plain: {small:true, hits:0,seconds:32},
  late:  {empty:true, hits:3,seconds:20,atVan:true,end:'home'},
  stay:  {empty:true, hits:3,seconds:20,small:true,end:'vigil'},
  water: {radio:true, hits:2,seconds:30,atVan:true,ridge:true,end:'home'},
  early: {radio:true, hits:0,seconds:46,atVan:true,end:'home'}
};
const [arg,...only]=process.argv.slice(2);
const file=candidate(arg),out=batch('station');
const report={candidate:fileSha(file),driver:fileSha(__filename),cases:[],errors:[],firstFailure:null};
console.log('DIR',path.relative(root,out),report.candidate);

async function seed(test){
  const {newCampaign,act}=await import('aw/core/campaign.mjs');
  const {validateField,wrapField}=await import('aw/core/field.mjs');
  const {openStore}=await import('aw/core/store.mjs');
  let s=newCampaign({runId:'fixture-c5-p55-'+test.name});
  for(const id of ['readRoster','fold','post','echo','carry',test.radio?'radio':'dark',test.ridge?'ridge':'culvert']){
    const walk=[['walk',30]];
    if(id==='carry'&&test.empty)walk.push(['drink',0]);
    if(id==='dark'||id==='radio'){
      for(let i=0;i<test.hits;i++)walk.push(['hit',0]);
      walk.push(['rest',1200]);
    }
    s=act(s,id,{walk});
  }
  // Three cases start half a second before departure. "stay" runs the full timer.
  const step=test.atVan?test.seconds*30-15:0;
  const loc={x:step?-4:0,z:step?-5.5:4,yaw:0,pitch:.215,heading:Math.PI,low:false,
    area:step?{start:0}:{},d:step?{signed:true,checked:true}:{signed:true},step,walk:step?[['rest',step]]:[]};
  const slot=openStore(localStorage,{mode:'fixture',slot:'field',validate:validateField});
  slot.save(s);slot.save(wrapField(s,loc));
}
async function exercise(p,test){
  const {name,seconds,frames,inputs}=test;
  const wait=ms=>advance(p,ms,200);
  const key=async k=>{inputs.push(k);await p.keyboard.press(k)};
  const resume=async()=>{
    inputs.push('reload + resume');await p.reload();await click(p,'#resume-hike');await wait(100);
  };
  const answer=async choice=>{
    inputs.push(choice);await click(p,'#ask [value='+choice+']');await wait(100);
  };
  async function snap(id,point){
    const data=await p.evaluate(()=>{
      const {x,z,point,view,paused,area,warning,inventory,objective,tick,s}=window.fieldRead();
      const text=id=>document.getElementById(id).innerText;
      return {x,z,point,view,paused,area,warning,water:inventory.water,objective,tick,last:s.history.at(-1),
        notice:text('notice'),question:document.querySelector('#ask[open]')?text('question'):null};
    });
    const frame={id,...data};frames.push(frame);
    frame.sha=put(out,name+'-'+id+'.jpg',await p.screenshot({type:'jpeg',quality:87}));
    if(point)assert.equal(data.point,point,id);
    return frame;
  }
  async function move(axis,target){
    const delta=target-await p.evaluate(axis=>window.fieldRead()[axis],axis);
    const k=axis==='x'?(delta>0?'d':'a'):(delta>0?'s':'w');
    // The two ticket routes walk at 2.64 m/s with an untreated injury.
    const ms=Math.round(Math.abs(delta)*1000/2.64);
    inputs.push([k,ms]);await p.keyboard.down(k);await wait(ms);await p.keyboard.up(k);
    const actual=await p.evaluate(axis=>window.fieldRead()[axis],axis);
    assert.ok(Math.abs(actual-target)<.3,'blocked '+axis+' '+actual+' expected '+target);
  }
  async function book(){
    await wait(2400);await key('m');
    const notes=await snap('notes');
    notes.buttons=await p.evaluate(()=>{
      const panel=document.querySelector('#notes').getBoundingClientRect();
      return ['backField','drink','dress'].map(id=>{
        const b=document.getElementById(id),r=b.getBoundingClientRect();
        const inside=r.left>=Math.max(panel.left,0)&&r.top>=Math.max(panel.top,0)&&
          r.right<=Math.min(panel.right,innerWidth)&&r.bottom<=Math.min(panel.bottom,innerHeight);
        return {id,inside,reachable:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b};
      });
    });
    assert.ok(notes.paused&&notes.buttons.every(b=>b.inside&&b.reachable),'notes buttons');
    await wait(9000);assert.equal(await p.evaluate(()=>window.fieldRead().tick),notes.tick);
    await click(p,'#backField');await click(p,'#fieldMenu');await p.locator('#resume-hike').waitFor();
    await resume();const saved=await snap('resumed');
    assert.equal(saved.warning,notes.warning);assert.equal(saved.area.start,notes.area.start);
    assert.ok(saved.tick>=notes.tick&&saved.tick<=notes.tick+3);
  }
  await p.evaluate(seed,{...cases[name],name});
  await resume();
  if(!test.atVan){
    const before=await snap('before','verify');
    assert.ok(before.warning.includes(seconds+' 秒'));
    await key('f');await wait(100);
    const checked=await snap('checked','query');assert.ok(checked.warning.includes(seconds+' 秒'));
    if(!test.end)return book();
    await move('x',-3.25);await move('z',-5.5);await move('x',-4);
    const elapsed=(await p.evaluate(()=>window.fieldRead().tick))-before.tick;
    await wait(Math.floor((seconds*30-elapsed-16)*1000/30));
  }
  const last=await snap('lastSecond','home');assert.match(last.warning,/还剩 1 秒/);
  await key('f');await wait(2200);
  const dialog=await snap('dialog','home');
  assert.ok(dialog.question&&dialog.paused);assert.equal(dialog.tick,last.tick);
  if(name!=='early'){
    await answer('cancel');await wait(650);
    if(test.empty){
      const missed=await snap('missed','missed');assert.equal(missed.water,0);
      assert.doesNotMatch(missed.warning+missed.objective,/补水/);
      await key('f');assert.match((await snap('hint','missed')).notice,/四张票/);
      await move('x',-7);await snap('guest','tickets');await key('f');await wait(100);
      assert.match((await snap('asked')).objective,/病房/);
      await move('x',7.65);await move('z',4);
      const ward=await snap('ward','patient');assert.ok(ward.view.actorVisible&&ward.view.arm>2,'ward camera');
      await key('f');await wait(100);assert.match((await snap('circled')).objective,/家属/);
      await move('z',-5.45);await move('x',-7);await snap('bringback','return');await key('f');
    }else{
      await snap('missed','coolant');await key('f');await snap('donate','coolant');await answer('cancel');
      assert.equal((await snap('cancelled','coolant')).water,1);await key('f');await answer('yes');
    }
    await wait(200);
    const paid=await snap('reserved');assert.equal(paid.last,test.empty?'manifest':'coolant');
    assert.equal(paid.water,0);
    await resume();const saved=await snap('resumed');
    assert.equal(saved.water,0);assert.equal(saved.last,paid.last);assert.match(saved.warning,/留座/);
    if(test.empty){
      await move('x',4);await snap('otherExit','stay');await key('f');await snap('considerStay');
      if(test.end==='home'){await answer('cancel');await move('x',-4)}
    }
    if(test.end==='home'){
      await key('f');const prompt=await snap('confirmHome','home');
      assert.match(prompt.question,test.empty?/四张票/:/补给车/);
    }
  }
  await answer('yes');await p.locator('#cutSkip').waitFor();await key('Space');
  await p.locator('#ending').waitFor();
  test.ending=await p.evaluate(async()=>{
    const {validateField}=await import('aw/core/field.mjs');
    const {openStore}=await import('aw/core/store.mjs');
    return openStore(localStorage,{mode:'fixture',slot:'field',validate:validateField}).load().ending;
  });
  test.endingSha=put(out,name+'-ending.jpg',await p.screenshot({type:'jpeg',quality:87}));
  assert.equal(test.ending,test.end);
}
async function main(){
  const browser=await launch();
  try{
    for(const name of only.length?only:Object.keys(cases)){
      assert.ok(Object.hasOwn(cases,name)&&!report.cases.some(c=>c.name===name),'unknown or repeated case '+name);
      const viewport=cases[name].small?{width:740,height:383}:{width:1000,height:640};
      const test={name,...cases[name],viewport,frames:[],inputs:[]};report.cases.push(test);
      const ctx=await browser.newContext({viewport});
      try{
        const p=await open(ctx,file,report);
        await exercise(p,test);
        assert.equal(report.errors.length,0,'page error');
        console.log('PASS',name,test.frames.length,test.ending||'resume');
      }finally{await ctx.close()}
    }
  }finally{await browser.close()}
}
main().catch(e=>{
  const test=report.cases.at(-1);
  report.firstFailure={name:test?.name,frame:test?.frames.at(-1)?.id,input:test?.inputs.at(-1),message:e.message};
  report.errors.push(String(e.stack||e));console.error(e);
}).finally(()=>{
  process.exitCode=report.exitCode=report.errors.length?1:0;
  console.log('exit',report.exitCode,'report',put(out,'report.json',JSON.stringify(report,null,2)));
});
