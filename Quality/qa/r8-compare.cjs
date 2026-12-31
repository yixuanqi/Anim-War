'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {open,launch,candidate,click,advance,fileSha,batch,put}=require('../../GameChecker/campaign/input.cjs');
const file=candidate(process.argv[2]),output=batch('compare');
const report={sha:fileSha(file),output,errors:[],games:[],pictures:{}};
async function check(){
  const browser=await launch();
  try{
    const ctx=await browser.newContext({viewport:{width:1440,height:930},serviceWorkers:'block',offline:true});
    const p=await open(ctx,file,report);
    const shot=async name=>report.pictures[name]=put(output,name+'.jpg',await p.screenshot({type:'jpeg',quality:93}));
    await p.locator('body[data-ready=true]').waitFor({state:'attached'});
    assert.equal(await p.locator('.scene').count(),2);
    const time=()=>p.locator('#time').inputValue();
    const modern=await p.locator('#r83').count()===1;
    const latest=await p.locator('#r82').count()===1;
    const ids=modern?['r82','r83']:latest?['r8','r82']:['p4','r8'];
    const start=latest?297:222;
    assert.equal(+await time(),start);
    await shot('pair');
    if(modern){
      const compare=()=>p.evaluate(()=>{
        draw();
        return panels.map(p=>p.contentDocument.querySelector('canvas').toDataURL());
      });
      await click(p,'#boots');
      await click(p,'[data-take="1"]');
      assert.equal(+await time(),18);
      const free=await compare();await shot('free');
      await click(p,'[data-take="2"]');assert.equal(+await time(),18);
      const hurt=await compare();await shot('hurt');
      assert(free.every((s,i)=>s!==hurt[i]),'injured previews do not change');
      await click(p,'[data-take="1"]');
      const repeated=await compare();
      assert(free.every((s,i)=>s===repeated[i]),'walk changed after returning to same frame');
      await p.locator('#time').press('End');assert.equal(+await time(),60);
      await click(p,'#next');assert.equal(+await time(),60);
      await click(p,'[data-take="0"]');assert.equal(+await time(),start);
    }
    for(const id of ['boots','hands','sleeve','side','low','reverse','high','front','film']){
      await click(p,'#'+id);
      assert.equal(await p.locator('nav [aria-pressed=true]').getAttribute('id'),id);
      if(id==='boots')await shot('boots');
    }
    await click(p,'#prev');assert.equal(+await time(),start-1);
    await click(p,'#next');assert.equal(+await time(),start);
    await click(p,'#slow');await click(p,'#toggle');await advance(p,550,50);
    await click(p,'#toggle');assert(+await time()>start);
    await click(p,'#key');assert.equal(+await time(),latest?282:222);
    if(latest){
      const pose=()=>p.evaluate(()=>panels.map(panel=>{
        const w=panel.contentWindow;
        w.show(10.4,'boots');
        return w.document.querySelector('canvas').toDataURL();
      }));
      const a=await pose();assert.notEqual(a[0],a[1],'same movement on both sides');
      await click(p,'#lift');assert.equal(+await time(),156);
      await p.locator('#time').press('End');assert.equal(+await time(),501);
      await click(p,'#key');
      const repeated=await pose();
      assert.ok(a.every((image,i)=>image===repeated[i]),'a repeated frame changed after seeking');
    }
    const src=await p.evaluate(()=>pages);
    for(const [i,name] of [modern?'R82.html':latest?'R8.html':'P4.html','Homeward.html'].entries()){
      const sha=fileSha(path.join(path.dirname(file),name));
      assert.equal(require('node:crypto').createHash('sha256').update(src[i]).digest('hex'),sha);
      await click(p,'#'+ids[i]);
      const menu=p.frameLocator('#game');
      await menu.locator('#journey').waitFor({state:'visible'});
      assert.equal(await menu.locator('html').getAttribute('data-build'),ids[i]==='p4'?null:ids[i]);
      await click(p,'#journey',menu);await click(p,'#cutSkip',menu);
      const river=menu.frameLocator('#river');
      await river.locator('[data-page=new]').waitFor({state:'visible'});
      await p.clock.runFor(192);
      await click(p,'[data-page=new]',river);await advance(p,500);
      assert.match(await river.locator('body').innerText(),/手枪/);
      await shot(ids[i]);
      await click(p,'#return');
      await advance(p,100);
      assert(await p.locator('#time').isVisible());
      report.games.push({name,sha});
    }
    await p.setViewportSize({width:390,height:844});await advance(p,150);
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
    await shot('phone');
    await ctx.close();
    assert.equal(fileSha(file),report.sha);
    assert.deepEqual(report.errors,[]);
  }finally{await browser.close()}
}
check().catch(e=>{report.errors.push(String(e.stack||e).slice(-1000))}).finally(()=>{
  report.ok=report.errors.length===0;report.exitCode=report.ok?0:1;process.exitCode=report.exitCode;
  put(output,'result.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
});
