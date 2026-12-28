// Offline Sculta output. Only groups matching this build's profile are decoded.
// Authoritative collision comes from sx-land and m6Boxes. No extra ray table.
const m6Nodes=Object.create(null),m6Surface=new T.Group();
function m6HasArt(key){return Object.prototype.hasOwnProperty.call(M6_ART.groups,key)}
function m6SetupArt(){
 if(m6Surface.parent)return;
 m6Surface.name='晒谷院 · 场景';scene.add(m6Surface);
 const paint=new T.MeshBasicMaterial({vertexColors:true});
 for(const [key,a] of Object.entries(M6_ART.groups)){
  const bytes=atob(a.b),n=a.n;
  const xyz=new Float32Array(3*n),rgb=new Uint8Array(3*n),ix=new Uint16Array((bytes.length-9*n)/2);
  const word=i=>bytes.charCodeAt(i)|(bytes.charCodeAt(i+1)<<8);
  for(let i=0;i<xyz.length;i++){
   xyz[i]=(word(2*i)<<16>>16)*.001+(i%3?0:1);
   rgb[i]=bytes.charCodeAt(6*n+i)
  }
  for(let i=0;i<ix.length;i++)ix[i]=word(9*n+2*i);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.BufferAttribute(rgb,3,true));
  geo.setIndex(new T.BufferAttribute(ix,1));geo.computeBoundingSphere();
  const o=m6Nodes[key]=new T.Mesh(geo,paint);
  o.position.set(...a.pos);o.rotation.y=a.yaw*PI/180;
  o.castShadow=true;o.name=key;m6Surface.add(o)
 }
 function sign(label,x,y,z,w,h,yaw){
  const cv=document.createElement('canvas');cv.width=640;cv.height=144;
  const p=cv.getContext('2d');p.fillStyle='#fff0be';p.font='bold 98px STKaiti,KaiTi,"Noto Serif CJK SC",serif';
  p.textAlign='center';p.textBaseline='middle';p.fillText(label,320,79,526);
  p.strokeStyle='#e9bf70';p.lineWidth=4;p.strokeRect(8,6,624,132);
  const map=new T.CanvasTexture(cv);map.anisotropy=4;
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  o.name=label;o.position.set(x,y,z);o.rotation.y=yaw;m6Surface.add(o)
 }
 if(m6Nodes.house)sign('过 秤 房',18,3.94,5.856,2.75,.59,0);
 if(m6Nodes.garage)sign('修 车 棚',3,3.815,8.792,2.82,.618,PI);
 if(m6Nodes.barn)sign('柴 房',-11.645,3.529,0,2.438,.584,PI/2)
}
function m6ArtView(d,job){
 const a=d.m6||{gate:1,meds:0,parts:0},b=d.bag;
 const paper=m6Nodes.waybill,phase=job?.id==='ledger'&&d.player.stance!==2?sin(PI*job.t/job.dur):0;
 paper.rotation.set(-.58*phase,.12*phase+(b.road?-.125:0),0,'YXZ');
 paper.position.set(22-.19*phase,(m6Nodes.house?1.311:1.341)+.38*phase,2.8);
 m6Nodes.gate_left.position.x=17.2-1.668*a.gate;
 m6Nodes.gate_right.position.x=18.8+1.668*a.gate;
 for(const k of ['meds','parts']){
  const lid=m6Nodes[k+'_lid'],goods=m6Nodes[k+'_goods'];
  lid.rotation.order='YXZ';lid.rotation.x=-a[k]*PI*.51;
  const curve=job?.id===k+'search'?job.curve:null;
  goods.visible=!b[k==='meds'?'gauze':'flask'];
  // The hand picks a single ration. Keep the rest of the bundle inside the chest.
  goods.position.y=-.065+.105*(curve?.pick||0)/.49;
  goods.rotation.z=curve?.roll||0
 }
}
