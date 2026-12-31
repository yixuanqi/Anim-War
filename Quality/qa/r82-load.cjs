'use strict';
// Check the arms during the lift, then all contacts during the walk. Floor
// penetration and material-point slip are checked by v23/gait-scan separately.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {parseArgs}=require('node:util');
const {open,candidate,batch,put,launch,fileSha}=require('../../GameChecker/campaign/input.cjs');
const {route,waypoints}=require('../../GameChecker/v23/gait-scan.cjs');

async function measure({urls,points,pain,shots}){
  const [{tableau},checks]=await Promise.all([import(urls.stage),import(urls.contact)]);
  const canvas=document.createElement('canvas'),stage=await tableau(canvas);
  const {T,parts:{party,bed,rails,mat,cushion,cover}}=stage;
  const [rear,front,patient]=party;
  // The tableau is a fresh fixture. Pass the pain that field.mjs supplies
  // from the player's body in production, without using a game save.
  rear.a.userData.pain=pain;
  const frames=[],grasp=[],counts={},first={},pictures=[];
  const pairs=[];
  const pair=(id,a,b,options={})=>{
    if(!a?.isMesh||!b?.isMesh)throw Error('missing mesh '+id);
    pairs.push({id,a,b,options:{tolerance:.002,...options}});
  };
  const poles=bed.children.filter(o=>['rail-1','rail1','spreader','stirrup'].includes(o.name));
  if(poles.length!==8)throw Error('missing litter support');
  for(const [i,who] of party.entries()){
    const [left,right]=who.sides;
    for(const key of ['palm','sole','vamp'])pair('self.'+key+'.'+i,left[key],right[key]);
    for(const [j,s] of who.sides.entries()){
      const id=i+'.'+j;
      pair('face.hand.'+id,who.head,s.palm);
      pair('self.forehead.'+id,who.head,s.fore);
      for(const part of ['palm','upper','fore','vamp','sole']){
        pair('cover.'+part+'.'+id,s[part],cover,{openB:true});
        pair('mat.'+part+'.'+id,s[part],mat);
      }
      if(who===patient)continue;
      const wrap=bed.children.find(o=>o.name==='binding'&&
        Math.abs(o.position.x-(j===0?.4:-.4))<.001&&Math.abs(o.position.z-(i===0?-.08:-2.49))<.001);
      const fingers=s.palm.getObjectByName('curl'+(j===0?-1:1));
      pair('wrap.hand.'+id,s.palm,wrap);
      pair('wrap.fingers.'+id,fingers,wrap);
      for(const part of ['sole','vamp'])for(const [k,pole] of poles.entries())
        pair('pole.'+part+'.'+id+'.'+k,s[part],pole);
      for(const part of ['palm','fore']){
        for(const [k,leg] of who.a.userData.legs.entries()){
          pair('self.thigh.'+part+'.'+id+'.'+k,s[part],leg.thigh);
          pair('self.calf.'+part+'.'+id+'.'+k,s[part],leg.calf);
        }
        pair('patient.head.'+part+'.'+id,s[part],patient.head);
      }
    }
    pair('mat.head.'+i,who.head,mat);
    pair('pillow.head.'+i,who.head,cushion,{tolerance:.014});
    pair('cover.head.'+i,who.head,cover,{openB:true});
  }
  const stats={pairs:pairs.length,maxGap:0,maxDrift:0,maxStretch:0,maxOffset:0,
    maxJump:0,maxPitch:0,maxRoll:0};
  const record=(id,frame,detail)=>{
    counts[id]=(counts[id]??0)+1;
    first[id]??={frame,time:stage.duration+frame/30,at:points[frame-1]??{label:'lift',x:-6,z:4.5},detail};
  };
  function armLengths(frame){
    for(const [i,carrier] of [rear,front].entries()){
      const {arms,skin}=carrier.a.userData;
      for(const [j,s] of carrier.sides.entries()){
        const {shoulder,elbow,paw}=arms.find(k=>k.paw===s.palm);
        // Fixed shoulder-elbow and elbow-palm lengths from the actor rig.
        const stretch=(Math.abs(shoulder.distanceTo(elbow)-.287)+
          Math.abs(elbow.distanceTo(paw.position)-.303))*skin.scale.y;
        stats.maxStretch=Math.max(stats.maxStretch,stretch);
        if(stretch>.001)record('stretch.'+i+'.'+j,frame,stretch);
      }
    }
  }
  const v=(...xyz)=>new T.Vector3(...xyz);
  try{
    stats.liftFrames=stage.duration*30;
    for(let frame=-stats.liftFrames;frame<0;frame++){
      stage.pose(stage.duration+frame/30);
      armLengths(frame);
    }
    for(let frame=0;frame<=points.length;frame++){
      const time=stage.duration+frame/30,at=points[frame-1];
      stage.pose(time,at);
      armLengths(frame);
      const {x,z}=rear.a.position,tail=front.a.position;
      if(at&&Math.hypot(at.x-x,at.z-z)>.001||Math.hypot(tail.x-x,tail.z-z+2.63)>.001)
        record('root',frame,{x,z,front:tail.toArray()});
      const grips=[];
      for(const [i,carrier] of [rear,front].entries()){
        const {torso}=carrier.a.userData;
        stats.maxRoll=Math.max(stats.maxRoll,Math.abs(torso.rotation.z));
        for(const [j,s] of carrier.sides.entries()){
          const anchor=v(j===0?.4:-.4,.059,i===0?-.08:-2.49).applyMatrix4(bed.matrixWorld);
          const g=checks.grip(s.palm,rails[1-j],{allowGap:.025,tolerance:.002,anchor,maxDrift:.09});
          if(g.hit)record('grip.'+i+'.'+j,frame,g);
          stats.maxGap=Math.max(stats.maxGap,g.gap);stats.maxDrift=Math.max(stats.maxDrift,g.drift);
          grips.push(g);
        }
      }
      for(const {id,a,b,options} of pairs){
        const result=checks.intersect(a,b,options);
        if(result.hit)record(id,frame,result);
      }
      const local=bed.position.clone().sub(rear.a.position);
      const offset=Math.hypot(local.x,local.z),pitch=bed.rotation.x;
      const jump=frame?local.distanceTo(v(...frames[frame-1].local)):0;
      stats.maxOffset=Math.max(stats.maxOffset,offset);
      stats.maxPitch=Math.max(stats.maxPitch,Math.abs(pitch));
      stats.maxJump=Math.max(stats.maxJump,jump);
      if(offset>.07||jump>.04||Math.abs(pitch)>.035)record('load',frame,{offset,jump,pitch});
      grasp.push({time,grips});
      frames.push({time,label:at?.label??'lift',local:local.toArray(),pitch,
        grips:grips.map(({gap,drift})=>[gap,drift])});
      for(const [i,view] of shots)if(frame===i){
        stage.draw(view);
        pictures.push({frame,view,data:canvas.toDataURL('image/jpeg',.94).split(',')[1]});
      }
    }
    const motion=checks.sequence(grasp,{maxSpanChange:.09,maxJump:.14});
    for(const issue of motion.issues)if(issue.kind==='jump'||issue.kind==='span')
      record('team.'+issue.kind,issue.index,issue);
    // Require observable side transfer, repeated vertical beats on the
    // straight and dissipation of horizontal inertia during the final halt.
    const leg=name=>frames.filter(f=>f.label===name);
    stats.lateral=Math.max(...leg('strafe').map(f=>Math.abs(f.local[0])));
    const straight=leg('seams').map(f=>f.local[1]);
    stats.heave=Math.max(...straight)-Math.min(...straight);
    stats.beats=0;
    let trough=straight[0],crest=trough,up=false;
    for(const height of straight){
      if(up&&crest-height>.0015){stats.beats++;trough=height;up=false}
      if(!up&&height-trough>.0015){crest=height;up=true}
      crest=Math.max(crest,height);trough=Math.min(trough,height);
    }
    const halt=leg('halt').map(f=>Math.hypot(f.local[0],f.local[2]));
    stats.braking=Math.max(...halt);stats.settled=halt.at(-1);
    if(stats.lateral<.004)record('lateral',frames.findIndex(f=>f.label==='strafe'),stats.lateral);
    if(stats.beats<3)record('rhythm',frames.findIndex(f=>f.label==='seams'),stats.beats);
    if(stats.braking<.004||stats.settled>.008)
      record('halt',frames.length-1,{peak:stats.braking,final:stats.settled});
    if(!Object.values(stats).every(Number.isFinite))throw Error('invalid load trace');
    return {frames,stats,counts,first,pictures,pass:!Object.keys(counts).length};
  }finally{stage.close()}
}

