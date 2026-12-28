// All Sculta props go through the same 01b cel-shading, shadow and ink batch as existing scenery.
const medKit=__PACK__,medManifest=medKit.manifest,[medX,medY,medZ]=medManifest.def.origin;
const medRoot=group(scene,medX,medY,medZ),medJoints={},medCache={};
function readProp(key){
 if(medCache[key])return medCache[key];
 const bytes=Uint8Array.from(atob(medKit.buffers[key]),ch=>ch.charCodeAt(0)),view=new DataView(bytes.buffer);
 delete medKit.buffers[key];
 const size=view.getUint32(12,true);
 const gl=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+size)));
 const attr=(id)=>{
  let a=gl.accessors[id],v=gl.bufferViews[a.bufferView],A=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType];
  if(v.byteStride||!A)throw Error('GLB '+key);
  return new T.BufferAttribute(new A(bytes.buffer,28+size+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1)).slice(),a.type==='VEC3'?3:1)
 };
 let parts=[],info=medManifest.summary.find(s=>s.name===key);
 function visit(i,joint=''){
  let n=gl.nodes[i];
  if(Object.hasOwn(info.joints,n.name))joint=n.name;
  if(n.mesh!==undefined){
   for(let prim of gl.meshes[n.mesh].primitives){
    let g=new T.BufferGeometry(),col=parseInt(gl.materials[prim.material].name.slice(1),16);
    g.setAttribute('position',attr(prim.attributes.POSITION));g.setAttribute('normal',attr(prim.attributes.NORMAL));g.setIndex(attr(prim.indices));
    // Sculta shares buffers and mirrors or rotates instances. Work on private arrays.
    const transform=new T.Matrix4().compose(V(...(n.translation||[0,0,0])),new T.Quaternion(...(n.rotation||[0,0,0,1])),V(...(n.scale||[1,1,1])));
    g.applyMatrix4(transform);
    if(transform.determinant()<0){
     let ix=g.index.array;
     for(let k=0;k<ix.length;k+=3){let tmp=ix[k];ix[k]=ix[k+2];ix[k+2]=tmp}
    }
    g.computeBoundingBox();
    if(medArgs.has('check')){
     let origin=V(...(info.joints[joint]||[0,0,0])),box=g.boundingBox.clone().translate(origin);
     (medKit.observed??={})[key]??={};
     medKit.observed[key][n.name]=[...box.min.toArray(),...box.max.toArray()]
    }
    let ctr=g.boundingBox.getCenter(V());
    g.translate(-ctr.x,-ctr.y,-ctr.z);

    parts.push({g,ctr,col,joint,ink:info.inks[n.name]})
   }
  }
  for(let c of n.children||[])visit(c,joint)
 }
 gl.scenes[gl.scene].nodes.forEach(i=>visit(i));
 return medCache[key]={parts,joints:info.joints}
}
function medAssembly(){
 const fixed=new T.Group(),bins={};
 for(const inst of medManifest.instances){
  let {parts,joints}=readProp(inst.asset),root=group(fixed,inst.x,inst.y,inst.z);
  root.rotation.y=inst.rot*PI/180;root.scale.setScalar(inst.scale);
  if(inst.asset==='field_rolls')joints={rolls:[0,0,0]};
  for(const [name,pos] of Object.entries(joints)){
   let o=group(medRoot,inst.x+pos[0],inst.y+pos[1],inst.z+pos[2]);
   if(medJoints[name])throw Error('joint '+name);
   medJoints[name]=o;bins[name]=new T.Group()
  }
  for(const a of parts){
   let bin=inst.asset==='field_rolls'?bins.rolls:a.joint?bins[a.joint]:root;
   let obj=env.mesh(bin,a.g,a.col,a.ink);obj.position.copy(a.ctr)
  }
 }
 fixed.userData.medCompact=true;batch(fixed,medRoot);
 for(let j in bins){bins[j].userData.medCompact=true;batch(bins[j],medJoints[j])}
 for(let key in medCache){for(let a of medCache[key].parts)a.g.dispose();delete medCache[key]}
 const cv=document.createElement('canvas');cv.width=768;cv.height=168;
 const ctx=cv.getContext('2d');ctx.font='bold 119px KaiTi,STKaiti,"Noto Serif CJK SC",serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff7d6';ctx.fillText('野 战 救 护 站',384,90,686);ctx.strokeStyle='#f0c56d';ctx.lineWidth=4;ctx.strokeRect(6,6,756,156);
 const tex=new T.CanvasTexture(cv);tex.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(2.435,.546),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
 sign.position.set(0,3.677,3.691);medRoot.add(sign);
 const tag=document.createElement('canvas');tag.width=256;tag.height=128;
 const tc=tag.getContext('2d');tc.font='bold 99px KaiTi,STKaiti,"Noto Serif CJK SC",serif';tc.fillStyle='#54392d';tc.textAlign='center';tc.textBaseline='middle';tc.fillText('绒生',128,72,220);
 const card=new T.Mesh(new T.PlaneGeometry(.55,.28),new T.MeshBasicMaterial({map:new T.CanvasTexture(tag),transparent:true,depthWrite:false}));
 card.rotation.order='YXZ';card.rotation.y=PI/2;card.rotation.x=-PI/2;
 card.position.set(-2.736,1.095,.727);medRoot.add(card);
 // Soft contact shadows use the same brown pigment as the yard.
 let canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 let pen=canvas.getContext('2d'),g=pen.createRadialGradient(64,64,2,64,64,64);
 g.addColorStop(0,'rgba(86,53,27,0.63)');g.addColorStop(.6,'rgba(86,53,27,.33)');g.addColorStop(1,'rgba(86,53,27,0)');
 pen.fillStyle=g;pen.fillRect(0,0,128,128);
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false});
 const contacts=[[0,.013,0,13,10],[-3.02,.101,.33,2.93,5.2],[-.94,.104,-1.96,4.31,2.83],[2.75,.101,-.4,3.55,5.72],[-3.11,.023,3.88,3.76,1.95],[3,.028,3.8,1.27,.83]];
 const sh=new T.InstancedMesh(new T.PlaneGeometry(1,1),shade,contacts.length);
 contacts.forEach(([x,y,z,w,d],i)=>{
  const matrix=new T.Matrix4().makeRotationX(-PI/2);
  matrix.scale(V(w,d,1));matrix.setPosition(x,y,z);sh.setMatrixAt(i,matrix)
 });
 medRoot.add(sh);
 let glow=document.createElement('canvas');glow.width=glow.height=128;
 let c=glow.getContext('2d'),grad=c.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#ffdc83ce');grad.addColorStop(.35,'#ffbc4250');grad.addColorStop(1,'#ffa73500');c.fillStyle=grad;c.fillRect(0,0,128,128);
 let sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glow),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 sp.position.set(0,.017,0);sp.scale.set(1.38,1.38,1);medJoints.wick.add(sp);
 medJoints.glow=sp;
 gsap.ticker.sleep()
}
