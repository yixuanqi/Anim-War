'use strict';
const {inspectRoute}=require('../../core/traversal.cjs');

// This function is injected into an isolated QA response. No game source is
// rewritten. Actor state is only assigned at the starting fixture.
function run(){
 const cases=[],review=[];
 sxMute=true;
 const round=v=>+v.toFixed(5);
 function test(opts,exercise){
   const {id,title,x,z,layer='land',yaw=PI,phase='open',policy='pass',scenario,expected=[]}=opts;
   const d=freshSX(),p=d.player;
   for(const e of d.units)e.gone=true;
   Object.assign(p,{x,z,layer,yaw,view:yaw,pitch:.03,prone:0,crouch:0,stance:0});
   if(phase!=='open'){
     d.tick=phase==='broken'?westHit24:westWarn24;
     d.sec=d.tick/30;d.time=940+d.tick/90;
     Object.assign(d.river,{phase,fightAt:westFight24,warnAt:westWarn24,
       hitAt:phase==='broken'?westHit24:-1,closedAt:phase==='broken'?westHit24:-1});
   }
   beginSX(d);
   const frames=[],targets=[],limits=[],segments=[],extra=[];
   const row={id,title,scenario,phase,policy,kind:expected.length?'injected':'current',expected,
     frames,targets,limits,segments,extra};
   const capture=(stage,input)=>{
     const step=frames.length,b=bodyBlockedSX(p,p.x,p.z);
     if(sx.tick!==tick+step)throw Error('模拟未按步推进 '+id+' '+step);
     const direction={KeyW:0,KeyS:PI,KeyD:-PI/2,KeyA:PI/2}[input];
     const heading=p.view+direction;
     const ahead=direction==null?null:bodyBlockedSX(p,p.x+sin(heading)*.12,p.z+cos(heading)*.12);
     frames.push({step,x:round(p.x),z:round(p.z),layer:p.layer,yaw:round(p.yaw),view:round(p.view),
       input,stage,phase:sx.river.phase,blocked:b?.id||(b?'boundary':''),ahead:ahead?.id||'',height:round(floorAtSX(p)),
       vault:!!p.vault,wet:riverWet24(p),energy:round(p.energy)});
   };
   const tick=sx.tick;
   capture('起点','');
   if(opts.audit){
     const f=frames[0];
     if(f.blocked)review.push({id,title,...f,reason:'旧检查起点已与场景重叠，不能当作实走卡墙。另从合法位置验证渡口。'});
     return;
   }
   const step=()=>frames.length-1;
   const hold=(stage,key,n,until)=>{
     inputSX(key);
     try{
       for(let i=0;i<n;i++){
         stepSX();capture(stage,key);
         if(until?.(p))break;
       }
     }finally{inputSX(key,false)}
   };
   function turn(){
     const start=step();
     hold('原地转向','ArrowRight',24);
     hold('转回原向','ArrowLeft',24);
     row.turn=[start,start+24,step()];
   }
   const target=(id,x,z,layer,tol=.15)=>targets.push({id,step:step(),x,z,layer,tol});
   const check=(id,ok,message,detail)=>extra.push({id,step:step(),ok:!!ok,message:ok?'':message,detail});
   const bounded=(id,axis,min,max)=>limits.push({id,axis,min,max});
   const retreat=(n,min)=>{
     const start=step();hold('按 S 退回','KeyS',n);
     segments.push({id:'retreat',start,end:step(),dx:-sin(yaw),dz:-cos(yaw),min});
   };
   exercise({p,hold,turn,target,check,bounded,retreat,frames});
   row.inputs=sxTape.map(([t,k,down])=>[t-tick+1,k,down]);
   cases.push(row);
 }
 test({id:'dock-origin',title:'旧渡口 · 原层级脚本起点',x:18.9,z:-31.8,audit:true});
 const faces=[
   ['rail','木桥护栏',-42.99,-53,'timber',PI/2,-42.22,-53,'rail'],
   ['crate','石桥货箱',63.95,-34.9,'stone',PI,63.95,-36.15,'crate'],
   ['table','屋内桌沿',19.05,2.2,'land',PI/2,20.20,2.2,'table'],
   ['post','旧渡口 · 缆桩',14,-30.5,'land',PI,14,-30.884,'post'],
   ['board','旧渡口 · 停渡牌',18.9,-29.4,'land',PI,18.9,-31.08,'board'],
   ['wall','柴房实墙',-25.3,2.38,'land',PI/2,-22.71,2.38,'wall'],
   ['sill','柴房窗台 · 不按 F',-25.25,0,'land',PI/2,-22.66,0,'sill']
 ];
 for(const [id,title,x,z,layer,yaw,tx,tz,object] of faces){
   test({id,title,x,z,layer,yaw,policy:'deny',scenario:'靠近实体，原地转向，再退出'},
     ({p,hold,turn,target,check,bounded,retreat})=>{
       hold('贴近障碍','KeyW',36);
       target('approach',tx,tz,layer);
       const hit=bodyBlockedSX(p,p.x+sin(yaw)*.12,p.z+cos(yaw)*.12)?.id;
       check('face/obstacle',hit===object,'未接触指定障碍物',{object,hit:hit||''});
       if(yaw===PI)bounded(object,'z',tz-.15,z+3);
       else bounded(object,'x',x-3,tx+.15);
       turn();retreat(21,1.8);
     });
 }
 test({id:'window',title:'柴房窗 · 交互越窗',x:-25.25,z:0,yaw:PI/2,scenario:'按 F 翻入，转向，按 F 翻出后退'},
   ({hold,target,turn,retreat,frames,check})=>{
     hold('走近后窗','KeyW',18);
     hold('翻窗进入','KeyF',32);target('in',-20.76,0,'land');
     turn();hold('翻窗返回','KeyF',32);target('out',-23.28,0,'land');
     const starts=frames.filter((f,i)=>f.vault&&!frames[i-1].vault).length;
     check('vault/count',starts===2,'越窗次数不符',{starts});retreat(20,.9);
   });
 for(const phase of ['open','broken']){
   const when=phase==='open'?'断桥前':'断桥后';
   for(const [bridge,title,x] of [['timber','西木桥',-44],['stone','东石桥',67]]){
     const deny=bridge==='timber'&&phase==='broken';
     test({id:bridge+'-'+phase,title:title+' · '+when,phase,x,z:-31.8,policy:deny?'deny':'pass',
       scenario:deny?'走到断口并退回南岸':'南向北过桥，在北岸转向后原路返回'},
       ({hold,target,turn,bounded,check,frames})=>{
         const n=deny?145:300;
         hold('沿桥北行','KeyW',n);
         if(deny){
           target('gap',x,-42.4,'timber');bounded('gap','z',-42.45,-24);
         }else target('north',x,-60.6,'land');
         const deck=frames.filter(f=>f.z< -32&&f.z> -60);
         const wrong=deck.find(f=>f.layer!==bridge||f.wet||Math.abs(f.height)>.01);
         check('deck/layer',deck.length>0&&!wrong,'未在干燥桥面通过',{samples:deck.length,wrong:wrong||null});
         turn();hold('沿桥南返','KeyS',deny?112:n);target('south',x,-31.8,'land',.32);
         check('deck/settlement',sx.river.journey.length===(deny?0:2)&&sx.river.journey.every(j=>j.by===bridge&&!j.wet),
           '过桥记录、层级与实走路径不符',sx.river.journey);
       });
   }
   test({id:'ford-'+phase,title:'浅滩弯道与木桥下层 · '+when,phase,x:-49,z:-31.8,
     scenario:'沿浅水横移进入桥下，在弯道转身，过河后原路返回'},
     ({hold,target,turn,frames,check})=>{
       const path=[[-49,-40.55],[-44,-40.55],[-44,-51.45],[-49,-51.45],[-49,-60.25]];
       const walk=([x,z],i)=>{
         const a=frames.at(-1),horizontal=Math.abs(a.x-x)>.15;
         const axis=horizontal?'x':'z',goal=horizontal?x:z;
         const dir=Math.sign(goal-a[axis]);
         const key=horizontal?(dir===1?'KeyD':'KeyA'):(dir===1?'KeyS':'KeyW');
         // Slow walking from cold water and depleted stamina remains progress.
         const lowSpeed=2.88*.64*.7*.81;
         const budget=Math.ceil(Math.abs(goal-a[axis])*30/lowSpeed)+5;
         hold(i<5?'过浅滩':'原路折返',key,budget,p=>(goal-p[axis])*dir<=.04);
         target('bend-'+i,x,z,z< -60||z> -32?'land':'ford',.14);
       };
       path.forEach(walk);
       turn();
       [...path.slice(0,-1).reverse(),[-49,-31.8]].forEach((v,i)=>walk(v,i+5));
       const under=frames.filter(f=>Math.abs(f.z+46)<.1);
       check('ford/layer',under.length>=2&&under.every(f=>f.layer==='ford'&&f.height< -3&&f.wet),
         '桥下层级或涉水不正确',under.map(f=>[f.step,f.height,f.layer,f.wet]));
       check('ford/settlement',sx.river.journey.length===2&&sx.river.journey.every(j=>j.by==='ford'&&j.wet),
         '涉水记录与实走路径不符',sx.river.journey);
     });
 }
 test({id:'evacuate',title:'西木桥 · 预警时单向离开',x:-44,z:-33.5,yaw:0,phase:'warning',layer:'timber',
   policy:'oneway',scenario:'已在桥上可以回岸，预警时不能重新上桥'},
   ({hold,target,turn,check,frames})=>{
     hold('撤出桥面','KeyW',28);target('shore',-44,-30.81,'land');turn();
     hold('尝试重返','KeyS',28);target('stopped',-44,-31.95,'land');
     const invalid=frames.slice(28).find(f=>f.layer!=='land'||f.phase!=='warning');
     check('evacuate/closed',!invalid,'预警期重新踏入桥面',invalid||null);
   });
 test({id:'dock',title:'旧渡口 · 岸石和急流',x:15.35,z:-30.5,policy:'deny',scenario:'从缆桩和牌子之间走到岸石，另查急流通行规则'},
   ({p,hold,turn,target,bounded,retreat,check})=>{
     hold('靠近水域','KeyW',30);target('riverbank',15.35,-31.36,'land');
     const rock=bodyBlockedSX(p,p.x,p.z-.12)?.id;
     const lane=riverLane24(15.35,-32.04,'land',sx.river);
     check('dock/edge',rock==='bankRock'&&!lane,'挡路实体或急流规则异常',{rock:rock||'',lane});
     bounded('water','z',-32,-28);turn();retreat(20,1.7);
   });
 // A synthetic obstacle in a known clear lane, a sealed retreat at the wall,
 // and a removed wall. The expected planes come from authored fixtures.
 for(const blocked of [false,true]){
   const n=solidsSX.length;
   try{
     if(blocked)solidsSX.push(solidSX(-8,1,10,5,5,.2,'phantom'));
     test({id:blocked?'false-block':'corridor',title:blocked?'注入 · 通路中多出阻挡':'晒谷院 · 空旷通路',
       x:-8,z:12,scenario:'穿过已知净空，在终点转身后退',expected:blocked?['reach/open']:[]},
       ({hold,turn,target,retreat})=>{
         hold('直行通过','KeyW',36);target('open',-8,8.544,'land');turn();retreat(24,1.8);
       });
   }finally{solidsSX.length=n}
 }
 test({id:'jam',title:'注入 · 贴墙后退路被封',x:-25.3,z:2.38,yaw:PI/2,scenario:'贴墙后人为加入背侧阻挡',
   expected:['motion/retreat']},({hold,turn,target,retreat})=>{
     hold('贴近墙面','KeyW',36);target('approach',-22.708,2.38,'land');turn();
     const n=solidsSX.length;
     try{solidsSX.push(solidSX(-23.36,1,2.38,.2,5,3,'jam'));retreat(21,1.8)}
     finally{solidsSX.length=n}
   });
 const removed=solidsSX.findIndex(b=>b.id==='wall' && b.l< -21.95&&b.r> -22.05 && b.f<=2.38&&b.k>=2.38);
 if(removed<0)throw Error('缺少实墙反例夹具');
 const [wall]=solidsSX.splice(removed,1);
 try{
   test({id:'through',title:'注入 · 柴房实墙碰撞缺失',x:-25.3,z:2.38,yaw:PI/2,policy:'deny',
     scenario:'移除一段墙碰撞后直走，边界判据保持不变',expected:['boundary/wall']},
     ({hold,turn,bounded,retreat})=>{
       hold('尝试越过实墙','KeyW',45);bounded('wall','x',-28,-22.56);turn();retreat(20,1.7);
     });
 }finally{solidsSX.splice(removed,0,wall)}
 return {cases,review};
}
function analyze(raw){
 return {...raw,cases:raw.cases.map(c=>{
   const checks=[...inspectRoute(c),...c.extra];
   return {...c,checks};
 })};
}
module.exports={run,analyze};
