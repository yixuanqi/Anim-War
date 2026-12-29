'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {host,scene}=require('./adapters/animwar-m7/session.cjs');
const {parse,execute,put}=require('./core/play.cjs');
const {fileSha,sha,slug}=require('./core/model.cjs');
const samples=['late','wet','back'];
const prompts=['你预计向前能走到哪，还有什么选择，各有什么代价？','你预计原地停六秒后状态如何？','你预计就地互动会发生什么，接下来还想去哪？'];
const dir=label=>path.join(__dirname,'reports',slug(label));
const file=i=>String(i+1)+'.jpg';
async function make(label){
  await host(label,async srv=>{
    const items=[];
    for(const [i,name] of samples.entries())await scene(srv,name,async({page,start,tape})=>{
      const image=file(i);
      await page.screenshot({path:path.join(srv.out,image),quality:82});
      items.push({name,image,imageSha:fileSha(path.join(srv.out,image)),stateSha:sha(JSON.stringify(start)),tapeSha:sha(JSON.stringify(tape)),prompt:prompts[i]});
    });
    put(srv.out,'plan.json',{sha256:srv.digest,items,driver:fileSha(require.resolve('./adapters/animwar-m7/scenes.cjs'))});
  });
}
async function main(){
  const [id,cmd,note,input]=process.argv.slice(2),label=slug(process.env.GC_STUDY||'M7-cards');
  if(id==='prepare')return make(label);
  assert.match(id,/^[A-Z]$/);
  const source=dir(label),base=label+'-'+id;
  const plan=JSON.parse(fs.readFileSync(path.join(source,'plan.json'),'utf8'));
  const vote=i=>id+'-'+(i+1)+'.json';
  if(cmd==='play'){
    const all=plan.items.map((p,i)=>JSON.parse(fs.readFileSync(path.join(source,vote(i)),'utf8')));
    await host(base,async srv=>{
      assert.equal(srv.digest,plan.sha256);
      const trials=[];
      for(const [i,p] of plan.items.entries())await scene(srv,p.name,async({page,start,tape,state})=>{
        assert.equal(sha(JSON.stringify(start)),p.stateSha);
        assert.equal(sha(JSON.stringify(tape)),p.tapeSha);
        const answer=all[i];
        assert.equal(answer.imageSha,p.imageSha);
        assert.equal(answer.id,id);
        if(answer.input!=='stop')await execute(page,parse(answer.input));
        const end=await state(),image=file(i),dest=path.join(srv.out,image);
        await page.screenshot({path:dest,quality:82});
        trials.push({answer,start,end,image,imageSha:fileSha(dest)});
        console.log(dest);
      });
      put(srv.out,'trials.json',{id,trials,sha256:srv.digest});
    });
    return;
  }
  if(cmd==='after'){
    assert.ok(note?.trim()&&fs.existsSync(path.join(dir(base),'trials.json')));
    return put(dir(base),'after.json',{id,note,when:new Date().toISOString()});
  }
  const i=Number(cmd)-1,p=plan.items[i];
  assert.ok(p&&note?.trim()&&input);
  if(input!=='stop')parse(input);
  assert.ok(!fs.existsSync(path.join(source,vote(i)))&&!fs.existsSync(dir(base)),'预判已锁定');
  assert.equal(p.imageSha,fileSha(path.join(source,p.image)));
  put(source,vote(i),{id,n:i+1,imageSha:p.imageSha,note,input,when:new Date().toISOString()});
  console.log('已记录',id,i+1);
}
if(require.main===module)main().catch(e=>{console.error(e.stack?.slice(0,580));process.exitCode=2});
module.exports={samples,prompts};
