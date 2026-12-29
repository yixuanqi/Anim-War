'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {put,delay,parse}=require('./core/play.cjs');
async function main(){
  const [id,input,reason,label='M7-blind']=process.argv.slice(2);
  assert.match(id,/^[A-Z]$/);assert.match(label,/^[\w-]{1,48}$/);
  const dir=path.join(__dirname,'reports',label,id),nonce=randomUUID();
  const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
  if(!input||input==='show'){
    const last=JSON.parse(fs.readFileSync(path.join(dir,'actions.jsonl'),'utf8').trim().split('\n').pop());
    console.log(path.join(dir,last.file));return;
  }
  assert.ok(reason&&reason.trim(),'请写下当前打算或停点理由');
  assert.ok(!fs.existsSync(path.join(dir,'result.json')),'本局已结束');
  if(input!=='end')parse(input);
  assert.ok(!fs.existsSync(path.join(dir,'request.json')),'操作正在执行');
  put(dir,'request.json',{input,reason,nonce});
  const name=input==='end'?'result.json':nonce+'.json';
  for(let i=0;i<1500;i++){
    if(fs.existsSync(path.join(dir,name))){
      const r=read(name);
      if(r.error)throw Error(r.error);
      if(input==='end'){console.log('记录已封存',r.rows.length,'张图');return}
      fs.unlinkSync(path.join(dir,name));
      console.log(path.join(dir,r.file));return;
    }
    await delay(100);
  }
  throw Error('等待超时，请用 show 查看当前画面，避免重复输入');
}
main().catch(e=>{console.error(e.message);process.exitCode=2});
