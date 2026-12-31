'use strict';
// A live, file:// board for local runs. Each task owns an append-only event log.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [run,id,state,...note]=process.argv.slice(2);
assert.match(run||'',/^[a-z0-9_-]{1,40}$/);
const base=path.resolve(__dirname,'..','.m9-work','runs');
const dir=path.join(base,run);
const jobs=run.startsWith('r83-')?{
  root:['主 Agent','统筹 · 冻结、集成与验收','全程'],
  fabric:['A · fabric','布料垂坠与支撑检测','检测'],
  visibility:['B · visibility','地形遮挡与镜头连续性','检测'],
  new_lab:['C · new_lab','独立命题与跨项目盲测','检测'],
  prone:['D · prone','伏地、举枪、起身','动作'],
  stride:['E · stride','横移节拍与受伤步态','动作'],
  slope:['F · slope','陡坡镜头与防晕','动作'],
  jury_a:['G · jury_a','独立盲评 · 身体运动','复核'],
  jury_b:['H · jury_b','独立盲评 · 镜头与构图','复核']
}:{
  root:['主 Agent','统筹 · 基线、集成与交付','全程'],
  gait_check:['A · gait_check','支撑脚、横移与滑步','R8.1'],
  sight_check:['B · sight_check','枪口可见性与换姿净空','R8.1'],
  blind_lab:['C · blind_lab','独立盲题与跨项目验证','R8.1'],
  legs:['A · legs','步态与地面支撑','R8.2'],
  arms:['B · arms','持枪、瞄准与卧姿','R8.2'],
  carry:['C · carry','双人协同与负重','R8.2'],
  review_a:['D · review_a','独立评审 · 运动与接触','复核'],
  review_b:['E · review_b','独立评审 · 镜头与可读性','复核']
};
function check(p){assert(!path.relative(p,fs.realpathSync.native(p))&&!fs.lstatSync(p).isSymbolicLink())}
function template(){
  let html=fs.readFileSync(path.join(__dirname,'agent-board.html'),'utf8').replace('/*JOBS*/',JSON.stringify(jobs));
  if(run.startsWith('r83-'))html=html.replace('R8.1　Game Checker 2.3　 /　R8.2　角色动画','R8.3　Game Checker 2.4　 /　角色动作与陡坡相机')
    .replaceAll("'R8.1'","'检测'").replaceAll("'R8.2'","'动作'").replace('验收完成','本轮任务已结束');
  return html;
}
check(base);
if(id==='init'){
  fs.mkdirSync(dir);check(dir);
  const page=template();
  for(const k of Object.keys(jobs))fs.writeFileSync(path.join(dir,k+'.js'),'',{flag:'wx'});
  fs.writeFileSync(path.join(dir,'AgentBoard.html'),page,{flag:'wx'});
  console.log(dir);
}else if(id==='snapshot'){
  check(dir);
  const history=[];
  for(const key of Object.keys(jobs)){
    const file=path.join(dir,key+'.js');check(file);
    const lines=fs.readFileSync(file,'utf8').split(/\r?\n/).filter(Boolean);
    for(const line of lines){
      const event=JSON.parse(line.match(/^record\((.*)\);$/)[1]);
      assert.equal(event[1],key);
      assert.equal(event.length,4);assert(Number.isFinite(event[0]));
      history.push(event);
    }
  }
  assert(history.length>0);
  const target=path.join(dir,'AgentHistory.html');
  const page=template()
    .replace('/*HISTORY*/',()=>JSON.stringify(history).replaceAll('<','\\u003c'));
  fs.writeFileSync(target,page,{flag:'wx'});
  console.log(target,history.length);
}else{
  assert(Object.hasOwn(jobs,id));
  assert(['run','wait','done','block','check','fix'].includes(state));
  const text=note.join(' ').trim();
  assert(text&&text.length<=230);
  check(dir);
  const file=path.join(dir,id+'.js');check(file);
  assert(fs.statSync(file).nlink===1);
  const event=[Date.now(),id,state,text];
  fs.appendFileSync(file,'record('+JSON.stringify(event)+');\n');
  console.log(event);
}
