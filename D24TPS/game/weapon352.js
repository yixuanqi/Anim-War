// Run the same geometric tests on the studio, game and previous release.
// The receiver is a merged mesh. Cache its actual upper vertices, excluding
// the ink outline, and test against the radial profile of the rabbit's chin.
const sightVertices352=new WeakMap();
function clipsChin352(model){
 const mesh=model.children[0],geo=mesh.geometry;
 let probes=sightVertices352.get(geo);
 if(!probes){
  const pos=geo.attributes.position;
  probes=[];
  for(let i=0;i<pos.count;i++)
   if(pos.getY(i)>.11)probes.push(V().fromBufferAttribute(pos,i));
  sightVertices352.set(geo,probes)
 }
 const toFace=face.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
 const p=V(),rings=face.geometry.parameters.points;
 for(const v of probes){
  p.copy(v).applyMatrix4(toFace);
  if(p.y<=rings[0].y||p.y>=rings[rings.length-1].y)continue;
  let k=1;while(k<rings.length-1&&rings[k].y<p.y)k++;
  const a=rings[k-1],b=rings[k],r=mix(a.x,b.x,(p.y-a.y)/(b.y-a.y));
  // Allow contact and the slight difference between lathed and faceted skin.
  if(Math.hypot(p.x,p.z/.9)+.012<r)return true
 }
 return false
}
function checkWeapon352(c,index,state,report){
 if(!gun.visible||!fieldKit){if(c.group===2)report(3,'手持武器缺失');return}
 const k=fieldKit,i=combat.weapon,model=k.models[i],load=combat.reloadU,bolt=combat.boltU;
 const at=(node,p)=>torso.worldToLocal(node.localToWorld(p));
 const [right,left]=state.hands;
 if(c.group===2){
  const anchor=(paw,pt)=>gun.worldToLocal(torso.localToWorld(paw.clone())).distanceTo(pt);
  if((bolt<=0||bolt>=1)&&(!i||load<=.742||load>=.992)&&anchor(right,V(-.049,!i?-.046:-.034,0))>.018)
   report(3,'右手脱离枪托',-1);
  if(combat.drawU<0&&(!motion.run||i)&&Math.max(motion.armed,motion.aim)>=.69&&(load<.094||load>=(i?.80:.98))&&anchor(left,!i?V(.158,-.106,.081):V(.117,-.066,i===2?.181:.212))>.018)
   report(3,'左手脱离枪托',1)
 }
 if(i===2){
  if(clipsChin352(model))report(1,'瞄准镜穿入脸部');
  if(motion.aim>.97&&load<0&&bolt<0&&combat.drawU<0){
   const eye=model.worldToLocal(eyes[0].getWorldPosition(V()));
   const ocular=k.ocular||V(0,.234,-.211);
   if(Math.hypot(eye.x-ocular.x,eye.y-ocular.y)>.11||eye.z>ocular.z+.015||eye.z<ocular.z-.26)
    report(3,'眼睛未对准目镜',-1)
  }
 }
 if(load>.22&&load<.75){
  const mag=k.mags[i].mag,local=mag.worldToLocal(arms[1].paw.getWorldPosition(V()));
  const g=mag.children[0].geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  if(!mag.visible||g.boundingBox.distanceToPoint(local)>.13)report(3,'左手脱离弹匣',1)
 }
 // Contact is required through both strokes. Test the moving knob rather
 // than the centre of the weapon, and use the slide on a pistol.
 if(load>=.82&&load<=.885){
  if(!i){
   if(left.distanceTo(at(k.slide,V(.068,.146,.046)))>.136)report(3,'左手未握套筒',1)
  }else{
   const knob=at(k.bolts[i],V(-.117,0,0));
   if(right.distanceTo(knob)>.164)report(3,'换弹未握拉柄',-1)
  }
 }
 if(i&&bolt>=.145&&bolt<=.86&&right.distanceTo(at(k.bolts[i],V(-.117,0,0)))>.164)
  report(3,'右手未握拉柄',-1)
}
