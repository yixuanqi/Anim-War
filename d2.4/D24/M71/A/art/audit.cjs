// Validate the exact quantized buffers embedded in the standalone game, not just the GLBs.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {groups,extra}=require('./dist/art.json'),{plan,stats}=require('./dist/plan.json'),{metrics,report}=require('./dist/qa.json');
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const ok=[],check=(name,b)=>{assert(b,name);ok.push(name)};
const xyz={};let tris=0,bad=0;
for(let [k,a] of Object.entries(groups)){
 const b=Buffer.from(a.b,'base64');const n=a.n;
 assert.equal((b.length-9*n)%6,0);assert(n<65536);
 const v=xyz[k]=Array.from({length:n},(_,i)=>[0,1,2].map(j=>b.readInt16LE(6*i+j*2)+(j?0:1000)));
 const sub=(a,b)=>a.map((n,i)=>n-b[i]);
 for(let i=9*n;i<b.length;i+=6){
  let [p,q,r]=[0,2,4].map(d=>v[b.readUInt16LE(i+d)]);assert(p&&q&&r);
  let [x,y,z]=sub(q,p),[a,c,d]=sub(r,p);
  if(Math.hypot(y*d-z*c,z*a-x*d,x*c-y*a)===0)bad++;
  tris++
 }
}
check('triangles after quantization',tris===metrics.triangles&&bad===0);
check('strict Sculta parts',stats.length>=10&&stats.every(x=>x.watertight&&!x.nonmanifold&&!x.degenerate&&!x.boundary));
check('placement coverage',plan.length===metrics.placements&&stats.every(x=>plan.some(y=>x.name===y.name)));
const manifest={};
for(const s of stats){
 const file='models/'+s.name;
 const glb=fs.readFileSync(file+'.glb'),src=fs.readFileSync(file+'.sculta');
 assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);assert.equal(glb.readUInt32LE(8),glb.length);
 const data=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
 assert.equal(hash(src),s.source, s.name+' edited source must be re-exported');
 assert.equal(hash(glb),s.glb, s.name+' GLB must be regenerated from editable source');
 for(const m of data.meshes)for(const part of m.primitives){
  const {NORMAL,POSITION}=part.attributes,na=data.accessors[NORMAL];
  assert.equal(na.count,data.accessors[POSITION].count);
  assert.equal(na.componentType,5126);
  const start=28+glb.readUInt32LE(12)+(na.byteOffset||0)+(data.bufferViews[na.bufferView].byteOffset||0);
  for(let j=0;j<na.count;j++){
   const normal=[0,1,2].map(d=>glb.readFloatLE(start+j*12+d*4));
   assert(Math.abs(Math.hypot(...normal)-1)<1e-5,s.name+' unit normals');
  }
  const mat=data.materials[part.material],color=mat.pbrMetallicRoughness.baseColorFactor;
  assert(/^m[a-f0-9]{6}$/.test(mat.name)&&color.length===4&&color.every(x=>x>=0&&x<=1)&&color[3]===1);
 }
 
 assert.equal(data.nodes.filter(e=>e.mesh!==undefined).length,s.parts);
 if(s.name.endsWith('_chest'))assert(data.nodes.some(e=>e.name==='lid'));
 assert(src.toString().startsWith('units("m")'));assert(report[s.name].every(e=>e.max.every((m,i)=>Number.isFinite(m)&&m>e.min[i])));
 manifest[s.name]={glb:hash(glb),sculta:hash(src)}
}
check('GLB headers, node counts, world bounds and metre scale',Object.keys(manifest).length===stats.length);
let gaps=[];
for(let i=0;i<=100;i++){
 const x=1.668*i/100;
 gaps.push(1000*(groups.gate_right.pos[0]-groups.gate_left.pos[0]+2*x)+Math.min(...xyz.gate_right.map(a=>a[0]))-Math.max(...xyz.gate_left.map(a=>a[0])))
}
check('closed seam <= 10mm',Math.abs(gaps[0])<=10);
check('monotonic sliding and 3.3m clearance',gaps.at(-1)>3300&&gaps.every((g,i)=>!i||g>gaps[i-1]));
const lids={};
for(let k of ['meds','parts']){
 const p=groups[k+'_lid'].pos,base=groups[k].pos;
 check(k+' pivot',Math.abs(p[1]-.967)<1e-6&&Math.abs(Math.abs(p[2]-base[2])-.591)<1e-6);
 let v=xyz[k+'_lid'],peak=0,low=10000;
 for(let i=0;i<=100;i++){
  const angle=i*.0051*Math.PI;
  for(let [x,y,z] of v){
   let h=967+y*Math.cos(angle)+z*Math.sin(angle);
   peak=Math.max(peak,h);low=Math.min(low,h);
  }
 }
 let goods=xyz[k+'_goods'];const height=Math.max(...goods.map(v=>v[1]))-65;
 check(k+' lid sweep and roof clearance',low>690&&peak<2350&&peak>2150);
 check(k+' stowed contents fit',height<961&&goods.every(([x,y,z])=>Math.abs(x)<880&&Math.abs(z)<490));
 const rearmostPoint=Math.max(...v.map(([x,y,z])=>y*Math.sin(.51*Math.PI)-z*Math.cos(.51*Math.PI)));
 check(k+' hatch clear when open',.591-rearmostPoint/1000>.275);
 lids[k]={hinge:p,peakMm:Math.round(peak),closedContentsHeightMm:height}
}
// M5 carried a list of 24 extra solids. M6 derives physical pieces from this yard.
check('01b added solids aligned to visible assets',extra.length===10&&extra.every(([x,y,z,w,h,d,id])=>{
 const expected={pole:['water_tower'],drum:['drum'],freight:['freight'],chest:['water_chest','supply_chest']}[id];
 return expected&&expected.some(k=>report[k].some(({min,max})=>[x,y,z].every((c,i)=>c>=min[i]&&c<=max[i]&&[w,h,d][i]>0)));
}));
const page=fs.readFileSync(process.argv[2]||'../dist/shuangxi.html');
const s=page.toString();
check('inline only',!/<script[^>]+\bsrc=|<link\b[^>]+href=|<img[^>]*src="https?:/i.test(s));
check('private storage',!s.includes('animwar.shuangxi.yard1b')&&s.includes("SX_KEY='animwar.m6.sculta."));
check('no capture seam',!s.includes('window.nextPhoto')&&!s.includes('SNAPplay')&&!s.includes('window.runYard=')&&!s.includes('labTesting'));
check('runtime exact GSAP bundle',s.includes(fs.readFileSync('../gsap.cjs','utf8').replace(/\r\n/g,'\n')));
check('code and geometry inline',s.includes(fs.readFileSync('dist/art.json','utf8')));
const result={ok,metrics,degenerateAfterQuantization:bad,gapMm:gaps.filter((_,i)=>i%25===0).map(Math.round),lids,manifest,page:{size:page.length,sha256:hash(page)}};
console.log(result.ok.length,'checks',result.page);
assert.equal(result.ok.length,20);fs.writeFileSync(process.argv[3]||'dist/audit.json',JSON.stringify(result,null,2))