async function main(){
  const {positionals,values}=parseArgs({allowPositionals:true,options:{
    report:{type:'boolean'},fast:{type:'boolean'},pain:{type:'string',default:'.27'}
  }});
  assert.equal(positionals.length,1);
  const file=candidate(positionals[0]),pain=Number(values.pain);
  assert(pain>=0&&pain<=1);
  const out=values.report?batch('load'):null;
  if(out)console.log(out);
  const points=waypoints(route),urls={};
  const report={sha:fileSha(file),pain,fps:30,route,errors:[],modules:{test:fileSha(__filename),
    route:fileSha(require.resolve('../../GameChecker/v23/gait-scan.cjs'))}};
  for(const [key,path] of Object.entries({stage:'../../GameChecker/v23/stage.mjs',
    contact:'../../GameChecker/v22/contact.mjs'})){
    const source=require.resolve(path);
    report.modules[key]=fileSha(source);
    urls[key]='data:text/javascript;base64,'+fs.readFileSync(source).toString('base64');
  }
  const shots=out&&!values.fast?[[22,'front'],[49,'low'],[73,'hands'],[81,'high'],
    [116,'side'],[128,'sleeve'],[161,'boots'],[219,'low']]:[];
  let browser;
  try{
    browser=await launch();
    const ctx=await browser.newContext({serviceWorkers:'block',offline:true,viewport:{width:960,height:600}});
    const page=await open(ctx,file,report);
    await page.locator('#hike').waitFor({state:'visible'});
    const {pictures,...result}=await page.evaluate(measure,{urls,points,pain,shots});
    await ctx.close();
    Object.assign(report,result);
    assert.equal(report.frames.length,points.length+1);
    assert.deepEqual(report.errors,[]);assert.equal(report.sha,fileSha(file));
    assert.equal(pictures.length,shots.length);
    report.pictures=pictures.map(({frame,view,data})=>{
      const name=view+'-'+frame+'.jpg',bytes=Buffer.from(data,'base64');
      assert(bytes.length>6000,'empty '+name);
      return {frame,view,name,sha:put(out,name,bytes)};
    });
    process.exitCode=report.exitCode=report.pass?0:1;
    const {sha,pass,stats,counts,first,exitCode}=report;
    console.log(JSON.stringify({sha,pass,pain,frames:report.frames.length,stats,counts,
      first:Object.entries(first).sort((a,b)=>a[1].frame-b[1].frame)[0]??null,exitCode}));
  }catch(e){
    process.exitCode=report.exitCode=2;report.pass=false;
    report.failure=String(e.stack||e).slice(0,1200);console.error(report.failure);
  }finally{
    await browser?.close();
    if(out)console.log('result.json',put(out,'result.json',JSON.stringify(report)+'\n'));
  }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=2});
