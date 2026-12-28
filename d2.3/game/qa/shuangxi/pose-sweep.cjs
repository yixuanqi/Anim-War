// Node + actual THREE meshes, no renderer. Independent support-plane fixtures.
// Complements Q03 gameplay collision cases and Chrome footage in qa/sx/body.cjs.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const read=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
const source='toon pack rifle hat satchel rabbit pose3 armory closet3 stride352 sx-pose'.split(' ').map(read).join('\n');
const document={createElement:()=>({getContext:()=>({fillRect(){}})})};
const fixture=`
let capacity;
function capacity34(){return 26}
const sm=(a,b,v)=>{const f=clamp((v-a)/(b-a),0,1);return f*f*(3-2*f)};
const combat={weapon:0,reloadU:-1,boltU:-1,drawU:-1};
initArmory();applyLook();
`;
function exercise(){
 const trials=[
  ['slow',t=>({prone:t})],
  ['dive',t=>({prone:t,urgency:1,run:1,move:1,forward:1,carry:true,pain:.8})],
  ['uphill',()=>({prone:1,move:1,forward:1,carry:true}),.26],
  ['retreat',()=>({prone:1,move:1,forward:-1,carry:true}),-.26],
  ['bank',()=>({prone:1,move:1,forward:1,carry:true}),0,.24],
  ['aim',t=>({prone:1,carry:true,pitch:2*t-1,aim:1})],
  ['wrap',t=>({prone:1,wrap:t,pain:1})],
  ['cold',()=>({prone:1,pain:1,cold:1,fatigue:1})],
  ['strafe',()=>({prone:1,move:1,strafe:1,carry:true})],
  ['run',()=>({move:1,forward:1,run:1,carry:true})],
  ['crouch',()=>({move:1,forward:1,crouch:1,carry:true})],
  ['low-aim',t=>({crouch:1,aim:1,pitch:2*t-1,carry:true})]
 ];
 const result=[],v=V();
 for(const [name,setup,z=0,x=0] of trials){
  let min=Infinity,max=-Infinity,error=0;
  const floor=(px,pz)=>px*x+pz*z;
  for(let i=-32;i<=60;i++){
   const s=setup(Math.max(0,i/60));
   poseSX(1/60,{...s,floor});
   if(i<0)continue;
   hero.updateMatrixWorld(true);
   const lengths=(a,b,l)=>{error=Math.max(error,Math.abs(a.distanceTo(b)-l))};
   for(const a of arms){
    lengths(a.shoulder,a.elbow,.255);lengths(a.elbow,a.paw.position,.266)
   }
   for(const leg of legs){
    // Recover joints independently from actual midpoints, not requested IK.
    const knee=leg.calf.position.clone().multiplyScalar(2).sub(leg.foot.position);
    const hip=leg.thigh.position.clone().multiplyScalar(2).sub(knee);
    const l=.255*(1-.222*body.amount);
    lengths(hip,knee,l);lengths(knee,leg.foot.position,l)
   }
   assert.equal(fieldKit.sling.visible,false);
   if(gun.visible){
    lengths(arms[0].paw.position,V(-.049,-.046,0).applyQuaternion(gun.quaternion).add(gun.position),0);
    assert(muzzleSX().toArray().every(Number.isFinite));
    if(s.aim===1)lengths(gun.getWorldDirection(V()),V(0,sin(s.pitch),cos(s.pitch)),0)
   }
   hero.traverseVisible(m=>{
    if(!m.isMesh)return;
    const p=m.geometry.attributes.position;
    for(let j=0;j<p.count;j++){
     v.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);
     const h=v.y-floor(v.x,v.z);
     min=Math.min(min,h);max=Math.max(max,h)
    }
   });
   assert(min>=-.001,name+' penetrates plane at '+i+' by '+(-min));
   assert(error<1e-5,name+' bone/grip/bore mismatch at '+i+' by '+error)
  }
  if(setup(0).prone===1)assert(max<1.47,name+' hits ceiling');
  result.push({name,frames:61,min,max,error})
 }
 console.log(JSON.stringify(result,null,2))
}
Function('THREE','document','assert',source+fixture+'('+exercise.toString()+')()')(
 require(path.join(root,'three.js')),document,assert);
