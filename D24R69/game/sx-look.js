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
 // Loose fruit is independently collectible. Bake its vertex colours in
 // its own batch, since it is never part of the static landscape.
 const fruit=new T.Group();
 looseApplesSX=group(scene);
 for(let i=0;i<5;i++){
  const a=13.21+.85*cos(i*1.55),b=17.72+.6*sin(i*.58);
  lump(fruit,a,y(a,b)+.127,b,.262,.249,.273,i%2?0xd24b2b:0xf4a234,.009)
 }
 batch(fruit,looseApplesSX,true);
 contact(x,z,1.41,.94)
}

// Low apple boughs can hide the entire view without blocking the character.
// Use pre-batch world bounds for the camera arm only. Keep bullets, NPC sight,
// navigation and the actual trunk colliders unchanged.
const canopyArmSX=[];
// Stove model-local flue, including the larger retaining bands. Use the
// owning collision body's transform rather than a scene-space landmark.
const r68PipesSX=new WeakMap();
function r68PipeSX(b){
 let pipe=r68PipesSX.get(b);
 if(!pipe){
  pipe=solidSX(b.x,b.t+1.36,b.z-.19,.56,2.72,.56,'flue');
  r68PipesSX.set(b,pipe)
 }
 return pipe
}
function registerCrownSX(root,x,z,scale,type){
 // Every tree species has an opaque reverse-facing outline. If the eye
 // enters a poplar or conifer the outline alone can fill the viewport.
 // Keep the rendered crown separate from AI, shots and body collision.
 // The raised apple crown extends above the original low-canopy cutoff.
 const tall=type==='poplar'||type==='pine'||type==='apple';
 root.updateWorldMatrix(true,true);
 const leaves=[];
 root.traverse(m=>{
  if(!m.isMesh||m.material===outline)return;
  const geo=m.geometry;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const bb=geo.boundingBox.clone().applyMatrix4(m.matrixWorld);
  if(!tall&&bb.min.y>heightSX(x,z)+4.6||bb.max.y<heightSX(x,z)+1.1)return;
  const c=bb.getCenter(V()),w=bb.getSize(V());
  // Trunks already participate in traceSX. Include low boughs and the outline shell.
  if(w.x>.7*scale||w.z>.7*scale)leaves.push(solidSX(c.x,c.y,c.z,w.x,w.y,w.z,'leaf'))
 });
 canopyArmSX.push({x,z,leaves})
}
function avoidTrunkSX(a,end,side,dir){
 // When a trunk is directly behind the rabbit, shorten and move sideways
 // just enough to frame the pack again. Never skip an intervening wall.
 const base=a.clone().lerp(end,.73);
 for(const shift of [.48,.96,1.44,1.92,-.48,-.96,-1.44,-1.92]){
  const q=base.clone().addScaledVector(side,shift);
  if(traceSX(a,q,.17).id||q.distanceTo(a)>4.85)continue;
  camera.position.copy(q);hero.visible=true;
  dir.copy(end.clone().addScaledVector(dir,10).sub(q).normalize());
  return
 }
}
function pullFromLeavesSX(a,dir){
 const c=camera.position;
 let f=1,low=c.y;
 for(const tree of canopyArmSX){
  if(Math.abs(a.x-tree.x)>9.5||Math.abs(a.z-tree.z)>9.5)continue;
  for(const b of tree.leaves){
   const t=acrossSX(a,c,b,.185);
   if(t<1){
    f=Math.min(f,t);
    low=Math.min(low,b.b-.22)
   }
  }
 }
 if(f>=1)return;
 // A low branch is not a brick wall. Try the clear space under it before
 // retracting the arm. All candidate positions still use the solid trace.
 // Reframe on the original downrange point when the pistol is holstered.
 const end=c.clone(),goal=c.clone().addScaledVector(dir,10);
 let under=null;
 for(let u=Math.min(1,4.57/a.distanceTo(end));u>.03;u-=.105){
  const q=a.clone().lerp(end,u),ground=heightSX(q.x,q.z);
  q.y=Math.max(ground+.77,Math.min(q.y,low));
  if(a.distanceTo(q)>4.86||traceSX(a,q,.13).id)continue;
  if(canopyArmSX.some(t=>Math.abs(q.x-t.x)<5&&Math.abs(q.z-t.z)<5&&
   t.leaves.some(b=>overlapSX(b,q.x,q.z,.15)&&q.y>b.b-.15&&q.y<b.t+.15)))continue;
  under=q;break
 }
 if(under)c.copy(under);
 else c.lerp(a,Math.min(1,1-f+.045));
 if(c.distanceTo(a)<2.52)hero.visible=false;
 if(!sxFocus&&sx.player.aim<.01&&c.distanceTo(a)<4.15&&hero.visible){
  camera.fov+=6;camera.updateProjectionMatrix()
 }
 camera.lookAt(sx.player.aim>.01?c.clone().add(dir):goal)
}

// Shared by rendering and witness checks. Evidence uses a settled lens at
// the current simulation step, never a GPU frame from before a fast-forward.
function shoulderArmSX(anchor,dir,side,p,intro,c,lens=null){
 const sight=lens?.sight??p.aim;
 const dist=mix(5.25-1.18*p.prone+(lens?.extend||0),2.99,sight);
 const end=anchor.clone().addScaledVector(dir,-dist).addScaledVector(side,mix(.78+sight*.64-(lens?.center||0),-1.09,intro));
 end.y=Math.max(end.y,heightSX(end.x,end.z)+.29);
 const h=traceSX(anchor,end,.16);c.copy(anchor).lerp(end,Math.max(.005,h.f-.015));
 if(h.f<.8&&h.f>.09){
  const shoulder=c.clone().addScaledVector(side,(1-h.f)*.89);
  if(!traceSX(anchor,shoulder,.14).id)c.copy(shoulder)
 }
 return {dist,h,end}
}
function liftLensSX(anchor,side,low,zoom,k,c){
 const end=c.clone();
 end.y+=k*(.704*low+.20*zoom);
 // Inside the broken rail, align with the open bay, not its right jamb.
 const rail=sm(22,25,anchor.z)*(1-sm(31,34,anchor.z))*(1-sm(3.5,6,Math.abs(anchor.x-3)));
 end.addScaledVector(side,k*(.39*low+(.41-2.94*rail)*zoom));
 const q=traceSX(anchor,end,.14);
 c.copy(anchor).lerp(end,Math.max(.003,q.f-.013))
}
function witnessLensSX(p){
 const yaw=p.view,pitch=p.pitch,side=V(-cos(yaw),0,sin(yaw));
 const dir=V(sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch));
 const anchor=V(p.x,floorAtSX(p)+1.89-.38*p.crouch-.96*p.prone+.6*p.lift,p.z);
 const c=V();shoulderArmSX(anchor,dir,side,p,0,c);
 const low=(p.prone+.45*p.crouch)*(1-p.aim),zoom=(+sxFocus)*(1-p.aim);
 if(low+zoom>=.001)liftLensSX(anchor,side,low,zoom,1,c);
 return c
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
 liftLensSX(anchor,side,low,zoom,k,camera.position);
 const distance=camera.position.distanceTo(anchor);
 if(distance<2.24+zoom*.72)hero.visible=false;
 // With a wall against the shoulder, give the viewer back the periphery.
 const near=zoom*sm(2.65,.82,distance);
 if(near>.05)camera.fov+=near*14;
 camera.fov-=k*((portrait?2:3)*low+(portrait?28:21)*zoom);
 camera.updateProjectionMatrix();
 camera.lookAt(camera.position.clone().add(dir))
}
