'use strict';
// Probe transitions that the fixed poses of the sight test do not sample.
const {attachGrip}=require('./r8-river.cjs');
const {launch,candidate,click,open,advance,batch,put,fileSha}=require('../../GameChecker/campaign/input.cjs');
const out=batch('gunmotion');
const report={samples:[],errors:[],risks:[],gapLimit:.1,viewport:{width:1000,height:640}};
async function main(){
 const file=candidate(process.argv[2]);
 report.sha=fileSha(file);report.samples=[];
 const b=await launch();
 try{
  const ctx=await b.newContext({viewport:report.viewport,offline:true});
  const p=await open(ctx,file,report);await click(p,'#journey');await click(p,'#cutSkip');
  const river=p.frameLocator('#river');
  await river.locator('[data-page=new]').waitFor({state:'visible'});
  await p.clock.runFor(192);
  await click(p,'[data-page=new]',river);await advance(p,500);
  const read=await attachGrip(p);
  async function sample(action,n){
    for(let i=1;i<=n;i++){
      await advance(p,40);
      const g=await read();
      const row={action,ms:40*i,...g};
      report.samples.push(row);
      if(g.headContact.hits.length||Math.max(g.left,g.right)>=report.gapLimit){
        if(report.risks.length===0)put(out,'first.jpg',await p.screenshot({type:'jpeg',quality:95}));
        report.risks.push({action,ms:40*i,hits:g.headContact.hits.length,gap:Math.max(g.left,g.right)});
      }
    }
  }
  for(const action of ['prone','stand','crouch']){
    if(action==='stand'){await p.keyboard.press('z');await sample('rise',30)}
    if(action==='crouch'){await p.keyboard.press('c');await sample('lower',25)}
    await p.mouse.down({button:'right'});await sample(action+'-aim',20);
    await p.mouse.down({button:'left'});await sample(action+'-shot',1);await p.mouse.up({button:'left'});
    await sample(action+'-recover',15);
    await p.mouse.up({button:'right'});await sample(action+'-release',20);
  }
  await p.keyboard.press('z');await sample('prone again',30);
  if(report.samples.length!==253||fileSha(file)!==report.sha)throw Error('incomplete sequence or candidate changed');
  await ctx.close();
 }finally{await b.close()}
}
main().catch(e=>report.errors.push(e.stack)).finally(()=>{
  report.exitCode=process.exitCode=report.errors.length?2:report.risks.length?1:0;
  put(out,'result.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify({out,sha:report.sha,errors:report.errors,count:report.samples.length,risks:report.risks.length,first:report.risks[0]}));
});
