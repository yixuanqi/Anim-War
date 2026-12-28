const probe=require('./probe.cjs');
function run(){
 const summary=[],failures=[];sxMute=true;
 function ok(name,pass,v){summary.push([name,!!pass,v]);if(!pass)failures.push(name)}
 function fresh(x,z,layer='land'){
  let d=freshSX();Object.assign(d.player,{x,z,yaw:Math.PI,view:Math.PI,prone:0,stance:0,layer,pitch:.22});beginSX(d);
  return sx.player
 }
 let p=fresh(63.95,-36.11,'stone');
 inputSX('ShiftLeft');inputSX('KeyW');
 for(let i=0;i<150;i++)stepSX();
 inputSX('KeyW',false);inputSX('ShiftLeft',false);sxRender(.04);
 ok('blocked against crate',p.z>=-36.22&&p.energy>66,[p.z,p.energy]);
 p=fresh(-44,-46,'ford');Object.assign(p,{stance:1,crouch:1,pitch:.65,energy:0});
 for(let i=0;i<8;i++){stepSX();sxRender(.05)}
 ok('river stamina cue',document.querySelector('#sxState small').innerText.includes('上岸'),document.querySelector('#sxState small').innerText);
 ok('hero visible beneath deck',hero.visible&&camera.position.y<-.5,camera.position.toArray());
 p=fresh(2,-73);sx.river.side='north';sx.bag.roll=0;hurtSX(5,sx.units[6]);sxRender(.02);
 ok('empty bandage cue',sxTip.includes('按 R')&&document.querySelector('#sxState small').innerText.includes('R'),sxTip);
 panelSX('dead');ok('post-cross death',sxPanel.innerText.includes('过了河'));
 p=fresh(18,1);const g=sx.units[0];Object.assign(g,{x:18,z:-1,mode:'contact',heat:1});sxRender(.02);
 let a=document.querySelector('#sxSense'),b=document.querySelector('#sxListen');
 ok('two lines in danger',a.innerText&&b.innerText&&a.getBoundingClientRect().bottom<b.getBoundingClientRect().top,[a.innerText,b.innerText,a.getBoundingClientRect().bottom,b.getBoundingClientRect().top]);
 p=fresh(25,-26);hurtSX(52,sx.units[0]);panelSX('dead');ok('south-bank cause',sxPanel.innerText.includes('晒谷院方向'));
 p=fresh(22,-30);p.view=p.yaw=-Math.PI/2;
 inputSX('KeyW');for(let i=0;i<100;i++)stepSX();inputSX('KeyW',false);
 ok('pass empty berth',p.x<14,[p.x,p.z]);
 for(const [label,dir,stance,prone] of [['return crouched',1,1,0],['crawl outbound',-1,2,1]]){
  p=fresh(dir>0?13:22,-30);Object.assign(p,{view:dir*Math.PI/2,yaw:dir*Math.PI/2,crouch:1,stance,prone});
  inputSX('KeyW');for(let i=0;i<400&&dir*(p.x-(dir>0?21:14))<=0;i++)stepSX();inputSX('KeyW',false);
  ok('berth '+label,p.stance===stance&&dir*(p.x-(dir>0?21:14))>0,[p.x,p.z,p.stance,p.prone]);
 }
 return {summary,failures}
}
probe('dist/river.html',run,'evidence/banks/issues.json')
