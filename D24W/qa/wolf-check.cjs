// Use the actual rendered scene transforms. No game flags or camera overrides in the delivered build.
const fs=require('node:fs'),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const [file,out]=process.argv.slice(2),html=fs.readFileSync(file,'utf8');
function sample(){
 const checks=[],traces=[],events=[],real=renderer.render,rad=180/PI;
 renderer.render=()=>{};sxMute=true;
 const check=(name,pass,metric)=>checks.push({name,pass,metric});
 const round=n=>+n.toFixed(5),rms=arr=>Math.sqrt(arr.reduce((sum,n)=>sum+n*n,0)/arr.length);
 const diff2=arr=>rms(arr.slice(2).map((v,i)=>v-2*arr[i+1]+arr[i]));
 const spread=arr=>Math.max(...arr)-Math.min(...arr);
 const yawOf=node=>{const v=node.getWorldDirection(V());return Math.atan2(v.x,v.z)};
 function render(hz,n,full=false){
  const limit=Math.floor(n*30/hz);
  while(sx.tick<limit&&!sxPage&&!sxHold)stepSX();
  sxAcc=(n*30/hz-limit)*SX_STEP;
  if(full)sxRender(1/hz);
  else{prepareMotionSX(1/hz);drawDutySX(sx,1/hz)}
 }
 try{
  for(const hz of [30,60,120]){
   const d=freshSX();beginSX(d);
   const guard=dutyActorsSX.get('guard'),man=dutyActorsSX.get('man');
   const speed=[],ys=[],idle=[],boots=[],steps=[];
   let maxTurn=0,prev,oldFeet,yaw=guard.root.rotation.y,turnMan=man.root.rotation.y;
   for(let n=1;n<=hz*13;n++){
    render(hz,n);
    const y=guard.head.getWorldPosition(V()).y,root=guard.root.position;
    if(n>hz&&n<hz*8)idle.push(y);
    const angle=guard.root.rotation.y;
    maxTurn=Math.max(maxTurn,Math.abs(vAngle(angle-yaw)),Math.abs(vAngle(man.root.rotation.y-turnMan)));
    yaw=angle;turnMan=man.root.rotation.y;
    if(n>=hz*10){
     const feet=guard.arms.map(o=>o.bootSX.getWorldPosition(V()));
     if(prev){
      speed.push(Math.hypot(root.x-prev.x,root.z-prev.z)*hz);
      boots.push(Math.min(...feet.map((v,k)=>Math.hypot(v.x-oldFeet[k].x,v.z-oldFeet[k].z)*hz)));
      steps.push(Math.max(...feet.map((v,k)=>Math.abs(v.y-oldFeet[k].y))))
     }
     prev=root.clone();oldFeet=feet;ys.push(y)
    }
    if(n%hz===0)traces.push(JSON.stringify([hz,sx.tick,sx.units,sx.seed]));
   }
   check('idle '+hz,spread(idle)<.016&&spread(idle)>.001,round(spread(idle)));
   check('travel '+hz,Math.max(...speed)<1.55&&Math.min(...speed)>1.41,[round(Math.min(...speed)),round(Math.max(...speed))]);
   check('head jitter '+hz,diff2(ys)<.009*(30/hz)**1.6,round(diff2(ys)));
   check('pivot '+hz,maxTurn*hz<10,round(maxTurn*rad));
   check('stance '+hz,boots.filter(n=>n<.16).length/boots.length>.74,round(boots.filter(n=>n<.16).length/boots.length));
   check('foot lift '+hz,Math.max(...steps)*hz<2.9,round(Math.max(...steps)));
   const before=guard.head.getWorldPosition(V());drawDutySX(sx,0);
   const drift=before.distanceTo(guard.head.getWorldPosition(V()));
   check('redraw '+hz,drift<1e-6,round(drift))
  }
  // A visible player enters the guard's peripheral view. Don't inject an alert or force AI state.
  const d=freshSX();Object.assign(d.player,{x:13.5,z:4.5,yaw:0,view:0,aim:1,prone:0,stance:0,pain:0});
  beginSX(d);
  const a=dutyActorsSX.get('guard'),e=sx.units.find(x=>x.id==='guard'),initial=a.rifle.position.y;
  const poses=[],streaks=[];
  // Sample actual ear tips in skull coordinates. This works for the old
  // combined mesh as well as the new hinged ears, even while turning.
  function tipSpan(){
   a.head.updateWorldMatrix(true,true);
   const inv=a.head.matrixWorld.clone().invert(),v=V();let wide=0;
   a.head.traverseVisible(m=>{
    if(!m.isMesh||m.material===outline)return;
    const local=inv.clone().multiply(m.matrixWorld),p=m.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(local);
     if(v.y>.70)wide=Math.max(wide,Math.abs(v.x))
    }
   });
   return round(wide)
  }
  for(let n=1;n<=100;n++){
   render(60,n,true);
   if(e.flash>0&&sxEffects.length){
    const from=V().fromBufferAttribute(sxEffects.at(-1).l.geometry.attributes.position,0);
    streaks.push(round(from.distanceTo(a.muzzle())))
   }
   const target=Math.atan2(sx.player.x-e.x,sx.player.z-e.z);
   const delta=node=>round(Math.abs(vAngle(yawOf(node)-target))*rad);
   poses.push({n,tick:sx.tick,mode:e.mode,head:delta(a.head),root:delta(a.root),tip:tipSpan(),lift:round(a.rifle.position.y-initial),aim:delta(a.rifle),flash:e.flash});
   if(n%2===0)traces.push(JSON.stringify([sx.tick,sx.units,sx.seed,sx.player.hp]))
  }
  for(const x of sxLog)if((x.detail?.who||x.detail)==='guard')events.push([x.type,x.tick]);
  const alert=poses.filter(p=>p.mode==='notice'),shot=poses.find(p=>p.flash>0);
  const lead=Math.max(0,...alert.map(p=>p.root-p.head)),lift=Math.max(0,...alert.map(p=>p.lift));
  check('recognition',alert.length>0&&!!shot,events);
  check('look first',lead>4,round(lead));
  const ears=[poses[0].tip,Math.min(...alert.map(p=>p.tip)),shot?.tip];
  check('listen then brace',ears[0]-ears[1]>.04&&ears[2]-ears[1]>.065,ears);
  check('ready before contact',lift>.085,round(lift));
  check('on target at shot',!!shot&&shot.aim<3&&shot.head<5,shot);
  check('tracer on barrel',streaks.length>=4&&Math.max(...streaks)<.005,streaks);
  return {checks,events,poses,traces};
 }finally{renderer.render=real}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date(2026,11,28,1)});await page.clock.pauseAt(new Date(2026,11,28,1,1));
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html.replace('/* SX QA SEAM */',()=> 'window.testWolf='+sample.toString()+';')}));
  await page.goto('http://wolf.local/');
  const {traces,...result}=await page.evaluate(()=>window.testWolf());
  const failed=result.checks.filter(c=>!c.pass);
  const doc={sha256:sha(html),driver:sha(fs.readFileSync(__filename)),state:sha(JSON.stringify(traces)),errors,...result};
  fs.writeFileSync(out,JSON.stringify(doc,null,1)+'\n',{flag:'wx'});
  console.log(doc.sha256,doc.state,doc.events,failed.length,failed,errors);
  if(failed.length||errors.length)process.exitCode=1
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=2});
