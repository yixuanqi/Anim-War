'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const legacy=require('../../v2/kinetics/score.cjs');
const {classify}=process.env.TEMPO_BEFORE?legacy:require('./index.cjs');
function motion(mutate,phase='aim'){
 return {kind:'motion',height:2,speed:0,mode:phase,dt:1/30,frames:Array.from({length:30},(_,i)=>({
  roll:0,lateral:0,feet:[0,0],stock:.01,phase,visibleGun:true,aiming:phase==='aim',yaw:0,
  root:[0,0],soles:[[0,0],[0,0]],planted:[true,true],...mutate(i)
 }))}
}
function encounter(mutate,patch={}){
 return {kind:'encounter',job:'combat',action:'hold',weapon:'ranged',shots:0,confirmed:false,distances:Array(25).fill(12),
 dt:.1,memory:.8,intelAge:null,escort:false,timeline:Array.from({length:25},(_,i)=>({
  sight:false,heard:false,report:false,shot:false,aimed:false,opaque:false,casualty:false,
  role:'combat',order:false,task:'hold',...mutate(i)
 })),...patch}
}
const check=(s,want)=>{const original=structuredClone(s),r=classify(s);assert.equal(r.flag,want,r.reason);assert.deepEqual(s,original)};
const middle=i=>i>=11&&i<=14;
const cases=[
 ['连续瞄准短周期角度来回翻转',motion(i=>({yaw:.32*Math.cos(i*Math.PI/4)})),true],
 ['无射击数据的值勤轨迹仍可测救援', {kind:'encounter',job:'support',dt:.2,distances:Array(12).fill(23),timeline:Array.from({length:12},()=>({role:'support',order:false,task:'rescue',casualty:false}))},true],
 ['四帧枪托脱离，同时期中位数不变',motion(i=>middle(i)?{stock:.18}:{}),true],
 ['短时空手瞄准',motion(i=>middle(i)?{visibleGun:false,stock:null}:{}),true],
 ['换弹期间不要求持枪',motion(i=>middle(i)?{phase:'reload',aiming:false,visibleGun:false,stock:null}:{}),false],
 ['单帧微小枪托噪声',motion(i=>i===12?{stock:.081}:{}),false],
 ['连续支撑脚横滑',motion(i=>({soles:[[Math.min(i,6)*.036,0],[0,0]]}),'walk'),true],
 ['摆动脚不能当支撑脚',motion(i=>({soles:[[i*.12,0],[0,0]],planted:[false,true]}),'walk'),false],
 ['动作切换瞬移',motion(i=>i>14?{phase:'walk',root:[.58,0]}:{},'idle'),true],
 ['传送重置骨骼和脚底位置',motion(i=>i>14?{reset:i===15,root:[12,0],soles:[[12,0],[12,0]],yaw:2}:{}),false],
 ['角度绕回不能当瞬转',motion(i=>({yaw:i>14?-3.13:3.13})),false],
 ['站姿瞬转',motion(i=>({yaw:i>14?1.5:0})),true],
 ['隔墙锁定开枪',encounter(i=>({opaque:true,aimed:true,shot:i===15}),{shots:1}),true],
 ['间接情报仅用于搜索',encounter(i=>({opaque:true,task:'search',report:i%6===0}),{action:'search',distances:Array.from({length:25},(_,i)=>19-i*.21)}),false],
 ['无情报追踪隐蔽目标',encounter(()=>({task:'search',role:'support'}),{job:'support',weapon:'none',action:'search',distances:Array.from({length:25},(_,i)=>19-i*.21)}),true],
 ['记忆失效后仍锁定',encounter(i=>({heard:i===0,aimed:i>=12})),true],
 ['救援目标失效后继续救援',encounter(i=>({casualty:i<6,task:'rescue'}),{action:'rescue',escort:true}),true],
 ['撤出担架后的反应延迟',encounter(i=>({casualty:i<6,task:i<8?'rescue':'hold'}),{action:'rescue',escort:true}),false],
 ['未授权换岗',encounter(i=>({role:i>=14?'support':'combat'})),true],
 ['先收到调令后换岗',encounter(i=>({role:i>=14?'support':'combat',order:i===13})),false],
 ['观测与距离错位',encounter(()=>({}),{distances:[1,2]}),null]
];
for(const [name,data,want] of cases)test(name,()=>check(data,want));
