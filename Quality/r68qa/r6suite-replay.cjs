'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const {environment}=require('../../GameChecker/core/run.cjs');
const {frozen,home}=require('../../GameChecker/portable/check.cjs');
const {fileSha,sha,read,put}=require('../../GameChecker/core/model.cjs');
const {inputPolicy}=require('../../GameChecker/core/browser.cjs');
const root=path.dirname(home),j=path.join,e=j(root,'Quality/evidence');
const [hash,privatePage]=process.argv.slice(2);
const page=privatePage?fs.realpathSync(path.resolve(root,privatePage)):j(root,'D24R68/dist/river.html');
if(privatePage)assert.ok(page.startsWith(fs.realpathSync(j(root,'.m9-work'))+path.sep)&&path.basename(page)==='river.html');
const {withWorkspace}=require('../../GameChecker/core/storage.cjs');
const {parse}=require('../../GameChecker/core/play.cjs');
assert.equal(fileSha(page),hash);assert.equal(frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const {env,chromium}=environment(),out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suiteReplay');
fs.mkdirSync(out);console.log(out);
function mount(){
 let t=+location.hash.slice(1),moving=false,hits=[];sxMute=true;renderer.render=()=>{};
 const move=moveSX,blocked=bodyBlockedSX;
 moveSX=function(){moving=true;try{return move(...arguments)}finally{moving=false}};
 bodyBlockedSX=function(){const h=blocked(...arguments);if(h&&moving)hits.push(h.id||'edge');return h};
 window.observe=(args)=>{
  const {seq,i,ms}=args,start=Math.floor(t/16),end=Math.floor((t+=ms)/16),rows=[];
  for(let f=start+1;f<=end;f++){
   const before=sx.tick;hits=[];frameSX(1000+f*16);
   if(before===sx.tick&&f!==end)continue;
   const p=sx.player,n=v=>Math.round(v*1e6)/1e6;
   rows.push({seq,i,f,tick:sx.tick,keys:[...sxKeys],x:n(p.x),z:n(p.z),view:n(p.view),yaw:n(p.yaw),stance:p.stance,dive:n(p.dive),hp:n(p.hp),road:sx.bag.road,page:sxPage,hits,visible:hero.visible,cmd:$('#sxCmd').textContent});
  }
  return rows;
 };
}
async function play(b,version,file,digest,folder,last,phase){
 const data=read(j(folder,'result.json')),url='http://play.invalid/index.html',html=fs.readFileSync(file,'utf8');
 assert.equal(sha(html),digest);
 const body=html.replace('/* SX QA SEAM */',()=>';('+mount.toString()+')();');
 const ctx=await b.newContext({viewport:data.viewport,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[],log=[];
 try{
  p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
  await p.route('**/*',r=>r.request().url()===url?r.fulfill({body,contentType:'text/html;charset=utf-8'}):r.abort());
  await p.goto(url+'#'+phase);
  for(const row of data.rows.slice(1,last+1)){
   assert.deepEqual(parse(row.input),row.ops);assert.equal(fileSha(j(folder,row.file)),row.digest);
   for(const [i,op] of row.ops.entries()){
    if(op.x!==undefined)await p.mouse.click(op.x,op.y);
    for(const k of op.keys||[])await p.keyboard.down(k);
    log.push(...await p.evaluate(a=>observe(a),{seq:row.seq,i,ms:op.ms}));
    for(const k of [...op.keys||[]].reverse())await p.keyboard.up(k);
   }
  }
  assert.deepEqual(errors,[]);
  return {version,digest,body:sha(body),errors,log};
 }finally{await ctx.close()}
}
withWorkspace(home,j(root,'.m9-work'),async()=>{
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 const summary={tree:frozen(),driver:fileSha(__filename),...inputPolicy,hash,results:[]};
 try{
  for(const [tape,name,n,phase] of [['Q5-blind','C',10,4],['QX-blind','B',50,0],['Q0-blind','A',25,4]]){
   const dir=j(home,'reports',tape,name),a=await play(b,'A',j(root,'D24R/dist/river.html'),'9a92351729e596f2a210b6799f0d88224f2d6a6ee9dd0b34ce30043ac2d045fe',dir,n,phase),beta=await play(b,'B',page,hash,dir,n,phase);
   put(j(out,tape+'.json'),{a,b:beta});const i=a.log.findIndex((r,i)=>['f','tick','x','z','hp','view'].some(k=>r[k]!==beta.log[i]?.[k]));
   const divergence=i<0?null:{a:a.log.slice(i-1,i+1),b:beta.log.slice(i-1,i+1)};
   const v={tape,name,reference:fileSha(j(dir,'result.json')),divergence,final:[a.log.at(-1),beta.log.at(-1)]};
   console.log(JSON.stringify(v));summary.results.push(v);
  }
 }finally{await b.close()}
 put(j(out,'checks.json'),summary);
},{isolateTemp:true}).catch(e=>{console.error(e.stack);process.exitCode=2});


