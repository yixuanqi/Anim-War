'use strict';
// Sample the unsteered chapter. The QA seam supplies a fixed inspection lens;
// it never moves an actor, sets a pose, changes time of day or forces an event.
const {environment}=require('../../GameChecker/core/run.cjs');
const {chromium,env}=environment();
Object.assign(process.env,env);
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fileSha}=require('../../GameChecker/core/model.cjs');
const root=path.resolve(__dirname,'../..'),target=process.argv[2]||'D24R71';
assert.ok(['D24R69','D24R71','.m9-work/r71-art'].includes(target));
const file=path.join(root,target,'dist/river.html'),hash=fileSha(file);
assert.equal(hash,require(path.join(root,target,'build.json')).hash);
const id='R71-'+hash.slice(0,8)+'-art-'+Date.now();
const dir=path.join(root,target.startsWith('.')?'.m9-work':'Quality/evidence',id);
const out={id,hash,driver:fileSha(__filename),checks:[],errors:[],frames:[]};
const check=(name,ok)=>out.checks.push({name,ok:!!ok});
fs.mkdirSync(dir);console.log(dir);
function probe(){
 window.inspectCamp=()=>{
  beginSX(freshSX());
  const shots=[],checks={};
  const lens=new T.PerspectiveCamera(42,camera.aspect,.075,350);
  function snap(key,eye,at){
   lens.position.set(...eye);lens.lookAt(...at);lens.updateProjectionMatrix();
   sun.position.x=at[0]-23;sun.position.z=at[2]+18;sun.target.position.set(at[0],0,at[2]);
   renderer.render(scene,lens);
   const staff=sx.units.map(e=>{
    const a=dutyActorsSX.get(e.id),tools=Object.entries(a.kit7||{}).filter(([,v])=>v.visible).map(([k])=>k);
    return [e.id,e.pose,tools];
   }).filter(([,pose,t])=>t.length||pose.endsWith('7'));
   const chief=dutyActorsSX.get('guard'),cook=dutyActorsSX.get('cook7'),die=dutyPropsSX.die7;
   if(key==='eat'&&chief.kit7?.bowl){
    const bowl=chief.kit7.bowl;
    checks.grip=chief.arms.map(a=>bowl.position.distanceTo(a.paw.position));
    checks.meals=[...dutyActorsSX.values()].filter(a=>a.kit7?.bowl?.visible).length;
   }
   if((key==='cook'||key==='stir')&&cook?.kit7?.ladle){
    const ladle=cook.kit7.ladle,tip=ladle.localToWorld(V(0,-.356,.426));
    checks[key]={socket:ladle.position.distanceTo(cook.arms[1].paw.position),
     gap:Math.hypot(tip.x+12.15,tip.z-12.47),level:tip.y-heightSX(-12.15,12.47),position:tip.toArray()};
   }
   if(key==='six'&&die){
    checks.six=V(0,-1,0).applyQuaternion(die.quaternion).y;
    checks.foot=die.position.y-.087;
   }
   const cast=renderer.domElement.toDataURL('image/jpeg',.94);
   shots.push({key,tick:sx.tick,staff,cast,dice:dutyPropsSX.die7?.visible});
  }
  const obstacles=[[-12.15,12.47],[-5.695,12.5],[-12.15,11.36],[-6.86,12.5],[-4.53,12.5]]
   .map(([x,z])=>blockSX(x,z,1.98,.42)?.id||'');
  checks.vision=[[-12.15,12.47],[-5.695,12.5]].flatMap(([x,z])=>[.66,1.55].map(h=>{
   const y=heightSX(x,z)+h;return traceSX(V(x,y,z-1.2),V(x,y,z+1.2)).id
  }));
  checks.badge=[
   ['officer7','军帽3','肩章少尉'],['corporal7','肩章下士'],['guard','肩章中士'],
   ['scout7','侦察兵的草叶伪装'],['medic7','急救挎包','救护袖标'],
   ['cook7','炊事围裙','肩章上等兵'],['clerk','军需员的圆眼镜'],['man','辎重兵绑绳']
  ].map(([id,...parts])=>[id,parts.every(name=>dutyActorsSX.get(id)?.root.getObjectByName(name)?.visible)]);
  const progress={};
  for(let i=1;i<=2700;i++){
   stepSX();
   const q=sx.units[0],cook=sx.units[12],med=sx.units[13],officer=sx.units.find(e=>e.id==='officer7');
   const record=(key,ok,when,eye,at)=>{
    if(!ok)return;
    progress[key]=(progress[key]||0)+1;
    if(progress[key]===when){sxRender(0);snap(key,eye,at)}
   };
   const atTable=(key,ok,when)=>record(key,ok,when,[-5.63,2.92,16.1],[-5.71,1.13,12.45]);
   record('wide',true,32,[-10.2,9.5,21.25],[-7.56,1.16,9.95]);
   record('cook',cook?.pose==='stir7',30,[-14.37,2.94,15.21],[-12.11,1.21,11.98]);
   record('stir',cook?.pose==='stir7',58,[-14.37,2.94,15.21],[-12.11,1.21,11.98]);
   record('medic',med?.pose==='dress7',60,[-6.8,2.98,7.62],[-4.16,1.05,4.6]);
   record('chief',true,90,[12.5,2.57,5.1],[9,1.28,3]);
   if(officer){
    record('brief',true,59,[-17.5,5.38,14.5],[-17.6,1.21,8.14]);
    record('officer',true,60,[officer.x-4,2.78,officer.z+.42],[officer.x,1.28,officer.z]);
    record('clerk',true,63,[11.06,2.67,-.94],[15,1.27,0]);
    record('corporal',true,61,[-14.7,3.21,6.77],[-18.5,1.24,6.56]);
    record('scout',true,62,[-15.3,3.21,10.49],[-18.5,1.24,10.06]);
   }
   atTable('serve',cook?.pose==='serve7',1);
   atTable('eat',q?.pose==='eat7',90);
   atTable('rest',q?.pose==='rest7',220);
   atTable('dice',q?.pose==='dice7'&&cook?.pose==='dice7',73);
   atTable('diceB',q?.pose==='dice7'&&cook?.pose==='dice7',133);
   atTable('six',q?.pose==='dice7'&&cook?.pose==='dice7'&&sx.camp7?.elapsed===270,1);
   if(progress.six)break;
  }
  return {obstacles,shots,progress,checks,valid:validSX(sx)}
 }
}
async function run(){
 const b=await chromium.launch({headless:true,executablePath:env.CHROME_PATH,args:['--enable-unsafe-swiftshader']});
 try{
  const ctx=await b.newContext({viewport:{width:1040,height:610},serviceWorkers:'block'}),p=await ctx.newPage();
  p.on('pageerror',e=>out.errors.push(e.message));
  const text=fs.readFileSync(file,'utf8'),marker='/* SX QA SEAM */';assert.equal(text.split(marker).length,2);
  const url='https://animwar.invalid/river.html';
  await p.route('**/*',route=>route.request().url()===url?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:text.replace(marker,()=> '('+probe.toString()+')();')}):route.abort());
  await p.clock.install({time:new Date('2026-01-01T00:00:00Z')});await p.clock.pauseAt(new Date('2026-01-01T00:00:02Z'));
  await p.goto(url);await p.clock.runFor(160);
  const {obstacles,shots,progress,checks,valid}=await p.evaluate(()=>inspectCamp());
  out.obstacles=obstacles;out.progress=progress;out.measurements=checks;
  for(const {cast,...frame} of shots){
   const image=path.join(dir,frame.key+'.jpg');
   fs.writeFileSync(image,Buffer.from(cast.split(',')[1],'base64'));
   out.frames.push({...frame,sha:fileSha(image)})
  }
  const at=(key,id,prop)=>shots.find(f=>f.key===key)?.staff.some(([n,,t])=>n===id&&t.includes(prop));
  check('furniture stops movement, work positions remain clear',obstacles.join()==='stove7,table7,,,');
  check('furniture blocks a low ray and clears the eye line',checks.vision.join()==='stove7,,table7,');
  check('eight rank and service configurations',checks.badge.every(([,ok])=>ok));
  const {cook,stir,grip,meals,six,foot}=checks;
  check('ladle anchored and stirring within pot',cook&&stir&&[cook,stir].every(sample=>
   sample.socket<.001&&sample.gap<.33&&Math.abs(sample.level-.96)<.075)&&
   Math.hypot(...stir.position.map((x,i)=>x-cook.position[i]))>.08);
  check('one bowl supported by both hands',grip?.every(v=>v<.32)&&meals===1);
  check('six is up and die rests on runner at dialogue',six>.999&&Math.abs(foot-.883)<.002);
  check('kitchen, dressing, food and dice all happened in the chapter',shots.every(a=>a.cast.length>5000)&&
   at('cook','cook7','ladle')&&at('medic','medic7','gauze')&&at('eat','guard','bowl')&&
   shots.some(a=>a.key==='dice'&&a.dice));
  check('meal cleared on break',shots.find(f=>f.key==='rest')&&!at('rest','guard','bowl'));
  check('valid simulation',valid);
  await ctx.close()
 }finally{await b.close()}
}
run().catch(e=>out.errors.push(e.stack)).finally(()=>{
 check('source unchanged',hash===fileSha(file));
 const failures=out.checks.filter(x=>!x.ok);
 console.log(id,out.progress,failures,out.errors);fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(out,null,2));
 if(failures.length||out.errors.length)process.exitCode=1
})
