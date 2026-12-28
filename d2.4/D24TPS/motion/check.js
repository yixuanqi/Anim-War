const resultQA={frames:0,failed:0,groups:{},faults:{},ranges:{},roles:{},matrix:{},cases:{},checks:{}};
let groupQA,tagQA,whoQA,idxQA,prevQA,badQA;
function seriesQA(group,who,tag){
 groupQA=group;whoQA=who;tagQA=tag;idxQA=0;prevQA={};
 const map=resultQA.cases[group]??={};
 if(map[who+'/'+tag])throw Error('Duplicate case '+tag);
 map[who+'/'+tag]={frames:0,failed:0}
}
function measureQA(key,v,limit){
 if(!Number.isFinite(v)){key='nonfinite';v=1;limit=0}
 const item={value:+v.toFixed(6),actor:whoQA,group:groupQA,clip:tagQA,frame:idxQA};
 const r=resultQA.ranges;
 if(!r[key]||v>r[key].value)r[key]=item;
 if(v<=limit)return;
 badQA=true;
 const f=resultQA.faults[key]??={limit,count:0,byActor:{},first:item,worst:item};
 f.count++;f.byActor[whoQA]=(f.byActor[whoQA]||0)+1;
 if(v>f.worst.value)f.worst=item
}
function countQA(){
 const c=resultQA.cases[groupQA][whoQA+'/'+tagQA],g=resultQA.groups[groupQA]??={frames:0,failed:0};
 for(const v of [resultQA,g,c]){v.frames++;if(badQA)v.failed++}
 resultQA.roles[whoQA]=(resultQA.roles[whoQA]||0)+1;
 badQA=false;idxQA++
}
function pointQA(node,r,pad,sign=-1){
 return V(0,sign*(node.scale.y*r-pad),0).applyQuaternion(node.quaternion).add(node.position)
}
function motionQA(key,pt,threshold,type){
 if(prevQA[key])measureQA(type,prevQA[key].distanceTo(pt),threshold);
 prevQA[key]=pt.clone()
}
function transformsQA(nodes){
 for(const n of nodes){
  if(!n?.isObject3D)throw Error('Missing joint '+whoQA+'/'+tagQA);
  const {position:p,quaternion:q,scale:s}=n;
  if(!Number.isFinite(p.x+p.y+p.z+q.x+q.y+q.z+q.w+s.x+s.y+s.z))
    throw Error('Invalid joint '+whoQA+'/'+tagQA+' at '+idxQA)
 }
}
function heroQA(p,rate=1){
 transformsQA([hero,torso,head,face,scarf,gun,...arms.flatMap(a=>[a.paw,a.cuff,a.fore,a.upper]),...legs.flatMap(a=>[a.thigh,a.calf,a.foot])]);
 const m=auditJointSX(typeof D24BANK!=='undefined'&&D24BANK?riverFloor24(p):heightSX,prevQA.head);
 prevQA.head=head.position.clone();
 measureQA('neck.gap',m.gap,.002);measureQA('neck.reserve',.008-m.overlap,0);
 measureQA('face.buried',-m.clear,.012);measureQA('neck.snap',m.jump,.12*rate);
 measureQA('arm.length',m.armError,.003);
 if(m.issues.includes('invalid'))measureQA('invalid',1,0);
 for(const arm of arms){
  motionQA('hand'+arm.side,arm.paw.position,.245*rate,'hand.snap');
  measureQA('wrist',pointQA(arm.fore,arm.fore.userData.rad,.088,1).distanceTo(arm.cuff.position),.003)
 }
 if(gun.visible&&p.armed&&!m6Job&&!p.press&&!p.wrap&&!p.vault){
  const dst=V(-.049,-.046,0).applyQuaternion(gun.quaternion).add(gun.position);
  measureQA('pistol',dst.distanceTo(arms[0].paw.position),.004)
 }
 for(const leg of legs){
  const hip=V(.169*leg.side,0,0).applyQuaternion(torso.quaternion).add(torso.position);
  const start=pointQA(leg.thigh,leg.thigh.userData.rad,.112);
  measureQA('hip.outside',start.distanceTo(hip),.24);
  for(const [node,r] of [[leg.thigh,.112],[leg.calf,.081]])
   measureQA('leg.length',Math.abs(2*(node.scale.y*node.userData.rad-r)-.255*(1-.222*body.amount)),.005);
  motionQA('boot'+leg.side,leg.foot.position,.32*rate,'boot.snap')
 }
 countQA()
}
function dutyQA(e,a,rate=1){
 const hidden=e.gone||e.id==='driver'&&e.riding;
 measureQA('visibility',Number(a.root.visible===hidden),0);
 if(hidden){prevQA={};countQA();return}
 transformsQA([a.root,a.body,a.head,a.rifle,...a.arms.flatMap(q=>[q.upper,q.fore,q.paw])]);
 a.root.updateWorldMatrix(true,true);
 const patient=e.id==='patient',boots=a.root.children.filter(o=>o.name==='boot'),thighs=a.root.children.filter(o=>o.name==='thigh');
 if(e.role==='guard'&&e.hp>0&&!['bear','tie','hammer'].includes(e.pose)){prevQA.unarmed=a.rifle.visible?0:(prevQA.unarmed||0)+1;measureQA('rifle.delay',prevQA.unarmed,9)}else prevQA.unarmed=0;
 measureQA('skull.socket',a.head.position.distanceTo(V(0,1.267,.036)),.005);
 const top=a.head.position.clone().applyQuaternion(a.body.quaternion).add(a.body.position);
 motionQA('head',top,.31*rate,'skull.snap');
 if(!patient&&!e.riding){
  const world=a.root.localToWorld(top.clone());
  measureQA('skull.buried',(typeof D24BANK!=='undefined'&&D24BANK?riverFloor24(e):heightSX)(world.x,world.z)+.50-world.y,.025)
 }
 for(let i=0;i<2;i++){
  const {s,upper,fore,paw}=a.arms[i],boot=boots[i],leg=thighs[i];
  transformsQA([boot,leg]);
  const hip=V(s*.156,.014,0).applyQuaternion(a.body.quaternion).add(a.body.position);
  const wrist=pointQA(fore,.218,.085,1),socket=V(s*.346,.565,0).applyQuaternion(a.body.quaternion).add(a.body.position);
  measureQA('hip.open',hip.distanceTo(pointQA(leg,.247,.085)),.012);
  measureQA('ankle',pointQA(leg,.247,.085,1).distanceTo(V(0,.333,-.028).applyQuaternion(boot.quaternion).add(boot.position)),.012);
  measureQA('shoulder.open',socket.distanceTo(pointQA(upper,.253,.085)),.012);
  measureQA('elbow.open',pointQA(upper,.253,.085,1).distanceTo(pointQA(fore,.218,.085)),.012);
  measureQA('arm.stretch',Math.max(upper.scale.y*.253,fore.scale.y*.218)*2-.17-.325,.006);
  motionQA('hand'+s,wrist,.245*rate,'hand.snap');
  if(!e.riding&&!patient&&e.hp>0){
   for(const x of [-.115,.115])for(const z of [-.135,.25]){
    const probe=boot.localToWorld(V(x,.016,z));
    measureQA('boot.buried',(typeof D24BANK!=='undefined'&&D24BANK?riverFloor24(e):heightSX)(probe.x,probe.z)-probe.y,.025)
   }
  }
  if(a.rifle.visible){
   const grip=(s<0?V(-.026,-.058,0):V(.045,-.065,.363)).applyQuaternion(a.rifle.quaternion).add(a.rifle.position);
   measureQA('rifle',grip.distanceTo(wrist),.005)
  }else{
   measureQA('glove.missing',+!paw.visible,0);
   if(paw.visible)measureQA('glove',wrist.distanceTo(paw.position),.005)
  }
  if(e.hp>0&&s>0&&e.mode==='duty'){
   const prop={hammer:'hammer',stamp:'stamp',tend:'cup'}[e.pose];
   if(prop)measureQA('tool',a[prop]?.visible?a[prop].position.distanceTo(wrist):1,.006)
  }
  if(e.hp>0&&e.mode==='duty'&&a.bag?.visible)measureQA('sack',wrist.distanceTo(a.bag.position),.57);
  if(e.hp>0&&e.mode==='duty'&&a.book?.visible&&s<0)measureQA('book',wrist.distanceTo(a.book.position),.36)
 }
 if(patient&&e.hp===0&&idxQA>18)motionQA('rest',a.body.position,.0001,'breathing');
 countQA()
}
