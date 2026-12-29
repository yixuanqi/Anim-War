'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {sha,fileSha}=require('./model.cjs');
const {isIsolated,inputPolicy}=require('./browser.cjs');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const bounds=(value,max=6500)=>{
  const n=Number(value);assert.ok(Number.isInteger(n)&&n>0&&n<=max,'数值范围 1～'+max);return n;
};
function parse(text){
  const keys={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',shift:'ShiftLeft',
    space:'Space',esc:'Escape',enter:'Enter',lmb:'left',rmb:'right'};
  const key=k=>{
    if(/^[a-z]$/.test(k))return 'Key'+k.toUpperCase();
    assert.ok(Object.hasOwn(keys,k),'不认识的按键 '+k);
    return keys[k];
  };
  const ops=text.toLowerCase().split(';').map(s=>{
    const [op,a,b,...extra]=s.trim().split(/\s+/);
    if(op==='click'&&b&&!extra.length)return {x:bounds(a,1023),y:bounds(b,575),ms:96};
    assert.ok(op&&!b,'每条操作写为 按键 毫秒');
    return {keys:op==='wait'?[]:[...new Set(op.split('+').map(key))],ms:a?bounds(a):80};
  });
  assert.ok(ops.length<=20&&ops.reduce((n,o)=>n+o.ms,0)<=12000,'一次最多 20 个操作，共 12 秒');
  return ops;
}
async function execute(page,ops){
  for(const op of ops){
    if(op.x!==undefined)await page.mouse.click(op.x,op.y);
    const set=async(k,down)=>{
      const method=down?'down':'up';
      if(['left','right'].includes(k))await page.mouse[method]({button:k});
      else await page.keyboard[method](k);
    };
    for(const k of op.keys||[])await set(k,true);
    await page.clock.runFor(op.ms);
    for(const k of (op.keys||[]).slice().reverse())await set(k,false);
  }
}
function put(dir,name,x){
  const file=path.join(dir,name);
  fs.writeFileSync(file+'.part',JSON.stringify(x)+'\n',{flag:'wx'});
  fs.renameSync(file+'.part',file);
}
async function play({browser,dir,source,id,version,space,timeout=25*60*1000}){
  assert.ok(isIsolated(browser),'试玩只允许受控无头浏览器');
  fs.mkdirSync(dir);
  const viewport={width:1024,height:576},url='http://play.invalid/index.html';
  const ctx=await browser.newContext({viewport,serviceWorkers:'block',deviceScaleFactor:1});
  const errors=[],rows=[];
  try{
    await ctx.route('**/*',r=>{
      if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html; charset=utf-8',body:source});
      errors.push('额外请求 '+r.request().url().slice(0,100));return r.abort();
    });
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message.slice(0,200)));
    await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
    await page.goto(url);
    const empty=await page.evaluate(()=>!localStorage.length&&!sessionStorage.length);
    assert.ok(empty);
    await page.clock.runFor(192);
    let ms=0;
    const meta={id,version,sha256:sha(source),viewport,browser:browser.version(),empty,clock:'playwright',warmup:192,
      inputPolicy, browserDriver:fileSha(require.resolve('./browser.cjs')),
      started:new Date().toISOString(),driver:fileSha(__filename)};
    async function frame(input,reason,ops){
      const seq=rows.length,file=String(seq).padStart(4,'0')+'.jpg';
      const bytes=await page.screenshot({type:'jpeg',quality:82});
      fs.writeFileSync(path.join(dir,file),bytes,{flag:'wx'});
      const row={seq,input,reason,ops,ms,file,digest:sha(bytes),when:new Date().toISOString()};
      rows.push(row);fs.appendFileSync(path.join(dir,'actions.jsonl'),JSON.stringify(row)+'\n');
      return file;
    }
    const first=await frame('','',[]);
    put(dir,'ready.json',{...meta,first});
    console.log(id,'ready');
    let last=Date.now(),stop='';
    while(!stop){
      if(Date.now()-last>timeout){stop='timeout';break}
      const req=path.join(dir,'request.json');
      if(!fs.existsSync(req)){await delay(100);continue}
      const {input,reason,nonce}=JSON.parse(fs.readFileSync(req,'utf8'));
      fs.unlinkSync(req);
      assert.match(nonce,/^[0-9a-f-]{36}$/);
      try{
        assert.ok(reason.trim(),'请记下操作前的想法或停下的原因');
        if(input==='end'){stop=reason;break}
        const ops=parse(input);
        space();
        await execute(page,ops);
        ms+=ops.reduce((s,o)=>s+o.ms,0);
        const file=await frame(input,reason,ops);
        put(dir,nonce+'.json',{file,ms,seq:rows.length-1});
      }catch(e){
        put(dir,nonce+'.json',{error:e.message.slice(0,250)});
        if(e.name!=='AssertionError'){errors.push(e.message.slice(0,240));stop='error'}
      }
      last=Date.now();
    }
    put(dir,'result.json',{...meta,ended:new Date().toISOString(),stop,ms,rows,errors});
    console.log(id,rows.length,'screens',ms,'ms',errors.length,'errors');
  }finally{await ctx.close()}
}
module.exports={play,parse,execute,put,delay};
