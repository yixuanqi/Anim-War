import {create} from './kit.mjs';
import {build} from '../recipes/station.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const arg=process.argv[2],tools=resolve(arg||'tools');
const {loadSculta}=await import(pathToFileURL(join(tools,'edge.mjs')));
const engine=await loadSculta(fs.readFileSync(join(tools,'sculta.wasm')));
const def=JSON.parse(fs.readFileSync('recipes/station.json'));
let kit=create();build(kit,def);
let {plans,instances,solids,targets}=kit,shapeRefs={},summary=[],sha=b=>createHash('sha256').update(b).digest('hex');
for(const [name,{src,inks,swatches,joints}] of Object.entries(plans)){
 let s=engine.createSession();
 try{
  const a=s.eval(src,{strict:true});assert(a.ok&&!a.boolean_approximate,name);
  let pieces=Object.values(a.parts);
  assert.equal(pieces.length,Object.keys(inks).length);
  shapeRefs[name]={};
  for(let [key,p] of Object.entries(a.parts)){
   const [x,y,z]=p.bbox_min,[X,Y,Z]=p.bbox_max;
   shapeRefs[name][key]=[x,z,-Y,X,Z,-y].map(u=>+u.toFixed(6))
  }
  for(let p of pieces)assert(p.consistent_winding&&!p.non_manifold_verts&&p.watertight&&p.volume>0&&!p.degenerate_faces&&!p.non_manifold_edges&&!p.nan_verts&&!p.boundary_edges,name);
  let g=Buffer.from(s.exportSceneBytes('glb'));
  const j=JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12)));
  const meshes=j.nodes.filter(n=>n.mesh!==undefined);
  assert.equal(meshes.length,pieces.length);
  for(let o of meshes)assert(Object.hasOwn(inks,o.name));
  for(let [joint,pivot] of Object.entries(joints)){
   let n=j.nodes.find(o=>o.name===joint); assert(n&&n.children?.length);
   assert((n.translation||[0,0,0]).every((v,i)=>Math.abs(pivot[i]-v)<.0001))
  }
  let triangles=meshes.reduce((n,m)=>n+j.meshes[m.mesh].primitives.reduce((v,p)=>v+j.accessors[p.indices].count/3,0),0);
  fs.writeFileSync('assets/'+name+'.glb',g);
  fs.writeFileSync('assets/'+name+'.sculta',src);
  summary.push({name,parts:pieces.length,triangles,bytes:g.length,swatches,joints,src:sha(src),glb:sha(g),inks});
  console.log(name,pieces.length,triangles)
 }catch(e){console.error('asset',name,e.message.slice(0,360));process.exitCode=1;break}finally{s.free()}
}
if(!process.exitCode){
 assert(summary.every(a=>instances.some(p=>p.asset===a.name)));
 const tris=instances.reduce((t,i)=>t+summary.find(a=>a.name===i.asset).triangles,0);
 assert(tris<=def.triangleBudget);
 console.log('instances',instances.length,'triangles',tris);
 fs.writeFileSync('tests/bounds.json',JSON.stringify(shapeRefs));
 const inputs=Object.fromEntries(['pipeline/kit.mjs','pipeline/compile.mjs','recipes/station.json','recipes/station.mjs','recipes/supplies.mjs','style/tokens.json','tests/bounds.json'].map(f=>[f,sha(fs.readFileSync(f,'utf8').replaceAll('\r\n','\n'))]));
 fs.writeFileSync('assets/manifest.json',JSON.stringify({inputs,schema:'animwar/1',def,summary,instances,solids,targets,tris},null,1))
}
