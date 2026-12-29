'use strict';
// R6.8  AW24 / AW26 / AW27 / AW28. The same tapes run on the old and new
// single pages. The observation seam only reads game state after rendering.
// node Quality/qa/r68hud.cjs archive
// node Quality/qa/r68hud.cjs D24R6|D24R68 <sha256> R6-<unique-id> [quick]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {environment}=require('../../GameChecker/core/run.cjs');
const {inputPolicy,isIsolated}=require('../../GameChecker/core/browser.cjs');
const {execute,parse}=require('../../GameChecker/core/play.cjs');
const {fileSha,sha}=require('../../GameChecker/core/model.cjs');
const {frozen}=require('../../GameChecker/portable/check.cjs');
const root=path.resolve(__dirname,'../..'),join=path.join,read=p=>JSON.parse(fs.readFileSync(p));
const [target,hash,id,mode]=process.argv.slice(2),old='1d203ee1c013127ad042b0d89ab8ef0834b9924bd2f3e6f17e788ac653d106d8';
const tree='c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8';
const tapes={AW24:['d534bc44-blind','A',16],AW26:['1d203ee1-blind','C',20],
 AW27:['1d203ee1-cross','D',4],AW28:['1d203ee1-blind','B',5]};
function tape(key){
 const [keyID,seat,end]=tapes[key],dir=join(root,'GameChecker/reports/R6-20261229-'+keyID,seat);
 const file=join(dir,'result.json'),r=read(file);
 assert.ok(r.empty&&r.sha256.startsWith(keyID.split('-')[0]));assert.deepEqual(r.errors,[]);
 const rows=r.rows.slice(1,end+1);assert.equal(rows.length,end);
 for(const x of rows){
  assert.deepEqual(parse(x.input),x.ops);
  assert.equal(fileSha(join(dir,x.file)),x.digest);
 }
 return {source:path.relative(root,file),receipt:fileSha(file),warmup:r.warmup,viewport:r.viewport,rows};
}
function archive(){
 const pages=join(root,'Quality/evidence');
 const ev=(key,file)=>{
  const dir=join(pages,'R6-20261229-'+key),m=read(join(dir,'manifest.json'));
  assert.ok(m.complete&&m.hash.startsWith(key.split('-')[0]));
  assert.equal(m.files[file],fileSha(join(dir,file)));return read(join(dir,file));
 };
 const previous=ev('d534bc44-feedbackA','decisions.json').find(x=>x.tick===1669&&x.code==='KeyF');
 assert.ok(previous.stance===1&&previous.low>.48&&previous.tip.includes('按 C'));
 const rows=read(join(pages,'R6-20261229092027-1d203ee1-suiteB9/Quality/evidence/R5-boxaligned/box.json'));
 assert.equal(rows.sha256,old);
 const a=rows.trials[0].rows[15].steps.find(x=>x.op.keys.includes('KeyF')).after;
 const c=ev('1d203ee1-closeC','decisions.json').find(x=>x.code==='KeyR'&&x.tick===1228);
 const b=ev('1d203ee1-closeB','retrace-B.json').frames[364];
 assert.ok(a.prone>.48&&a.state.includes('蹲行')&&a.tip.includes('按 C'));
 assert.ok(c.tip.includes('绷带还在'));
 assert.ok(b.read&&b.fov===54);
 const evidence=Object.fromEntries(Object.keys(tapes).map(k=>[k,tape(k).receipt]));
 console.log(JSON.stringify({old,evidence,AW24:[previous,a],AW26:c,AW27:tape('AW27').rows[2].file,
  AW28:{frame:b.i,read:b.read,fov:b.fov},note:'Historic evidence only. Live runs measure eye occlusion and focus indication.'}));
}
// This runs only inside the independent in-memory copy of the normal chapter.
function probe(){
 const frames=[];
 let tracking=false,geometry=false,n=0;
 const text=s=>document.querySelector(s)?.textContent||'';
 function rect(el){
  if(!el||!el.getClientRects().length)return null;
  const v=el.getBoundingClientRect();return [v.left,v.top,v.right,v.bottom];
 }
 const overlap=(a,b)=>a&&b&&a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
 function take(){
  const p=sx.player,f=document.querySelector('#sxFocus');
  const r={n,t:performance.now(),tick:sx.tick,stance:p.stance,low:p.prone,job:m6Job?.id||'',
   state:text('#sxState b'),tip:text('#sxTip'),cmd:text('#sxCmd'),listen:text('#sxListen'),hp:p.hp,
   roll:sx.bag.roll,wrap:p.wrap,press:p.press,read:sxFocus,fov:camera.fov,
   status:f?.getAttribute('aria-pressed'),ret:!document.querySelector('#sxRet').hidden,
   remaining:sxTipTime};
  if(!geometry)return r;
  const edge=sxHud.querySelector('.r68Edges'),outline=edge&&rect(edge);
  const corners=edge?[...edge.children]:[];
  const markerChecks=()=>{
   if(!outline||corners.length!==4)return false;
   const [x,y,u,v]=outline,style=getComputedStyle(edge);
   if(style.display==='none'||style.visibility!=='visible'||+style.opacity<=0||u-x<60||v-y<40)return false;
   if(Math.abs(x+u-innerWidth)>2||Math.abs(y+v-innerHeight)>2||x<0||y<0||u>innerWidth||v>innerHeight)return false;
   return corners.every((i,k)=>{
    const m=rect(i);if(!m)return false;
    const cs=getComputedStyle(i);
    const right=k===1||k===2,down=k>1;
    const sides=['Top','Right','Bottom','Left'].filter(s=>parseFloat(cs['border'+s+'Width'])>=2&&cs['border'+s+'Style']==='solid'&&cs['border'+s+'Color']==='rgb(255, 223, 152)');
    return m[2]-m[0]>=15&&m[3]-m[1]>=15&&cs.visibility==='visible'&&+cs.opacity>0&&
     Math.abs(right?m[2]-u:m[0]-x)<1&&Math.abs(down?m[3]-v:m[1]-y)<1&&sides.length===2&&
     sides.includes(right?'Right':'Left')&&sides.includes(down?'Bottom':'Top')
   })
  };
  r.marker=markerChecks();r.corners=corners.map(rect);
  if(!r.marker&&r.corners.some(Boolean))throw Error('Partial or misplaced reticle');
  const tip=rect(document.querySelector('#sxTip'));
  r.box=tip;
  r.conflicts=['sxState','sxTime','sxAmmo','sxTouch','sxPad','sxBook','sxListen','sxSense','sxCmd','sxRet']
    .filter(k=>overlap(tip,rect(document.getElementById(k))));
  r.inView=!!tip&&tip[0]>=0&&tip[1]>=0&&tip[2]<=innerWidth&&tip[3]<=innerHeight;
  // Project the two real eye nodes with margins matching rabbit.js, not the
  // avatar origin or a rectangle hardcoded to one orientation or viewport.
  const eyes2D=eyes.map(e=>{
   const pts=[];
   for(const x of [-.053,.053])for(const y of [-.081,.081])for(const z of [-.026,.026]){
    const q=V(x,y,z).applyMatrix4(e.matrixWorld).project(camera);
    pts.push([(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]);
   }
   const xx=pts.map(p=>p[0]),yy=pts.map(p=>p[1]);
   return [Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy)];
  });
  const front=V(0,0,1).transformDirection(head.matrixWorld);
  const toCamera=camera.position.clone().sub(V().setFromMatrixPosition(head.matrixWorld)).normalize();
  r.front=hero.visible&&front.dot(toCamera)>.65&&eyes2D.length===2&&
    eyes2D.every(b=>b[0]>=0&&b[1]>=0&&b[2]<=innerWidth&&b[3]<=innerHeight);
  r.eyes=eyes2D;
  r.masked=r.front&&eyes2D.some(b=>overlap(b,tip));
  return r;
 }
 function next(){n++;if(tracking&&!sxPage)frames.push(take());requestAnimationFrame(next)}
 window.hudReview68={take,frames,track:geo=>{tracking=true;geometry=geo},start:()=>requestAnimationFrame(next)};
}
async function run(){
 assert.ok(['D24R6','D24R68'].includes(target));assert.match(id,/^R6-[A-Za-z0-9-]+$/);
 assert.ok(!mode||mode==='quick');assert.equal(frozen(),tree);
 const entry=join(root,target,'dist/river.html'),url='http://play.invalid/index.html';
 const pageData=fs.readFileSync(entry,'utf8'),seam='/* SX QA SEAM */';
 assert.equal(fileSha(entry),hash);if(target==='D24R6')assert.equal(hash,old);
 assert.equal(pageData.split(seam).length,2);
 const html=pageData.replace(seam,()=>';('+probe.toString()+')();');
 const dir=join(root,'Quality/evidence',id),file=f=>join(dir,f);
 const source=Object.fromEntries(Object.keys(tapes).map(k=>[k,tape(k)]));
 const {env,chromium}=environment();
 fs.mkdirSync(dir);
 const doc={id,target,hash,tree,driver:fileSha(__filename),diagnostic:sha(html),mode:mode||'full',
  ...inputPolicy,started:new Date(),checks:[],errors:[],shots:[],trials:[]};
 const record=(id,ok,actual)=>{doc.checks.push({id,ok:!!ok,actual});if(!ok)console.error('FAIL',id,JSON.stringify(actual)?.slice(0,320))};
 const save=(name,obj)=>fs.writeFileSync(file(name),JSON.stringify(obj,null,1),{flag:'wx'});
 const rows=(name,data)=>fs.appendFileSync(file(name+'.jsonl'),data.map(r=>JSON.stringify(r)+'\n').join(''));
 save('config.json',{...doc,source});
 const browser=await chromium.launch({headless:true,executablePath:env.CHROME_PATH});
 assert.ok(isIsolated(browser));doc.browser=browser.version();
 async function trial(key,viewport,touch=false){
  const ref=source[key],view=viewport||ref.viewport,tag=key+'-'+view.width+'x'+view.height;
  const check=(name,ok,data)=>record(tag+'/'+name,ok,data);
  const ctx=await browser.newContext({viewport:view,deviceScaleFactor:1,hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  const inputs=[];
  let page;
  try{
   await ctx.route('**/*',r=>{
    if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html; charset=utf-8',body:html});
    doc.errors.push([tag,'unexpected request',r.request().url()]);return r.abort();
   });
   page=await ctx.newPage();page.setDefaultTimeout(12000);
   page.on('pageerror',e=>doc.errors.push([tag,e.message]));page.on('crash',()=>doc.errors.push([tag,'crash']));
   await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
   await page.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
   assert.equal(sha(await(await page.goto(url)).body()),doc.diagnostic);
   await page.clock.runFor(ref.warmup);
   assert.ok(await page.evaluate(()=>!localStorage.length&&!sessionStorage.length));
   await page.evaluate(()=>window.hudReview68.start());
   const take=()=>page.evaluate(()=>window.hudReview68.take());
   const snap=async name=>{
    const state=await take(),image=tag+'-'+name+'.jpg';
    const digest=sha(await page.screenshot({path:file(image),type:'jpeg',quality:90}));
    doc.shots.push({image,digest,state});return state;
   };
   const step=async (ops,desc)=>{
    const before=await take();
    await execute(page,ops);
    inputs.push({tag,desc,ops,before,after:await take()});
   };
   const tap=async sel=>{
    const el=page.locator(sel);await el.evaluate(e=>e.scrollIntoView({block:'center'}));
    const b=await el.boundingBox();assert.ok(b);
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
    inputs.push({tag,desc:sel,tap:b});
    await page.clock.runFor(100);
   };
   const play=(i)=>step(ref.rows[i-1].ops,'recorded group '+i);
   const track=(geo=false)=>page.evaluate(g=>window.hudReview68.track(g),geo);
   const all=()=>page.evaluate(()=>window.hudReview68.frames);
   if(key==='AW24'){
    for(let i=1;i<=13;i++)await play(i);
    await track();await play(14);
    const low=await snap('prone');
    check('denied-prone',low.stance===2&&low.low>.48&&!low.job&&low.tip.includes('伏得太低'),low);
    const ops=ref.rows[14].ops;
    assert.equal(ops[2].keys[0],'KeyF');
    await step(ops.slice(0,2),'C then wait 200 ms');
    const lifting=await snap('rising');
    check('transition',lifting.stance===1&&lifting.low>.48&&lifting.state.includes('起身')&&
      !lifting.tip.includes('按 C')&&!lifting.cmd.includes('F'),lifting);
    await step(ops.slice(2),'early F');
    const after=await snap('eligible');
    const sequence=(await all()).filter(f=>f.t>=lifting.t&&f.low>.48);
    check('denied-midpoint',sequence.length>0&&sequence.every(f=>!f.job&&!f.tip.includes('按 C')&&f.state.includes('起身')),
     {samples:sequence.length,first:sequence[0]});
    check('retry-ready',after.low<=.48&&after.state.includes('蹲行')&&!after.tip.includes('按 C')&&
     !after.tip.includes('起身')&&!after.job&&after.cmd.includes('掀开急救箱'),after);
    await step([ref.rows[15].ops[0]],'eligible F');
    const active=await snap('opening');
    check('opening',active.job==='meds'&&active.cmd.includes('掀开箱盖')&&!active.tip.includes('伏得太低'),active);
    await step(ref.rows[15].ops.slice(1),'wait for lid');
    const open=await snap('open');
    check('opened',!open.job&&open.cmd.includes('搜索急救箱'),open);
   }else if(key==='AW26'){
    for(let i=1;i<=18;i++)await play(i);
    await track();await play(19);
    const holding=await snap('press');
    check('holding',holding.roll===0&&holding.press>0&&holding.wrap===0,holding);
    await play(20);
    const released=await snap('release');
    check('release',released.roll===0&&released.press===0&&released.tip.includes('按压')&&!released.tip.includes('绷带'),released);
   }else if(key==='AW27'){
    await track(true);
    if(touch)await tap('[data-page="new"]');else if(viewport){
     const b=await page.locator('[data-page="new"]').boundingBox();
     await step([{x:b.x+b.width/2,y:b.y+b.height/2,ms:80,keys:[]}],'start');
    }else await play(1);
    await play(2);await play(3);
    const front=await snap('face');
    await play(4);await step(parse('wait 200'),'caption timeout');
    // The shorter 1280-wide explicit click ends at tick 143, one tick
    // before expiry. Keep the original input and inspect the trailing frames.
    await step(parse('wait 400'),'caption after expiry');
    const frames=await all(),opening='「过河，到白石教堂。」……这是最后的口令。';
    const visible=frames.filter(f=>f.tip===opening),facing=visible.filter(f=>f.front);
    check('text-and-time',front.tip===opening&&visible.length>288&&visible.at(-1).t-visible[0].t>=4700&&visible.at(-1).t-visible[0].t<4850&&
     frames.at(-1).tip!==opening,{count:visible.length,span:visible.at(-1)?.t-visible[0]?.t,first:visible[0]?.t,last:visible.at(-1)?.t});
    check('face-clear',facing.length>=20&&!facing.some(f=>f.masked),{n:facing.length,masked:facing.filter(f=>f.masked).length,
     first:facing.find(f=>f.masked)||front});
    check('safe-area',visible.length>0&&visible.every(f=>f.inView&&!f.conflicts.length),
      visible.find(f=>!f.inView||f.conflicts.length));
    if(touch){
     await tap('#sxFocus');const on=await snap('focus');
     check('touch-on',on.read&&on.status==='true'&&on.marker,on);
     await tap('#sxFocus');const off=await take();
     check('touch-off',!off.read&&off.status==='false'&&!off.marker,off);
    }else if(!viewport){
     await step(parse('b 220;b 100'),'wrap cancel');
     const stopped=await snap('wrap');
     check('wrap-control',stopped.roll===1&&stopped.wrap===0&&stopped.tip.includes('绷带还在'),stopped);
    }
   }else{
    await play(1);await play(2);await track(true);await play(3);
    const before=await snap('before');
    await play(4);const on=await snap('on');
    await play(5);const stable=await snap('hold');
    check('read-indication',!before.marker&&on.read&&on.marker&&stable.marker&&stable.read&&!stable.ret&&
     stable.status==='true'&&stable.listen.includes('细看'),{before,on,stable});
    const frames=(await all()).filter(r=>r.t>before.t&&r.read);
    check('steady-fov',frames.length>=50&&frames.every(f=>Math.abs(f.fov-before.fov)<=.1)&&before.fov===54,
      {count:frames.length,first:frames[0],last:frames.at(-1)});
    await step(parse('x 160;wait 240'),'aim cancels focus');
    const aim=await snap('aim');
    check('aim-restored',!aim.read&&!aim.marker&&aim.ret&&aim.status==='false',aim);
   }
   const frames=await all();rows('frames',frames.map(f=>({tag,...f})));
   doc.trials.push({tag,touch,view,frames:frames.length,inputs:inputs.length});
   console.log(tag,inputs.length,frames.length);
  }finally{rows('inputs',inputs);await ctx.close()}
 }
 try{
  const tasks=mode==='quick'?[['AW27'],['AW28']]:[['AW24'],['AW26'],['AW28'],['AW27'],
   ['AW27',{width:1280,height:720}],['AW27',{width:320,height:640},true],['AW27',{width:640,height:320},true]];
  for(const args of tasks){
   try{await trial(...args)}catch(e){doc.errors.push([args[0],e.stack]);console.error(e.stack)}
  }
  assert.equal(fileSha(entry),hash);assert.equal(frozen(),tree);
 }finally{
  await browser.close();doc.finished=new Date();save('checks.json',doc);
  save('manifest.json',{id,hash,driver:doc.driver,tree,files:Object.fromEntries(fs.readdirSync(dir).map(f=>[f,fileSha(file(f))]))});
 }
 const failed=doc.checks.filter(v=>!v.ok).map(v=>v.id);
 console.log(id,doc.checks.length,'checks',failed.length,'failed',doc.errors.length,'errors',failed);
 if(doc.errors.length)process.exitCode=2;else if(failed.length)process.exitCode=1
}
if(target==='archive')archive();else run().catch(e=>{console.error(e);process.exitCode=2});
