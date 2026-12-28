const T=require('../three.js'),fs=require('fs'),assert=require('node:assert/strict');
const {plan,extra,stats}=require('./dist/plan.json'), groups={}, report={};
let v=(...p)=>new T.Vector3(...p), sun=v(-.46,.79,.38).normalize();
const files=new Map();
function read(n){
 if(files.has(n))return files.get(n);
 const b=fs.readFileSync('models/'+n+'.glb'),len=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+len));
 assert.equal(b.readUInt32LE(8),b.length);
 const read=i=>{
  let a=j.accessors[i],bv=j.bufferViews[a.bufferView],off=28+len+(bv.byteOffset||0)+(a.byteOffset||0);
  assert(!bv.byteStride);let A=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array})[a.componentType];
  return new A(b.buffer,b.byteOffset+off,a.count*(a.type==='SCALAR'?1:3))
 };
 const all=[];
 function visit(k,parent,group=null){
  let n=j.nodes[k], m=new T.Matrix4();
  if(n.matrix)m.fromArray(n.matrix);else m.compose(v(...(n.translation||[0,0,0])),new T.Quaternion(...(n.rotation||[0,0,0,1])),v(...(n.scale||[1,1,1])));
  m.premultiply(parent);
  if(n.name==='lid')group=Object.assign({name:n.name},{pivot:v().setFromMatrixPosition(m)});
  for(let c of n.children||[])visit(c,m,group);
  if(n.mesh!==undefined)for(let p of j.meshes[n.mesh].primitives){
    let hex=j.materials[p.material].name.slice(1);
    assert(/^[\da-f]{6}$/.test(hex));
    let pos=read(p.attributes.POSITION),idx=read(p.indices),arr=[];
    for(let i=0;i<pos.length;i+=3)arr.push(v().fromArray(pos,i).applyMatrix4(m));
    for(let i=0;i<idx.length;i+=3){
     let tri=[arr[idx[i]],arr[idx[i+1]],arr[idx[i+2]]];
     let a=tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0]));assert(a.length()>1e-9,n.name);
     all.push({tri,hex,group})
    }
  }
 }
 j.scenes[j.scene].nodes.forEach(k=>visit(k,new T.Matrix4()));
 files.set(n,all);return all
}
let triangles=0;
for(const {name,x,y,z,yaw,scale,tag} of plan){
 const pos=v(x,y,z),rot=new T.Matrix4().makeRotationY(yaw*Math.PI/180),all=read(name);
 const root=tag|| (name==='cut_stone'?'yard'+Math.floor(x/14)+'_'+Math.floor(z/15):name==='hanging_board'||x<-12?'barn':x>13?'house':z>8?'garage':'square');
 let box=new T.Box3();
 for(let {tri,hex,group} of all){
  let k=root+(group?'_lid':'');
  let org=group?group.pivot.clone():v();
  const a=groups[k]??={pos:tag?org.clone().applyMatrix4(rot).add(pos).toArray():[0,0,0],yaw:tag?yaw:0,vert:[],index:[],map:new Map()};
  const vs=tri.map(p=>p.clone().multiplyScalar(scale).applyMatrix4(rot).add(pos));
  let normal=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).normalize();
  let color=new T.Color(parseInt(hex,16));
  for(let t=0;t<3;t++){
   let p=vs[t],q=tag?tri[t].clone().sub(org):p;box.expandByPoint(p);
   let lit=.78+.24*Math.max(0,normal.dot(sun))+.123*normal.y+.073*normal.z-.061*normal.x;
   if(normal.y<-.68)lit*=.78;
   let story=['timber_barn','weigh_house','garage'].includes(name);
   if(story)lit*=1-.19*Math.min(1,Math.max(0,(p.y-2.7)/1.25));
   if(p.y<.4)lit*=.77+.23*p.y/.4;
   if(!story&&p.x>14&&p.x<24&&p.z<3.9&&p.z>-4&&p.y<3)lit*=.91;
   if(name==='ridge_flag'||hex==='ffe8b0'||hex==='ffc55c')lit+=.11;
   const rgb=[color.r*(lit+.035),color.g*lit,color.b*(lit-.035)+.029].map(a=>Math.max(1,Math.min(255,Math.round(a*255))));
   const val=[...q.toArray().map((c,i)=>Math.round((c-(i===0?1:0))*1000)),...rgb];let code=val.join();
   let ix=a.map.get(code);if(ix===undefined){ix=a.vert.length;a.map.set(code,ix);a.vert.push(val)}
   a.index.push(ix)
  }
  triangles++
 }
 (report[name]??=[]).push({center:pos.toArray(),min:box.min.toArray().map(x=>+x.toFixed(3)),max:box.max.toArray().map(x=>+x.toFixed(3)),tri:all.length});
}
let bank={extra,groups:{}},bytes=0;
for(let [k,{pos,yaw,vert,index}] of Object.entries(groups)){
 let buf=Buffer.alloc(vert.length*9+index.length*2),i=0;
 for(let p of vert)for(let j=0;j<3;j++){buf.writeInt16LE(p[j],i);i+=2}
 for(let p of vert)for(let j=3;j<6;j++)buf[i++]=p[j];
 for(let n of index){buf.writeUInt16LE(n,i);i+=2}
 bank.groups[k]={pos,yaw,n:vert.length,b:buf.toString('base64')};bytes+=i
}
assert(stats.every(s=>report[s.name]?.length));let metrics={art:stats.length,placements:plan.length,parts:stats.reduce((n,s)=>n+s.parts,0),triangles,bytes,batches:Object.keys(groups).length};
console.log(metrics);
fs.writeFileSync('dist/qa.json',JSON.stringify({metrics,report},null,1));
fs.writeFileSync('dist/art.json',JSON.stringify(bank))
