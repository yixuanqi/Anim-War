'use strict';
// Short reproduced player trace. This test uses the practice slot in an
// isolated context, independently of the uninterrupted new-game runs.
const {root,candidate,batch,put,launch,open,advance,click,fileSha}=require('../../GameChecker/campaign/input.cjs');
const path=require('node:path');
const [arg,x='1',z='4.6',yaw='0',start='100',end='107']=process.argv.slice(2);
const file=candidate(arg);
const play={viewport:{width:1000,height:640},frames:{"100":{"line":"d 2110;w 1710;f"},"101":{"line":"a 454;w 630;f"},"102":{"line":"w 1420;a 5100;f"},"103":{"line":"ArrowLeft 1850;w 2290;f"},"104":{"line":"a 940;f;m"},"105":{"line":"m;a 260;f"},"106":{"line":"a 965;f"},"107":{"line":"w 650;a 1200;f"}}};
const report={candidate:fileSha(file),driver:fileSha(__filename),errors:[],frames:[],viewport:play.viewport};
const out=batch('camera');
console.log('DIR',path.relative(root,out));
async function main(){
  const browser=await launch();
  try{
    const ctx=await browser.newContext({viewport:report.viewport});
    const p=await open(ctx,file,report);
    await p.evaluate(async ([x,z,yaw])=>{
      const {newCampaign,act}=await import('aw/core/campaign.mjs');
      const {validateField,wrapField}=await import('aw/core/field.mjs');
      const {openStore}=await import('aw/core/store.mjs');
      let s=newCampaign({runId:'fixture-c5-p5-camera'});
      for(const id of ['readRoster','fold','post','echo','carry','dark','culvert'])s=act(s,id,{walk:[['walk',1180]]});
      const loc={x,z,low:false,...(document.documentElement.dataset.build==='p55'?{area:{start:112}}:{}),d:{signed:true,checked:true},yaw,pitch:.215,step:112,walk:[['walk',112]],heading:Math.PI/2};
      const slot=openStore(localStorage,{mode:'fixture',slot:'field',validate:validateField});
      slot.save(s);slot.save(wrapField(s,loc));
    },[+x,+z,+yaw]);
    await p.reload();await click(p,'#resume-hike');await advance(p,100);
    async function sample(id,line){
      const data=await p.evaluate(()=>{
        const {x,z,yaw,point,view,paused,d}=window.fieldRead();
        return {x,z,yaw,point,view,paused,d};
      });
      const name=id+'.jpg',shot=await p.screenshot({type:'jpeg',quality:87});
      const flatArea=await p.evaluate(async b64=>{
        const im=new Image();im.src='data:image/jpeg;base64,'+b64;await im.decode();
        const c=document.createElement('canvas');c.width=100;c.height=64;const g=c.getContext('2d');
        g.drawImage(im,0,0,100,64);
        // Measure the largest uniform area across several quantization boundaries.
        // Colours, geometry, captions and object names are not test inputs.
        const rgb=g.getImageData(0,0,100,64).data;
        let largest=0;
        for(const shift of [0,8,16,24]){
          const histogram=new Map();
          for(let i=0;i<rgb.length;i+=4){
            const key=256*((rgb[i]+shift)>>5)+16*((rgb[i+1]+shift)>>5)+((rgb[i+2]+shift)>>5);
            const count=(histogram.get(key)||0)+1;
            histogram.set(key,count);largest=Math.max(largest,count);
          }
        }
        return largest/6400;
      },shot.toString('base64'));
      const frame={id,line,...data,flatArea,sha:put(out,name,shot)};
      console.log(JSON.stringify(frame));report.frames.push(frame);
      if(!report.firstFailure&&(flatArea>.4||!data.view?.actorVisible))report.firstFailure=frame;
    }
    await sample(+start-1,'initial');
    for(let i=+start;i<=+end;i++){
      const line=play.frames[i].line;
      for(const op of line.split(';')){
        const [key,time]=op.split(' ');
        if(!time)await p.keyboard.press(key);
        else {await p.keyboard.down(key);await advance(p,+time,100);await p.keyboard.up(key)}
      }
      await advance(p,100);await sample(i,line);
    }
  }catch(e){report.errors.push(String(e.stack||e));throw e}
  finally{
    await browser.close();report.exitCode=report.errors.length||report.firstFailure?1:0;
    put(out,'report.json',JSON.stringify(report,null,2));process.exitCode=report.exitCode;
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
