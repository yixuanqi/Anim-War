// Matched nearby camera/input cases. No teleport or forced recovery once a trial starts.
const probe=require('./probe.cjs');
function run(){
 const summary=[],failures=[];
 function check(name,ok,info){summary.push({name,ok,info});if(!ok)failures.push(name)}
 sxMute=true;
 function reset(x,z,layer,view,prone=0){
   let d=freshSX();
   Object.assign(d.player,{x,z,layer,stance:prone*2,prone,crouch:0,view,yaw:view,pitch:.03});
   beginSX(d);return d.player
 }
 for(const [id,x,z,l,yaw] of [['rail',-42.99,-53,'timber',PI/2],['crate',63.95,-36.17,'stone',PI],['turn',-44,-50,'ford',PI],['table',19.05,2.2,'land',PI/2]]){
  for(const off of [0,-.10,.10,-.22,.22]){
   const p=reset(x,z,l,yaw+off);let dir=V(sin(p.view),0,cos(p.view));
   function walk(n){for(let i=0;i<24;i++)moveSX(p,n*dir.x*.05,n*dir.z*.05)}
   walk(1);const a={x:p.x,z:p.z}; walk(-1);
   const delta=gapSX(a,p);
   check(id+off,delta>.64&&p.layer===l&&!bodyBlockedSX(p,p.x,p.z),{a,x:p.x,z:p.z,delta})
  }
 }
 for(const [name,rad,expected] of [['right',1.48,'右侧'],['behind',2.19,'右后'],['left',-2.21,'左后']]){
   const p=reset(20,-24,'land',PI);p.damage=1;p.struck=p.view-rad;hudSX(0);
   const message=$('#sxSense').textContent;
   check(name,message.includes(expected),message)
 }
 let p=reset(21.2,1.4,'land',PI);hudSX(0);
 check('office exit',$('#sxListen').textContent.includes('桌'),$('#sxListen').textContent);
 p=reset(-49,-40,'ford',0);hudSX(0);
 check('bend',$('#sxCmd').textContent.includes('桥底'),$('#sxCmd').textContent);
 p=reset(6.42,34,'land',PI,1);actionSX('KeyT');hudSX(0);
 check('cancel prompt',sxWait&&$('#sxTip').textContent.includes('中断'),$('#sxTip').textContent);
 actionSX('KeyT');hudSX(0);
 check('cancel feedback',!sxWait&&$('#sxTip').textContent.includes('停止'),$('#sxTip').textContent);
 return {summary,failures};
}
probe(process.argv[2]||'dist/river.html',run,'evidence/c0/retreat-'+(process.argv[3]||'C')+'.json').catch(e=>{console.error(e);process.exitCode=1})
