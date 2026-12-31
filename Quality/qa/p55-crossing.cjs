'use strict';
// Independent practice contexts. All movement, treatment, save and load after
// the initial placement use the same controls as a player.
const assert=require('node:assert/strict');
const {candidate,batch,put,launch,open,advance,click,fileSha}=require('../../GameChecker/campaign/input.cjs');
const file=candidate(process.argv[2]),out=batch('crossing');
const log={sha:fileSha(file),driver:fileSha(__filename),out,errors:[],samples:[],firstFailure:null};
let scenario;
async function seed({x,z,steps=285,yaw=0,low=false,ids=[],d={}}){
  const {newCampaign,act}=await import('aw/core/campaign.mjs');
  const {validateField,wrapField}=await import('aw/core/field.mjs');
  const {openStore}=await import('aw/core/store.mjs');
  let s=newCampaign({runId:'fixture-sightline'});
  for(const id of ids)s=act(s,id,{walk:[]});
  const loc={x,z,d,yaw,low,pitch:.215,heading:Math.PI,step:steps,walk:[['rest',steps]]};
  openStore(localStorage,{mode:'fixture',slot:'field',validate:validateField}).save(wrapField(s,loc));
}
async function main(){
  const browser=await launch();
  async function test(name,inputs,run){
    scenario=name;
    const ctx=await browser.newContext({viewport:{width:1000,height:640}});
    try{
      const p=await open(ctx,file,log);
      await p.evaluate(seed,inputs);
      async function resume(){
        await p.reload();await click(p,'#resume-hike');await advance(p,100);
        await p.locator('#field canvas').first().waitFor({state:'visible'});
      }
      await resume();
      async function snap(id,visible=true){
        const f=await p.evaluate(()=>window.fieldRead?.());
        const img=name+'-'+id+'.jpg';
        const sha=put(out,img,await p.screenshot({type:'jpeg',quality:87}));
        assert(f,'field missing '+img);
        const {point,x,z,view,vitals,warning,inventory,area}=f;
        log.samples.push({img,sha,point,x,z,view,vitals,warning,inventory,area});
        if(visible)assert(view.actorVisible&&view.arm>1.36,'poor framing '+img);
        return f;
      }
      await run({p,resume,snap});
      assert.deepEqual(log.errors,[]);
    }finally{await ctx.close()}
  }
  try{
    const ids=['pickCoat','readRoster','post'];
    await test('behind',{ids,x:-5.4,z:-20.7,d:{rack:true,started:true,rest:true}},async({snap})=>{await snap('gate')});
    for(const low of [false,true]){
      await test(low?'low':'stand',{ids,x:6,z:-13,low},async({p,resume,snap})=>{
        const f=await snap('start');
        await advance(p,1700);
        const g=await snap('after');
        assert.equal(g.vitals.hits,low?0:1);
        assert.equal(g.vitals.hp,f.vitals.hp-(low?0:12));
        if(low)return;
        await p.keyboard.press('h');await advance(p,100);
        const h=await snap('drink');
        assert.equal(h.inventory.water,f.inventory.water-1);
        assert(h.vitals.energy>g.vitals.energy);
        await click(p,'#fieldMenu');await resume();
        const r=await snap('resumed');
        assert.equal(r.vitals.hp,h.vitals.hp);assert.deepEqual(r.inventory,h.inventory);
        assert(r.area.cool>0&&r.area.cool<=h.area.cool);
        await p.keyboard.press('b');await click(p,'#ask button[value=yes]');await advance(p,450);
        await p.keyboard.press('Escape');await advance(p,100);
        const data=await p.evaluate(()=>({notes:document.querySelector('#notes').innerText,stats:document.querySelector('#stats').innerText,
          bag:document.querySelector('#supplies').innerText,open:!document.querySelector('#notes').hidden}));
        await snap('notes',false);
        const now=await p.evaluate(()=>window.fieldRead());
        assert(data.open&&data.notes.includes('生命 '+now.vitals.hp)&&data.stats.includes('生命 '+now.vitals.hp)&&
          data.bag.includes('绷带 '+now.inventory.roll),'delayed bandage display '+JSON.stringify(data));
        await p.keyboard.press('m');await advance(p,3400);
        const band=await snap('wrapped');
        assert.equal(band.inventory.roll,r.inventory.roll-1);
        assert.equal(band.vitals.hp,r.vitals.hp+13);assert(band.vitals.bound);
        await click(p,'#fieldMenu');await resume();
        const end=await snap('resumed-band');
        assert.equal(end.vitals.hp,band.vitals.hp);assert.deepEqual(end.inventory,band.inventory);
      });
    }
    await test('table',{x:-2.35,z:-5.52,yaw:Math.PI/2},async({snap})=>{
      assert.equal((await snap('corner')).point,'readRoster');
    });
    await test('rain',{ids,x:.68,z:9.5,yaw:-Math.PI/2},async({snap})=>{
      assert.equal((await snap('east')).point,'catchRain');
    });
    await test('door',{ids:[...ids,'catchRain','helpHatch'],x:.15,z:4.1,yaw:-Math.PI/2},async({snap})=>{await snap('east')});
    await test('helper',{ids,x:-.55,z:1.482,yaw:-1.498},async({snap})=>{await snap('wall')});
    await test('sluice',{ids,x:-2,z:-21.26,d:{rack:true,started:true,rest:true}},async({snap})=>{
      assert.equal((await snap('north')).point,'latch');
    });
    await test('column',{ids:[...ids,'trace'],d:{handover:true},x:-3,z:-6.12},async({snap,p})=>{
      await snap('bridge');await p.keyboard.press('m');await advance(p,100);
      assert(!/两座桥/.test(await p.locator('#notes').innerText()));
    });
  }finally{await browser.close()}
}
main().catch(e=>{log.firstFailure={scenario,error:String(e.stack||e)};process.exitCode=1}).finally(()=>{
  log.exitCode=process.exitCode||0;
  const sha=put(out,'report.json',JSON.stringify(log,null,2)+'\n');
  console.log(JSON.stringify({out,sha,frames:log.samples.length,first:log.firstFailure,errors:log.errors,exitCode:log.exitCode}));
});
