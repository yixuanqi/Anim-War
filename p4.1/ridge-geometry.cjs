// node ridge-geometry.cjs --release --file=dist/index.html
// The collision cross sections and mesh rays below do not use enemy AI.
// They check actual map geometry, not player performance or hit rates.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const {context,code}=require('./p3test.cjs');
const round=n=>+n.toFixed(3);
async function measure(){
 for(let i=0;!readied&&i<200;i++){
  if(queue.length)queue.shift()();
  await new Promise(r=>setTimeout(r,2))
 }
 assert(readied,'boot: '+$('#loading span').textContent);
 startRidge41('C',0,72);
 const errors=[];
 const check=(x,s)=>{if(!x)errors.push(s)};
 function free(x,z,duck=false){
  const [u,v]=displace(x,z,blocks,duck);
  return Math.hypot(u-x,v-z)<.0001;
 }
 function gates(duck){
  const spans=[];let row;
  for(let i=-95*40;i<=95*40;i++){
   const x=i/40;
   if(!free(x,-93,duck)){row=null;continue}
   if(!row){row={x0:x,x1:x,width:0};spans.push(row)}
   row.x1=x;row.width=round(x-row.x0)
  }
  return spans
 }
 const stand=gates(false),crouch=gates(true);
 check(stand.length===2&&crouch.length===3,'expected two standing exits and one crouched exit');
 for(const x of [-53,10,59]){
  check(free(x,-93,true),'blocked crouch at '+x);
  check(free(x,-93)===(x!==59),'wrong standing passage at '+x);
 }
 check(!free(0,-93,true),'middle fence can be crossed');
 const full=(pt,eye=1.35)=>V(pt[0],floorAt(pt[0],pt[1])+eye,pt[1]);
 const span=(a,b,y=1.35)=>segmentClear353(full(a,y),full(b,y));
 const blockedWalls=[];
 for(const [x,z,w,d] of ridgeBlock41){
  const pts=w<d?[[x-w/2-1,z],[x+w/2+1,z]]:[[x,z-d/2-1],[x,z+d/2+1]];
  const closed=!span(...pts);
  if(closed)blockedWalls.push([x,z]);
  check(closed,'centre-of-wall shot passed at '+[x,z]);
  check(!free(x,z,true),'player can stand inside wall at '+[x,z]);
 }
 const lowCases=ridgeBags41.map(([x,z,w])=>{
  let n=0;
  const highBlocked=[],lowLeak=[];
  for(let i=-Math.floor(w*10-4);i<=Math.floor(w*10-4);i++){
   const xx=x+i*.05,a=[xx,z-2],b=[xx,z+2];
   n++;
   if(!span(a,b,1.95))highBlocked.push(round(xx));
   if(span(a,b,.96))lowLeak.push(round(xx));
  }
  return {x,z,samples:n,highBlocked,lowLeak,clearAt195:highBlocked.length===0,stoppedAt096:lowLeak.length===0}
 });
 check(lowCases.every(c=>c.clearAt195&&c.stoppedAt096),'one or more berms fail high/low test');
 const posts=duty41.map(([id,type,p])=>{
  const [x,n,a,b]=p,z=n-200,h=floorAt(x,z);
  check(free(x,z),id+' normal position unreachable');
  return {id,type,x,z,h,yaw:Math.atan2(a-x,b-n),weapon:weapon41[type]}
 });
 function fromPost(e,point,low){
  const target=full(point,low?.96:1.35);
  const dx=point[0]-e.x,dz=point[1]-e.z,d=Math.hypot(dx,dz);
  const r=e.weapon;
  if(d>r.reach||r.reach===0||Math.abs(vAngle(Math.atan2(dx,dz)-e.yaw))>r.spread*PI/180)return false;
  return vision353(V(e.x,e.h+1.89,e.z),target)&&openLane353(e,[],e.x,e.h,e.z,target)
 }
 const laneSummary={};
 for(const [id,waypoints] of Object.entries(ridgeRoads41)){
  let len=0,max=0,cur=0,total=0,peak=0,n=0,fail=0,firstBlocked=null;
  const contact={},intervals=[];let last='';
  for(let j=1;j<waypoints.length;j++){
   const [x,z]=waypoints[j-1],[w,d]=waypoints[j],r=Math.hypot(w-x,d-z),m=Math.ceil(r/.2),step=r/m;
   for(let i=1;i<=m;i++){
    const u=x+(w-x)*i/m,v=z+(d-z)*i/m;
    const low=id==='drain'&&v<=-81&&v>=-103;
    len+=step;n++;
    if(!free(u,v,low)){fail++;firstBlocked??=[round(u),round(v)]}
    const g=posts.filter(e=>fromPost(e,[u,v],low)).map(e=>e.id);
    if(g.length){
     peak=Math.max(peak,g.length);total+=step;cur+=step;max=Math.max(max,cur);
     for(const unit of g)contact[unit]=(contact[unit]||0)+step;
    }else cur=0;
    if(last!==g.join(',')){
     if(g.length)intervals.push({at:[round(u),round(v)],units:g,len:0});
     last=g.join(',');
    }
    if(g.length)intervals.at(-1).len+=step;
   }
  }
  for(const row of intervals)row.len=round(row.len);
  for(const key of Object.keys(contact))contact[key]=round(contact[key]);
  laneSummary[id]={samples:n,blocked:fail,firstBlocked,metres:round(len),withinFireArc:round(total),longest:round(max),peak,contact,intervals};
  check(!fail,id+' physically obstructed on path, first '+firstBlocked);
 }
 return {errors,gateCut:{z:-93,step:.025,stand,crouch},hardWalls:{count:ridgeBlock41.length,stoppedCentre:blockedWalls.length},lowCases,laneSummary}
}
async function main(){
 const math=Object.create(Math);let n=123;
 math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 const api={...context(),Math:math,location:{search:''},round};
 const result=await Function(...Object.keys(api),code+'\nreturn ('+measure.toString()+')()')(...Object.values(api));
 const release=process.argv.includes('--release');
 const report={version:'P4.1',artifact:release?'release':'source',gameSourceSha256:createHash('sha256').update(code).digest('hex'),
  notes:'World X/Z metres. Static guard post, normal direction, angular limit and weapon range; checks actual 3D eye and estimated ready-muzzle lines against mesh triangles. No turning, weather, peer blocking or time. Gate widths measure available character centres. Not a hit probability.',...result};
 const out=path.join(__dirname,'qa/41/ridge-geometry'+(release?'':'-source')+'.json');
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(result));
 if(result.errors.length)throw Error(result.errors.join('; '));
}
main().catch(e=>{console.error(e);process.exitCode=1});
