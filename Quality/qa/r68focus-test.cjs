'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
const {environment}=require('../../GameChecker/core/run.cjs');
const {fileSha,put,read}=require('../../GameChecker/core/model.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const q=path.resolve(__dirname,'..'),j=path.join,[t,id]=process.argv.slice(2);
const dir=j(q,'evidence',id),src=j(q,'R6.8-focus.html');
assert.match(id,/^R6-[\w-]+$/);assert.match(t,/^R6-[\w-]+$/);
const doc={driver:fileSha(__filename),html:fileSha(src),...inputPolicy,views:[],errors:[]};
const readAt=(key,f)=>read(j(q,'evidence',key,f+'.json'));
const convert=(key,player)=>readAt(key,'retrace-'+player).frames;
const [before,after]=['R6-20261229-9a9f1d48-blindA',t+'-blindA'].map(k=>convert(k,'A'));
assert.equal(before.length,after.length);
const same=(a,b,keys)=>{for(const k of keys)assert.deepEqual(a[k],b[k],k+' frame '+a.i)};
before.forEach((f,i)=>same(f,after[i],['tick','x','z','view','pitch','stance','hp','ammo']));
doc.orchard=[before,after].map(x=>({frames:x.length,hidden:x.filter(f=>!f.visible).length}));
assert.ok(doc.orchard[0].hidden>0);assert.equal(doc.orchard[1].hidden,0);
const old=convert('R6-20261229-leaf1-B','B'),fresh=convert(t+'-blindB7','B');
old.forEach((f,i)=>same(f,fresh[i],['tick','x','z','view','pos','pitch','fov','read','hp','ammo']));
doc.equalPose=old.length;
async function main(){
 fs.mkdirSync(dir);
 const {chromium,env}=environment(),b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH});
 try{
 for(const width of [1440,390]){
  const p=await b.newPage({viewport:{width,height:width>1000?1050:844},serviceWorkers:'block'});
  p.on('pageerror',err=>doc.errors.push(err.message));
  await p.goto(pathToFileURL(src).href);
  const pick=p.locator('#choose button'),n=await pick.count();assert.ok(n>=10);
  for(let i=0;i<n;i++){
   await pick.nth(i).click();
   await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()))});
   if(!i)await p.screenshot({path:j(dir,'result-'+width+'.jpg'),quality:85});
   if(await pick.nth(i).innerText()==='站立观察'){
    // The viewer itself is tested at file://. Decode the exact local bytes
    // separately for pixel reads without turning off browser security.
    const imgs=await p.evaluate(()=>[...document.images].map(i=>i.getAttribute('src')));
    const raw=imgs.map(name=>{
     const source=path.resolve(q,name);
     assert.ok(source.startsWith(j(q,'evidence')+path.sep));
     return 'data:image/jpeg;base64,'+fs.readFileSync(source).toString('base64')
    });
    const delta=await p.evaluate(async raw=>{
     const pixel=img=>{const c=document.createElement('canvas');c.width=1024;c.height=576;
      const g=c.getContext('2d');g.drawImage(img,0,0);return g.getImageData(0,0,1024,576).data};
     const [u,v]=await Promise.all(raw.map(async src=>{const img=new Image();img.src=src;await img.decode();return pixel(img)}));let center=0,outside=0,n=0;
     for(let y=0;y<576;y++)for(let x=0;x<1024;x++){
      const dx=Math.abs(x-512),dy=Math.abs(y-288),i=(y*1024+x)*4;
      const d=Math.max(...[0,1,2].map(k=>Math.abs(u[i+k]-v[i+k])));
      if(dx<55&&dy<38){n++;center+=+(d>22)}
      if(dx>200||dy>140)outside+=+(d>22);
     }
     return {center,n,outside}
    },raw);assert.ok(delta.center>delta.n*.45&&delta.outside===0,JSON.stringify(delta));doc.window=delta;
   }
  }
  const oldText=await p.locator('#reading').innerText();await p.locator('#sample').press('ArrowRight');
  assert.notEqual(await p.locator('#reading').innerText(),oldText);
  await p.locator('summary').click();await p.locator('#summary a').first().waitFor();
  const refs=await p.evaluate(()=>[...document.links].map(l=>l.getAttribute('href')));
  for(let f of refs)assert.ok(fs.existsSync(path.resolve(q,f)),f);
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(overflow<=1);doc.views.push({width,n,overflow});await p.context().close()
 }
 assert.deepEqual(doc.errors,[]);
 }finally{await b.close();put(j(dir,'checks.json'),doc);console.log(doc)}
}
main().catch(e=>{console.error(e);process.exitCode=1});
