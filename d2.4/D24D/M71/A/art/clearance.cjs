// Independent ray samples through the final, quantized runtime geometry. No geometry library at runtime.
const fs=require("node:fs"),T=require('../three.js');
const base=process.argv[2]||'dist';
const {groups,extra}=JSON.parse(fs.readFileSync(base+'/art.json'));
const {report}=JSON.parse(fs.readFileSync(base+'/qa.json'));
const meshes=[],names=[],result=[],cases=[];
const ray=(a,b)=>{
 const r=new T.Vector3(...a),d=new T.Vector3(...b).sub(r);
 const q=new T.Raycaster(r,d.clone().normalize(),0,d.length());
 return q.intersectObjects(meshes,false).map(o=>o.object.name)
};
for(const [key,g] of Object.entries(groups)){
 if(['gate_left','gate_right'].includes(key))continue;
 let {n,b,pos,yaw}=g,B=Buffer.from(b,'base64');
 let p=new Float32Array(3*n);
 for(let i=0;i<3*n;i++)p[i]=B.readInt16LE(2*i)*.001+(i%3?0:1);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));
 geo.setIndex(Array.from({length:(B.length-9*n)/2},(_,i)=>B.readUInt16LE(9*n+i*2)));
 let mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.name=key;
 mesh.position.set(...pos);mesh.rotation.y=yaw*Math.PI/180;mesh.updateMatrixWorld(true);meshes.push(mesh)
}
const ok=(name,pass,details)=>cases.push({name,pass:!!pass,details});
const clear=(key,a,b,goal=true)=>{
 const hits=ray(a,b);
 ok(key,!hits.length===goal,{a,b,hits:[...new Set(hits)]});
}
for(const [x,z,tag] of [[-20.44,5,'coat'],[22,4,'desk']]){
 for(const xx of [x-.82,x,x+.82])for(const y of [1.22,2.31])clear(tag+' south opening',[xx,y,z-.3],[xx,y,z+.3]);
 for(const y of [.91,2.85])clear(tag+' south sill & top',[x,y,z-.45],[x,y,z+.45],false);
}
for(let x of [-1.75,.5,3,4.7]){
 for(const y of [1,2.3,2.89])clear('repair bay sightline',[x,y,15.67],[x,y,16.31]);
 for(const y of [.27,3.38])clear('repair bay timber',[x,y,15.67],[x,y,16.31],false)
}
for(const [x,w] of [[-22,1.4],[14,1.7]])for(const z of [-w+.17,0,w-.17]){
 clear('west window',[x-.51,1.15,z],[x+.51,1.15,z]);clear('west sill',[x-.51,.51,z],[x+.51,.51,z],false)
}
for(let z of [-1.09,0,1.09])clear('no second blue door',[-12.65,1.17,z],[-11.56,1.17,z]);
for(let x=14;x<=24;x+=.25)for(let z=4.934;z<7;z+=.24)clear('departing lorry roof',[x,2.02,z],[x,3.49,z]);
for(let y=.15;y<3.075;y+=.14)for(let z of [4.313,4.46,4.61,4.75,4.907])clear('both gate rails',[14.728,y,z],[21.272,y,z]);
for(let [id,pos] of [['meds',[18,0,-1.74]],['parts',[2.62,0,14.689]],['waybill',[22,1.311,2.8]]])ok(id+' pivot',JSON.stringify(groups[id].pos)===JSON.stringify(pos));
ok('no M5 obstacle import',extra.filter(i=>i[6]==='chest').length===2&&extra.length<14);
for(const k of ['drum','tyres','beam_scale','supply_chest','water_chest','water_tower','garage','weigh_house','timber_barn'])ok(k+' ground contact',Math.abs(report[k][0].min[1])<=.005);
ok('sign retires with barn',ray([-11.43,3.51,0],[-11.81,3.51,0]).includes('barn'));
for(const r of report.cut_stone)ok('wall units meet ground or previous course within 6 mm',Math.abs(r.min[1]-.442*Math.round(r.min[1]/.442))<=.006);
const errors=cases.filter(c=>!c.pass),summary={count:cases.length,errors,cases};
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(summary,null,1));
console.log({checks:cases.length,failed:errors.length,failures:[...new Set(errors.map(a=>a.name))]});
if(errors.length)process.exitCode=1;

