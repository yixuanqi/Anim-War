// A real opening above a planked kick board. Body, bullets, sight and camera all
// query the same timbers. The mechanic's bench and tools stay against the solid end.
function rearBaySX(solid,F){
 const z=15.91;
 function boards(a,b,lo,hi){
  const h=hi-lo,y=lo+h/2;
  solid((a+b)/2,y,z,b-a,h,.166,0x976844,'wall');
  for(let x=a+.31;x<b-.09;x+=.585)F(x,y,z,.028,h,.186,0x77412b,0)
 }
 boards(-2.84,5.25,0,.675);boards(-2.84,5.25,3.19,3.48);boards(5.25,8.84,0,3.48);
 solid(1.205,.712,z,8.09,.083,.258,0xbd7747,'sill');
 solid(1.205,3.107,z,8.09,.166,.272,0x573929,'lintel');
 solid(5.335,1.89,z,.17,2.46,.258,0x6d4228,'post');
 F(3,.298,z,11.67,.185,.235,0x77412b);
 F(7.07,2.91,z,3.54,.195,.235,0x77412b);
 // A length of canvas still wound around the upper dowel.
 for(let i=0;i<7;i++)F(-2.215+i*1.11,3.053,z+.17,1.11,.185,.152,i%2?0x93885b:0xa59869,.006);
 for(const x of [-2.24,.35,2.31,4.76])F(x,3.053,z+.252,.068,.229,.042,0x563725,.005)
}

let looseApplesSX=null;
function perchesSX(solid,F,drum,lump){
 // Windblown straw, broken plank and harvesting baskets make the three silhouettes
 // distinct. Keep the ground clear in both directions behind each rest.
 const y=heightSX;
 function bale(x,z,w,h,d){
  const ground=y(x,z);
  solid(x,ground+h/2,z,w,h,d,0xd49436,'hay');
  for(const i of [-1,1]){
   F(x+w*.28*i,ground+h+.014,z,.072,.048,d+.045,0x785135,.004);
   F(x+w*.28*i,ground+h*.5,z+d*.5+.015,.072,h,.043,0x785135,.004);
  }
  for(let i=0;i<16;i++){
   const a=x+w*.39*sin(i*3.91),b=z+d*.44*cos(i*2.16);
   F(a,ground+h+.011,b,.234,.028,.036,i%2?0xffce59:0xf8b13d,0).rotation.y=i;
   F(a,ground+h*(.53+.41*cos(i*5.5)),z+d*.5+.019,.284,.04,.023,i%2?0xffc250:0xc57f2b,0).rotation.z=.26*cos(i)
  }
  contact(x,z,w*.76,d*.75)
 }
 bale(-14.96,18.14,2.11,1.05,1.1);bale(-18.98,18.2,.92,.79,1.36);
 for(let i=0;i<34;i++){
  const x=-15.9+2.6*cos(i*1.72),z=18.32+.99*sin(i*.85);
  F(x,y(x,z)+.033,z,.229,.022,.04,i%2?0xf6c057:0xe1a039,0).rotation.y=i
 }
 // The missing rail lies flat along the crop edge. It does not block either egress.
 for(let i=0;i<2;i++)F(2.52,y(2.52,24.18)+.039+.044*i,24.22+.14*i,1.837,.074,.152,0x7b482a,.009).rotation.y=.12*i;
 bale(.38,24.55,1.12,.72,.84);
 // Fruit box. The fallen fruit spills onto the soil outside the physical box.
 const x=12.74,z=17.07,h=y(x,z);
 solid(x,h+.42,z,1.42,.84,.94,0xa85b2e,'crate');
 for(let i=0;i<3;i++)F(x,h+.144+i*.27,z+.474,1.44,.229,.051,0xc78546,.008);
 for(let i of [-1,1])F(x+.603*i,h+.42,z+.502,.117,.91,.073,0x745033,.008);
 for(let i=0;i<12;i++)lump(stage,x+(i%4-1.5)*.313,h+.824+.052*sin(i),z+(Math.floor(i/4)-1)*.28,.326,.313,.334,i%3?0xc04b28:0xe48728,.008);
 looseApplesSX=group(scene);
 for(let i=0;i<5;i++){
  const a=13.21+.85*cos(i*1.55),b=17.72+.6*sin(i*.58);
  lump(looseApplesSX,a,y(a,b)+.127,b,.262,.249,.273,i%2?0xd24b2b:0xf4a234,.009)
 }
 contact(x,z,1.41,.94)
}

// Low apple boughs can hide the entire view without blocking the character.
// Use pre-batch world bounds for the camera arm only. Keep bullets, NPC sight,
// navigation and the actual trunk colliders unchanged.
const canopyArmSX=[];
function registerCrownSX(root,x,z,scale,type){
 if(type!=='apple'&&type!=='oak')return;
 root.updateWorldMatrix(true,true);
 const leaves=[];
 root.traverse(m=>{
  if(!m.isMesh||m.material===outline)return;
  const geo=m.geometry;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const bb=geo.boundingBox.clone().applyMatrix4(m.matrixWorld);
  if(bb.min.y>heightSX(x,z)+4.6||bb.max.y<heightSX(x,z)+1.1)return;
  const c=bb.getCenter(V()),w=bb.getSize(V());
  // Trunks already participate in traceSX. Include low boughs and the outline shell.
  if(w.x>.7*scale||w.z>.7*scale)leaves.push(solidSX(c.x,c.y,c.z,w.x,w.y,w.z,'leaf'))
 });
 canopyArmSX.push({x,z,leaves})
}
function pullFromLeavesSX(a,dir){
 const c=camera.position;
 let f=1;
 for(const tree of canopyArmSX){
  if(Math.abs(a.x-tree.x)>9.5||Math.abs(a.z-tree.z)>9.5)continue;
  for(const b of tree.leaves){
   let t=acrossSX(a,c,b,.145);
   if(t>.03&&t<f)f=t
  }
 }
 if(f>=1)return;
 c.lerp(a,Math.min(1,1-f+.045));
 if(c.distanceTo(a)<2.52)hero.visible=false;
 camera.lookAt(c.clone().add(dir))
}

let focusLensSX=0;
function lookCameraSX(p,anchor,dir,side,intro,dt){
 const read=!!sxFocus&&!sxPage&&!p.vault&&!p.dive&&!p.wrap&&!p.press&&p.aim<.1;
 if(sxPage||sx.tick===0)focusLensSX=0;
 focusLensSX=mix(focusLensSX,+read,1-Math.exp(-12*dt));
 const zoom=focusLensSX*(1-p.aim),low=(p.prone+.45*p.crouch)*(1-p.aim),k=(1-intro);
 if(k<=.001||low+zoom<.001)return;
 // Preserve the original aim ray when the pistol is raised. In low stance raise the
 // sightline just enough to see the ground beyond the rabbit's pack and the broken stone.
 let end=camera.position.clone();
 end.y+=k*(.704*low+.20*zoom);
 end.addScaledVector(side,k*(.39*low+.41*zoom));
 const q=traceSX(anchor,end,.14);
 camera.position.copy(anchor).lerp(end,Math.max(.003,q.f-.013));
 const distance=camera.position.distanceTo(anchor);
 if(distance<2.24+zoom*.72)hero.visible=false;
 camera.fov-=k*((portrait?2:3)*low+(portrait?28:21)*zoom);
 camera.updateProjectionMatrix();
 camera.lookAt(camera.position.clone().add(dir))
}
