// Mutate rendered nodes after the final pass. Passing without the intended fault is a failure.
const {read,run}=require('./rig.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const cases=[
 ['hero','neck.gap','head.position.y+=.65'],
 ['hero','face.buried','hero.position.y-=1.9'],
 ['hero','arm.length','arms[0].elbow.x+=.37'],
 ['hero','leg.length','legs[1].thigh.scale.y*=1.5'],
 ['hero','hand.snap','arms[1].paw.position.x+=.43'],
 ['hero','pistol','gun.position.x+=.08'],
 ['guard','rifle','a.rifle.position.x+=.05'],
 ['man','hip.open','a.body.position.z+=.12'],
 ['man','glove.missing','a.arms[1].paw.visible=false'],
 ['man','tool','a.cup.position.y+=.16'],
 ['clerk','skull.socket','a.head.position.y+=.25'],
 ['oak','boot.buried','a.root.children.find(n=>n.name==="boot").position.y-=.15'],
 ['driver','arm.stretch','a.arms[0].fore.scale.y*=2']
];
const extra=['face','catalog','check'].map(x=>read('motion/'+x+'.js')).join('\n')+ `
const seen=[];
useMotionFix=true;
for(const [role,key,modify] of INJECT){
 resetQA();seriesQA('injection',role,key);sx=freshSX();setupDutySX(sx);
 const e=sx.units.find(e=>e.id===role),a=dutyActorsSX.get(role);
 const p={...sx.player,x:-21.95,z:22,armed:true,prone:0,stance:0,aim:1};
 for(let j=0;j<2;j++){
  if(e)workerFrame(e,role==='man'?'tend':'idle',j,12);
  else heroFrame(p);
  if(j)modify(a);
  if(e)dutyQA(e,a);else heroQA(p);
  if(!j&&resultQA.cases.injection[role+'/'+key].failed)throw Error('unclean control '+key)
 }
 if(resultQA.faults[key]?.first.clip===key)seen.push(key)
}
report(seen)`;
try{run(read('dist/Anim-War-Motion-AB.html'),extra.replace('INJECT','['+cases.map(([a,k,code])=>'["'+a+'","'+k+'",a=>{'+code+'}]').join(',')+']'),{report:seen=>{
 fs.writeFileSync(__dirname+'/../reports/injections.json',JSON.stringify({expected:cases.map(c=>c[1]),seen},null,2));
 assert.deepEqual(seen,cases.map(c=>c[1]));console.log('PASS injected defects',seen.length)
}})}catch(e){console.error(e.stack.slice(0,680));process.exitCode=1}
