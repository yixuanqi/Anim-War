const probe=require('./probe.cjs');
function run(){
 let checks=[],failures=[];
 for(const role of ['guard','porter']){
 for(const id of ['guard','extraWatch']){
 beginSX(freshSX());sxMute=true;
 const e=sx.units[0],p=sx.player;
 Object.assign(e,{id,role,mode:'duty',x:-11,z:-11,yaw:-1.72,post:3});
 Object.assign(p,{x:e.x+10*sin(e.yaw),z:e.z+10*cos(e.yaw),stance:0,prone:0});
 for(let i=0;i<120;i++){sx.tick++;sx.sec=sx.tick/30;senseSX(e,p,1/30)}
 let at=t=>sxLog.find(r=>r.type===t&&(r.detail===id||r.detail?.who===id))?.tick||null;
 const rec={role,id,notice:at('notice'),confirm:at('confirm'),shot:at('shot')};
 if(!rec.notice||rec.notice>30||!rec.confirm||rec.confirm>90||(role==='guard'?(!rec.shot||rec.shot-rec.confirm>90):!!rec.shot))failures.push(rec);
 checks.push(rec)
 }}
 return {summary:checks,failures}
}
const red=process.argv.includes('--red');
probe(red?'M71/dist/Anim-War-Motion-B.html':(process.argv[2]||'dist/yard.html'),run,'evidence/'+(red?'M71':'candidate')+'/role.json')
