'use strict';
module.exports.run=function run(){
 sxMute=true;
 const summary=[];
 for(const x of [15.5,15.8,16,16.4,16.8,17,17.2,19,19.4,19.8,20.2,20.6])for(const yaw of [Math.PI,Math.PI-.02,Math.PI+.02]){
 const d=freshSX(),p=d.player;
 Object.assign(p,{x:x-2.4,z:-30.95,yaw,view:yaw,layer:'land',stance:0,prone:0,crouch:0});
 beginSX(d);
 let invalid=bodyBlockedSX(p,p.x,p.z)?.id||'',first=null,before=null,arrive=null,retreat=null;
 if(invalid){summary.push({x,yaw,invalid});continue}
 const tap=()=>{inputSX('KeyZ');inputSX('KeyZ',false)};
 for(let step=1;step<=165;step++){
  if(step===1)inputSX('KeyD');
  if(step===26){arrive=[p.x,p.z];inputSX('KeyD',false);tap()}
  if(step===52){tap();inputSX('KeyW')}
  if(step===78){inputSX('KeyW',false);inputSX('KeyS');before=p.z}
  if(step===108){inputSX('KeyS',false);retreat=p.z-before;tap()}
  if(step===134)inputSX('KeyS');
  stepSX();
  if(d.tick!==step)throw Error('侧移实走中断 '+x);
  const blocked=bodyBlockedSX(p,p.x,p.z)?.id||'';
  if(blocked&&!first)first={step,blocked};
 }
 inputSX('KeyS',false);
 summary.push({x,yaw,arrive,first,retreat,end:p.z,before});
 }
 return {n:summary.length,invalid:summary.filter(q=>q.invalid).length,stuck:summary.filter(q=>q.first&&q.retreat===0).length,summary}
}
module.exports.analyze=function analyze(data){
 if(data.n!==36||data.invalid||data.summary.some(r=>!Number.isFinite(r.retreat)))throw Error('起身邻近样本无效');
 return {...data,checks:data.summary.map(({x,yaw,arrive,first,retreat,before,end},i)=>({
   id:'side/'+i,ok:!first&&retreat>.6,step:first?.step??107,
   message:'侧移后起身，身体不能嵌入障碍且应能直接退出',
   detail:{x,yaw,arrive,first,retreat,before,end}
 }))};
};

