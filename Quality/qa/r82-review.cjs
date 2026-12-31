'use strict';
// Two edition IDs are randomized per batch. Reveal identity only after review.
// 12 chronological frames per JPEG, no simulation state or storage injection.
const {launch,open,candidate,advance,click,put,batch,fileSha}=require('../../GameChecker/campaign/input.cjs');
const {route,waypoints}=require('../../GameChecker/v23/gait-scan.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const source=require.resolve('../../GameChecker/v23/stage.mjs');
const views=require.resolve('../../Campaign/r82/views.json');
const scene=fs.readFileSync(source,'utf8').replace('const views={','const views={...'+fs.readFileSync(views,'utf8')+',');
const url='data:text/javascript;base64,'+Buffer.from(scene).toString('base64');
async function field({url,points,extended=false}){
  const canvas=document.createElement('canvas');
  canvas.style.cssText='width:640px;height:400px;position:absolute;left:-700px';
  document.body.append(canvas);
  const s=await (await import(url)).tableau(canvas);
  const sheets={};
  function still(title,i,view,origin){
    if(!sheets[title]){
      const sheet=document.createElement('canvas');sheet.width=1200;sheet.height=576;
      sheets[title]=sheet.getContext('2d');
    }
    s.draw(view,origin);
    const g=sheets[title],x=i%4*300,y=Math.floor(i/4)*192;
    g.drawImage(canvas,x,y,300,192);
    g.fillStyle='#233a2f';g.fillRect(x,y,28,19);g.fillStyle='white';g.font='13px sans-serif';
    g.fillText(i+1,x+5,y+14);
  }
  const film=[['lift',135,6,'side'],['regrip',126,5,'wrists']];
  const walks=[['lateral',13,2,'front'],['boots',13,2,'pivot'],['rear',40,3,'bystander'],
    ['halt',65,2,'low'],['turn',104,2,'high'],['grip',96,3,'hands'],['planks',164,3,'boots']];
  function frame(f,list){
    for(const [title,start,stride,view] of list)if(f>=start&&f<start+stride*12&&!((f-start)%stride))
      still(title,(f-start)/stride,view,s.p);
  }
  try{
    for(let i=0;i<=270;i++){
      s.pose(i/30);frame(i,film);
    }
    for(let i=1;i<=points.length;i++){
      s.pose(9+i/30,points[i-1]);frame(i,walks);
    }
    // Recover the free actor without carrying, on the same floor as the team.
    s.parts.bed.visible=s.parts.party[1].a.visible=false;
    const {actor}=await import('aw/web/actors.mjs');
    s.parts.party[0].a.visible=false;
    for(const [mode,speed,stride,pain] of [['walk',3,.51,.27],['run',5.2,.82,.27],['low',1.48,.33,.27],['injured',3,.51,.95]]){
      const a=actor(s.root,0x939439,true);
      a.rotation.y=Math.PI;a.position.set(-6,0,4.5);
      let amount=0,phase=0;
      for(let i=0;i<=36;i++){
        if(i){a.position.z-=speed/30;phase+=speed/30*Math.PI/stride;amount+=(1-amount)*.42}
        a.userData.walk(phase,amount,i>0&&mode==='low'?1:0,i/30,
          {mode:!i?'rest':mode==='injured'?'walk':mode,pain,dt:i?1/30:0});
        if(i&&!(i%3)){
          const focus={x:a.position.x,z:a.position.z+1.24};
          still(mode,i/3-1,'side',focus);
          if(mode==='walk'||mode==='injured'){
            still(mode+'Front',i/3-1,extended?'body':'profile',a.position);
            if(extended)still(mode+'Foot',i/3-1,'feet',a.position);
          }
        }
      }
      a.visible=false;
    }
    // Turn the free actor through 90 degrees, then reverse. This camera follows
    // translation only, leaving both shoe yaw and floor seams observable.
    const a=actor(s.root,0x939439,true);
    a.position.set(-6,0,4.5);a.rotation.y=Math.PI;
    const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
    for(let i=0;i<=30;i++){
      const target=i<=10?Math.PI:i<=20?Math.PI/2:-Math.PI/2;
      if(i){
        a.position.x+=.10*Math.sin(target);a.position.z+=.10*Math.cos(target);
        const turn=wrap(target-a.rotation.y)*.42;
        a.rotation.y=wrap(a.rotation.y+(['r82','r83'].includes(document.documentElement.dataset.build)?Math.max(-.45,Math.min(.45,turn)):turn));
      }
      a.userData.walk(i*.1*Math.PI/.51,i?1:0,0,i/30,{mode:'walk',pain:.27,dt:i?1/30:0});
      if(i>=8&&i%2===0)still('pivot',i/2-4,'pivot',a.position);
    }
    return Object.fromEntries(Object.entries(sheets).map(([k,g])=>[k,g.canvas.toDataURL('image/jpeg',.937).split(',')[1]]));
  }finally{s.close();canvas.remove()}
}
async function river(p,save){
  await click(p,'#journey');await click(p,'#cutSkip');
  const dom=p.frameLocator('#river');
  await dom.locator('[data-page=new]').waitFor({state:'visible'});
  await p.clock.runFor(192);
  await click(p,'[data-page=new]',dom);await advance(p,500);
  const hold=async(key,ms)=>{await p.keyboard.down(key);await advance(p,ms);await p.keyboard.up(key)};
  await p.mouse.down({button:'right'});await advance(p,1000);await p.mouse.up({button:'right'});await advance(p,320);
  await hold('ArrowLeft',840);
  async function series(name,act,ms){
    const clips=[];
    for(let i=0;i<12;i++){
      await act(i);await advance(p,ms);
      clips.push((await p.screenshot({type:'jpeg',quality:95})).toString('base64'));
    }
    const data=await p.evaluate(async clips=>{
      const c=document.createElement('canvas');c.width=1320;c.height=648;
      const g=c.getContext('2d');
      for(const [i,b] of clips.entries()){
        const pic=new Image();pic.src='data:image/jpeg;base64,'+b;await pic.decode();
        g.drawImage(pic,i%4*330,Math.floor(i/4)*216,330,216);
      }
      return c.toDataURL('image/jpeg',.94).split(',')[1];
    },clips);
    save(name,data);
  }
  await series('orbit',async i=>{if(!i)await p.keyboard.down('ArrowRight')},140);
  await p.keyboard.up('ArrowRight');
  await series('rise',async i=>{if(i===1)await p.keyboard.press('c')},80);
  await hold('ArrowLeft',840);
  await p.mouse.down({button:'right'});await advance(p,1000);
  await series('fire',async i=>{
    if(i===1)await p.mouse.down({button:'left'});
    if(i===2)await p.mouse.up({button:'left'});
    if(i===8)await p.mouse.up({button:'right'});
  },60);
}
async function main(){
  const files=process.argv.slice(2).map(candidate);
  assert.equal(files.length,2);
  if(crypto.randomInt(2))files.reverse();
  const out=batch('dynamic'),report={out,driver:fileSha(__filename),stage:fileSha(source),views:fileSha(views),errors:[],codes:{}};
  console.log(out);
  const browser=await launch();
  try{
    for(const [i,file] of files.entries()){
      const id=i?'B':'A',sha=fileSha(file),sheets={};
      const save=(name,data)=>{
        const bytes=Buffer.from(data,'base64');
        assert(bytes.length>19000,'empty '+name);sheets[name]=put(out,id+'-'+name+'.jpg',bytes);
      };
      const ctx=await browser.newContext({viewport:{width:800,height:520},offline:true,serviceWorkers:'block'});
      const p=await open(ctx,file,report);
      await p.locator('#hike').waitFor();
      const rows=await p.evaluate(field,{url,points:waypoints(route)});
      for(const [name,data] of Object.entries(rows))save(name,data);
      await river(p,save);
      await ctx.close();
      assert.equal(sha,fileSha(file));assert.equal(Object.keys(sheets).length,19);
      assert.deepEqual(report.errors,[]);
      report.codes[id]={sha,sheets};console.log(id,sha);
    }
    report.ok=true;
  }finally{await browser.close();put(out,'record.json',JSON.stringify(report,null,2))}
}
module.exports={field,river};
if(require.main===module)main().catch(e=>{console.error(String(e.stack||e).slice(0,900));process.exitCode=2});
