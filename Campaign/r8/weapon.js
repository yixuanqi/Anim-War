// Post-pose tailoring. The gun and its sight, muzzle and hit test never move
// to suit the mesh. Keep the free hand free during running and treatment.
function tailorR8(p){
 for(const leg of legs)leg.calf.userData.tuck(leg.foot);
 const holding=gun.visible&&fieldKit.models[0].visible&&!p.vault&&!p.reload;
 // Ease the chin clear of the drawn shoulder. No adjustment to the torso,
 // weapon transform, camera or physical muzzle used by the shot.
 const sight=holding?sm(.1,.95,p.aim)*(1-p.prone)*(1-p.crouch):0;
 // Rest the cheek on the free side of the collar when prone. Use the
 // shoulder line, so terrain pitch and gun recoil cannot move the muzzle.
 const prone=holding?sm(.03,.94,p.prone):0;
 head.position.x+=.196*sight+.158*prone;
 head.position.y+=.038*sight;
 head.rotation.z-=.166*sight;
 scarf.position.x=.105*sight+.074*prone;
 for(const arm of arms){
  const main=arm.side<0;
  const grip=main?V(-.126,-.05,-.008):V(.13,-.108,.052);
  const point=grip.applyQuaternion(gun.quaternion).add(gun.position);
  const closed=holding&&arm.paw.position.distanceTo(point)<(main?.105:.076);
  arm.paw.userData.grip(closed,'weapon');
  if(!closed)continue;
  const pole=arm.elbow.clone().sub(arm.shoulder);
  const shoulder=arm.shoulder.clone();
  if(main){
   shoulder.y-=.104*sight;
   pole.y-=.32*sight;
  }
  solveArm352(arm,shoulder,point,pole);
  arm.paw.quaternion.copy(gun.quaternion);
  arm.paw.rotateX(.254);
 }
}
