'use strict';
const {host,scene}=require('./session.cjs');
const {put}=require('../../core/play.cjs');
const {fileSha}=require('../../core/model.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function collect(srv){
  const tests=[];
  for(const name of ['wet','dry']){
    for(let i=0;i<3;i++){
      const test=await scene(srv,name,async({page,start,state})=>{
        const read=async which=>{
          const s=await state();
          await page.keyboard.press('m');
          const text=await page.locator('#sxPage').innerText();
          const value=Number(text.match(/精力\s*(\d+)/)?.[1]);
          assert.equal(value,Math.ceil(s.energy));
          const rec={tick:s.tick,energy:s.energy,status:s.status,value};
          if(!i){
            const image=name+'-'+which+'.jpg',out=path.join(srv.out,image);
            await page.screenshot({path:out,quality:82});
            Object.assign(rec,{image,hash:fileSha(out)});
          }
          await page.keyboard.press('m');
          return rec;
        };
        const before=await read(0);
        await page.clock.runFor(6000);
        const after=await read(1);
        return {name,before,after};
      });
      console.log(name,i,test.before.value,test.after.value,test.after.tick-test.before.tick);tests.push(test);
    }
  }
  put(srv.out,'meter.json',{sha256:srv.digest,driver:fileSha(__filename),tests});
}
if(require.main===module)host(process.argv[2],collect).catch(e=>{console.error(e);process.exitCode=2});
module.exports={collect};
