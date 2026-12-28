// Sanity checks go through the final game rigs, never geometry supplied by a mock.
const {run,read}=require('./rig.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const required=JSON.parse(read('motion/required.json'));
const manifest={};
function inspect(expected,fixed){
 if(typeof setMotionVersionSX==='function')setMotionVersionSX(fixed);
 const verify=(ok,key)=>{if(!ok)throw Error('Binding: '+key)};
 function tree(root,key,objects){
  for(const node of objects){
   let n=node;
   while(n&&n!==root)n=n.parent;
   verify(n===root&&node?.isObject3D,key);
   verify(node.matrixWorld.elements.every(Number.isFinite),key+' finite')
  }
  return objects.length
 }
 function check(){
  const bindings={};
  hero.updateWorldMatrix(true,true);
  verify(arms.length===2&&legs.length===2,'pair');
  bindings.hero=tree(hero,'hero',[face,scarf,ringQA.mesh,torso,head,gun,fieldKit.models[0],sxAct.band.root,...arms.flatMap(a=>[a.upper,a.fore,a.paw,a.cuff]),...legs.flatMap(a=>[a.foot,a.thigh,a.calf])]);
  verify(sx.units.length+1===Object.keys(expected).length&&dutyActorsSX.size===sx.units.length,'roster');
  for(const e of sx.units){
   const a=dutyActorsSX.get(e.id);
   verify(a&&expected[e.id]&&a.arms?.length===2,e.id);
   a.root.updateWorldMatrix(true,true);
   const lower=a.root.children.filter(c=>['boot','thigh'].includes(c.name));
   verify(lower.length===4&&new Set(a.arms.map(x=>x.s)).size===2,e.id+' sides');
   const props={clerk:['book','stamp'],driver:['hammer'],man:['cup','hammer','bag'],oak:['hammer','bag']}[e.id]||[];
   bindings[e.id]=tree(a.root,e.id,[a.head,a.body,a.rifle,...a.arms.flatMap(k=>[k.upper,k.fore,k.paw]),...lower,...props.map(k=>a[k])]);
   if(fixed)verify(a.arms.every(k=>k.thighSX?.position&&k.bootSX?.position),e.id+' leg')
  }
  for(const k of Object.keys(expected))verify(bindings[k]>0,k);
  return bindings
 }
 const hits=[],bindings=check();
 const change=(node,key,value,tag)=>{
  const backup=node[key];node[key]=value;
  try{check()}catch(err){if(!err.message.startsWith('Binding:'))throw err;hits.push(tag)}
  finally{node[key]=backup}
 };
 change(arms[0],'paw',null,'missing paw');
 change(dutyActorsSX.get('man'),'cup',null,'missing cup');
 change(head.position,'x',NaN,'nonfinite pose');
 change(sx.units[1],'id','unknown','unregistered actor');
 check();
 for(const key of Object.keys(expected)){
  const states=key==='hero'?Object.keys(playerStates):dutyStates[key];
  verify(states.length>0&&states.length===expected[key].length&&states.every(k=>expected[key].includes(k)),key+' states');
 }
 report({bindings,hits,seed:sx.seed})
}
for(const [k,file] of [['raw','A/dist/shuangxi.html'],['B','game/dist/shuangxi.html']]){
 run(read(file),['face','catalog'].map(x=>read('motion/'+x+'.js')).join('\n')+'\n('+inspect+')('+JSON.stringify(required.roles)+','+(k==='B')+')',{report:r=>manifest[k]=r});
 assert.equal(manifest[k].hits.length,4)
}
assert.deepEqual(manifest.raw,manifest.B);
console.log(manifest);fs.writeFileSync('reports/inventory.json',JSON.stringify(manifest,null,1));
