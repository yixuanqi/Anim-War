// Shared authoring API. All measurements are in metres, Three.js Y up.
import fs from 'node:fs';
import assert from 'node:assert/strict';
let {colors}=JSON.parse(fs.readFileSync('style/tokens.json'));
let f=x=>{assert(Number.isFinite(x));return +x.toFixed(6)},v=(x,y,z)=>[f(x),f(-z),f(y)].join(',');
export function create(){
 const plans={},instances=[],solids=[],targets={};let name,node,pivot,entry;
 function asset(id,fn){
  assert(/^[a-z][a-z0-9_]*$/.test(id)&&!plans[id]);name=id;node='';pivot=null;
  entry=plans[id]={src:'units("m")\n',inks:{},joints:{},swatches:{}};fn()
 }
 function at(joint,x,y,z,fn){
  assert(!node&&/^[a-z][a-z0-9_]*$/.test(joint));node=joint;pivot=[x,y,z];entry.joints[node]=pivot;
  fn();node='';pivot=null
 }
 function piece(expr,c,x,y,z,ink=0,rx=0,ry=0,rz=0){
  let hex=colors[c];assert(hex,'Missing style token '+c);assert(ink>=0&&ink<=.03);
  let col=[0,2,4].map(i=>f(parseInt(hex.slice(i,i+2),16)/255));
  const key='p'+String(Object.keys(entry.inks).length+1).padStart(4,'0');
  entry.inks[key]=ink;entry.swatches[c]=(entry.swatches[c]||0)+1;
  entry.src+=key+' = '+expr+(rx||ry||rz?' | rot('+v(rx,ry,rz)+')':'')+' | move('+v(x,y,z)+') | mat("m'+hex+'",color=('+col+'))'+(node?' | group("'+node+'",pivot=('+v(...pivot)+'))':'')+'\n';
 }
 function b(c,x,y,z,w,h,d,ink=.008,round=0,rz=0,rx=0,ry=0){
  assert(Math.min(w,h,d)>0&&round*2<Math.min(w,h,d),name+' bevel');
  piece('box('+[w,d,h].map(f)+')'+(round?' | bevel(all,'+f(round)+')':''),c,x,y,z,ink,rx,ry,rz)
 }
 function drum(c,x,y,z,r,h,axis='y',n=12,ink=.006){
  piece('cyl('+f(r)+','+f(h)+',axis='+({x:'x',z:'y',y:'z'}[axis])+',segs='+n+')',c,x,y,z,ink)
 }
 function beam(c,x0,y0,x1,y1,z,t,d,ink=.007){
  b(c,(x0+x1)/2,(y0+y1)/2,z,Math.hypot(x1-x0,y1-y0),t,d,ink,0,Math.atan2(y1-y0,x1-x0)*180/Math.PI)
 }
 function put(asset,x=0,y=0,z=0,rot=0,scale=1){
  assert(plans[asset]&&scale>0);instances.push({asset,x,y,z,rot,scale})
 }
 function solid(id,...dim){assert(dim.length===6&&dim.every(Number.isFinite)&&Math.min(...dim.slice(3))>0);solids.push([id,...dim])}
 function target(id,x,y,z,r){targets[id]=[x,y,z,r]}
 function badge(x,y,z,size=1,dir=1){
  // 01b emergency pouch, four stitches and the slanted patch.
  b('white',x,y,z,1.04*size,.354*size,.04,.007,.012,36.67);
  b('teal',x,y,z+dir*.034,.366*size,.312*size,.036,.004,.008,36.67);
  for(let s of [-1,1])for(let h of [-1,1]){
   const a=.344*s*size, m=.07*h*size;
   drum('strap',x+a*.802-m*.597,y+a*.597+m*.802,z+dir*.028,.021*size,.021,'z',7,0)
  }
 }
 function frame(c,x,y,z,w,h,t,d){
  for(let k of [-1,1]){b(c,x,y+k*(h-t)/2,z,w,t,d);b(c,x+k*(w-t)/2,y,z,t,h-2*t,d)}
 }
 return {asset,at,b,drum,beam,piece,put,solid,target,badge,frame,plans,instances,solids,targets}
}
