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
const paths=require('../../GameChecker/adapters/animwar-m3/paths.cjs');
const {isDeepStrictEqual:same}=require('node:util');
const {env,chromium}=environment();assert.match(hash,/^[a-f0-9]{64}$/);assert.equal(fileSha(page),hash);
assert.equal(frozen(),'c7da5c495d3b846b13f34436bbf93208b47dda32f8f2654678b1aaddb0ba86e8');
const out=j(e,'R6-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+hash.slice(0,8)+'-suitePaths');
fs.mkdirSync(out);console.log(out);
const t=paths.run.toString().replaceAll('\r\n','\n'),seam='/* SX QA SEAM */';
const observer=String.raw`
 const rawDraw=renderer.render.bind(renderer);
 let submit=false,arrows=0;
 renderer.render=(...args)=>{if(submit)rawDraw(...args)};
 function measure(frame,stage,key,p){
   const before=sxAcc,draw=stage==='原地转向'||stage==='转回原向';
   arrows=draw?arrows+1:0;
   submit=!!window.snapR6&&[1,24,48].includes(arrows);sxAcc=SX_STEP;sxRender(SX_STEP);sxAcc=before;
   hero.updateWorldMatrix(true,true);
   const q=camera.getWorldDirection(V());
   frame.r6={eye:camera.position.toArray(),view:p.view,yaw:p.yaw,pitch:p.pitch,stance:p.stance,
      root:hero.position.toArray(),orientation:hero.quaternion.toArray(),visible:hero.visible,fov:camera.fov,
      optical:Math.atan2(q.x,q.z),inclination:Math.asin(-q.y),roll:camera.quaternion.toArray()};
   if(submit){
    frame.r6.image=renderer.domElement.toDataURL('image/jpeg',.85);submit=false;
   }
 }
`;
function mount(idle){
 let code=t.replace("const cases=[],review=[];",()=>observer+"\n const cases=[],review=[];")
   .replace('energy:round(p.energy)});','energy:round(p.energy)});measure(frames.at(-1),stage,input,p);');
 if(idle)code=code.replace("inputSX(key);\n     try{","if(!key.startsWith('Arrow'))inputSX(key);\n     try{")
  .replace('finally{inputSX(key,false)}',"finally{if(!key.startsWith('Arrow'))inputSX(key,false)}");
 return code;
}
const info={hash,tree:frozen(),driver:fileSha(__filename),fixture:fileSha(require.resolve('../../GameChecker/adapters/animwar-m3/paths.cjs')),...inputPolicy,checks:[]};
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x)),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
async function collect(b,name,code){
 const html=fs.readFileSync(page,'utf8');assert.equal(sha(html),hash);
 const body=html.replace(seam,()=>';window.snapR6='+(name==='look')+';window.doMeasure='+code+';');
 const c=await b.newContext({viewport:{width:1120,height:680},serviceWorkers:'block'}),url='http://checker.invalid/index.html',errors=[];
 try{
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  await c.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html;charset=utf-8',body}):r.abort());
  await p.goto(url);const data=await p.evaluate(()=>window.doMeasure());assert.deepEqual(errors,[]);
  assert.equal(data.cases.length,20);
  if(name==='look')for(const row of data.cases){
   const frames=row.frames.filter(f=>f.r6?.image);
   assert.equal(frames.length,3);assert.match(row.id,/^[a-z0-9-]+$/);
   for(const f of frames){
    const file=row.id+'-'+f.step+'.jpg',src=f.r6.image;
    assert.ok(src.startsWith('data:image/jpeg;base64,'));
    fs.writeFileSync(j(out,file),Buffer.from(src.split(',')[1],'base64'),{flag:'wx'});
    f.r6.image={file,sha256:fileSha(j(out,file))};
   }
  }
  put(j(out,name+'.json'),{sha256:hash,injected:sha(body),errors,data});
  return data.cases;
 }finally{await c.close()}
}
withWorkspace(home,j(root,'.m9-work'),async()=>{
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  info.browser=b.version();
  const plain=await collect(b,'plain',t),look=await collect(b,'look',mount(false)),control=await collect(b,'quiet',mount(true));
  for(const [i,row] of look.entries()){
   const idle=control[i],before=plain[i];assert.equal(before.id,row.id);assert.equal(idle.id,row.id);
   const [a,b,c]=row.turn,range=row.frames.slice(a,c+1),start=range[0],eye=start.r6;
   assert.equal(b-a,24);assert.equal(c-b,24);
   const max=fn=>Math.max(...range.map((f,i)=>Math.abs(fn(f,i))));
   const metrics={id:row.id,kind:row.kind,start:a,peak:b,last:c,steps:range.length,
      sameWorld:same(row.frames.map(({r6,...v})=>v),before.frames),sameInputs:same(row.inputs,before.inputs),
      sum:row.frames[b].r6.view-eye.view,
      integration:max((f,k)=>f.r6.view-eye.view+1.94*Math.min(k,48-k)/30),
      optical:max(f=>angle(f.r6.optical-f.r6.view)),pitch:max(f=>angle(f.r6.inclination-f.r6.pitch)),
      roll:max(f=>{const [x,y,z,w]=f.r6.roll;return 2*(x*y+w*z)}),
      body:max(f=>angle(f.r6.yaw-eye.yaw)),travel:max(f=>Math.hypot(f.x-start.x,f.z-start.z)),
      root:max((f,k)=>dist(f.r6.root,idle.frames[a+k].r6.root)),
      rotation:max((f,k)=>dist(f.r6.orientation,idle.frames[a+k].r6.orientation)),
      quiet:max((f,k)=>angle(idle.frames[a+k].r6.view-eye.view)),
      fov:max(f=>f.r6.fov-eye.fov),returned:angle(row.frames[c].r6.optical-eye.optical)};
   const checks={sameWorld:metrics.sameWorld&&metrics.sameInputs,direction:metrics.integration<1e-7&&metrics.optical<1e-7&&metrics.pitch<1e-7,
      body:metrics.body<1e-7&&metrics.travel<1e-7,model:metrics.root<1e-7&&metrics.rotation<1e-7&&metrics.quiet<1e-7,
      horizon:metrics.roll<1e-7&&metrics.fov<1e-7&&Math.abs(metrics.returned)<1e-7};
   const ok=Object.values(checks).every(Boolean);
   info.checks.push({metrics,checks,ok});if(!ok){console.log(row.id,checks);process.exitCode=1}
  }
 }finally{await b.close()}
 put(j(out,'checks.json'),info);fs.copyFileSync(__filename,j(out,'driver.cjs'));
 put(j(out,'manifest.json'),Object.fromEntries(fs.readdirSync(out).map(f=>[f,fileSha(j(out,f))])));
 console.log('Passed',info.checks.filter(c=>c.ok).length,'/',info.checks.length);
},{isolateTemp:true}).catch(e=>{console.error(e.stack);process.exitCode=2});

