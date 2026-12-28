const checkMesh=(mesh)=>{
 const geom=mesh.geometry,pts=geom.attributes.position;
 const vertices=Array.from({length:pts.count},(_,i)=>V().fromBufferAttribute(pts,i));
 const ix=geom.index?.array||vertices.map((_,i)=>i);
 // A central ray is a contact witness. The separation bound uses independent vertex projections.
 function radius(from,to){
  const m=mesh.matrixWorld,inv=m.clone().invert();
  const origin=from.clone().applyMatrix4(inv),direction=to.clone().applyMatrix4(inv).sub(origin).normalize();
  const ray=new T.Ray(origin,direction),buf=V();
  for(let j=0;j<ix.length;j+=3){
   if(ray.intersectTriangle(vertices[ix[j]],vertices[ix[j+1]],vertices[ix[j+2]],false,buf))
    return buf.applyMatrix4(m).distanceTo(from)
  }
  return NaN
 }
 return {mesh,vertices,radius}
};
const collarMeshesQA=scarf.children.filter(n=>n.geometry?.attributes.position.count===425);
if(collarMeshesQA.length!==1||face.geometry?.attributes.position.count!==495)throw Error('Update the face/collar binding for this model');
const skullQA=checkMesh(face),ringQA=checkMesh(collarMeshesQA[0]);
function auditJointSX(ground,prev){
 const skull=skullQA.mesh,ring=ringQA.mesh;
 skull.updateWorldMatrix(true,false);ring.updateWorldMatrix(true,false);
 const h=V().setFromMatrixPosition(skull.matrixWorld),c=V().setFromMatrixPosition(ring.matrixWorld);
 const length=h.distanceTo(c),overlap=skullQA.radius(h,c)+ringQA.radius(c,h)-length;
 const axis=V(0,1,0).transformDirection(ring.matrixWorld),along=h.clone().sub(c).normalize();
 let top=-Infinity,bottom=Infinity,hi=-Infinity,lo=Infinity,clear=Infinity,buf=V();
 for(let v of ringQA.vertices){
  buf.copy(v).applyMatrix4(ring.matrixWorld);top=Math.max(top,buf.dot(axis));hi=Math.max(hi,buf.dot(along))
 }
 for(let v of skullQA.vertices){
  buf.copy(v).applyMatrix4(skull.matrixWorld);bottom=Math.min(bottom,buf.dot(axis));lo=Math.min(lo,buf.dot(along));
  clear=Math.min(clear,buf.y-ground(buf.x,buf.z))
 }
 const gap=Math.max(0,bottom-top,lo-hi);
 const jump=prev?prev.distanceTo(head.position):0;
 let armError=0;
 for(const a of arms)armError=Math.max(armError,Math.abs(a.shoulder.distanceTo(a.elbow)-.255),Math.abs(a.elbow.distanceTo(a.paw.position)-.266));
 const issues=[];
 if(![overlap,gap,clear,length,jump,armError,...head.quaternion.toArray(),...torso.quaternion.toArray()].every(Number.isFinite))issues.push('invalid');
 if(gap>.002)issues.push('gap');
 if(overlap<.008)issues.push('seam');
 if(clear<-.012)issues.push('terrain');
 if(jump>.12)issues.push('jump');
 if(armError>.003)issues.push('arm');
 return {length,gap,overlap,clear,jump,armError,issues}
}
function motionClipsSX(){
 const clips=[];
 // Actual gameplay input, same starting ditch as the playable build.
 const old=sx,page=sxPage,mute=sxMute;
 sx=freshSX();sxPage='';sxMute=true;sxStamp=0;sxHold=false;sxWait=0;sxKeys.clear();dynamicSX(sx);
 let samples=[];
 inputSX('KeyW',true,false);
 for(let i=0;i<242;i++){stepSX();samples.push({...sx.player,coat:sx.bag.coat})}
 inputSX('KeyW',false,false);
 clips.push({name:'断渠出发',samples});
 const fixture=(name,n,mk)=>{
  const samples=Array.from({length:n},(_,i)=>({...freshPlayer,x:6.42,z:28.82,prone:1,move:1,forward:1,stance:2,yaw:PI, ...mk(i,i/(n-1))}));
  clips.push({name,samples})
 };
 const freshPlayer=freshSX().player;
 fixture('迎坡爬行',160,(i,u)=>({z:31.65-5.94*u}));
 fixture('下坡返回',160,(i,u)=>({z:25.71+5.94*u,yaw:0}));
 for(let dir of [1,-1])fixture(dir===1?'向右横坡':'向左横坡',156,(i,u)=>({x:6.42+dir*(u-.5)*5.8,yaw:dir*PI/2,z:28.94}));
 fixture('坡上转向',192,(i,u)=>({yaw:PI+u*TAU,forward:0,move:0}));
 fixture('持枪瞄准',162,(i,u)=>({z:31.67-u*5.88,aim:1,armed:true,pitch:.38*sin(TAU*u),recoil:i%39<5?.22:0}));
 fixture('负伤包扎',132,(i,u)=>({pain:.89,wrap:u,bleed:1,move:0,forward:0,cold:.87,coat:true}));
 fixture('坡上起伏',125,(i,u)=>({prone:clamp(1-(i-20)*.045,0,1)+clamp((i-78)*.045,0,1),forward:0,move:0}));
 fixture('急卧过渡',92,(i,u)=>({prone:clamp((i-15)*3.7/30,0,1),dive:i<16?0:Math.max(0,.68-(i-15)/30),z:30.21-clamp((i-15)/15,0,1)*1.54,move:0,forward:0}));
 fixture('平地基准',130,(i,u)=>({x:-21.95,z:24-u*3.6}));
 fixture('西侧缓坡',180,(i,u)=>({x:-9,z:31-u*6.6}));
 fixture('东侧缓坡',180,(i,u)=>({x:19,z:33-u*6.6}));
 sx=old;sxPage=page;sxMute=mute;dynamicSX(sx);
 return clips
}
const neutralMotion={...motion};
function startPoseQA(){
 Object.assign(motion,neutralMotion,{stepping:false});sxAct.turn=0;sxAct.phase=0;sxAct.yaw=null
}
