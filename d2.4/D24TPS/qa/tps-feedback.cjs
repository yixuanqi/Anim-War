// Reproduce feedback seen during an independent run, including an actual obstructed shot.
const probe=require('./probe.cjs');
function run(){
 const checks=[],failures=[];
 const check=(name,ok,value)=>{checks.push({name,ok,value});if(!ok)failures.push(name)};
 const draw=renderer.render;renderer.render=()=>{};sxMute=true;
 try{
  const d=freshSX(),p=d.player;
  Object.assign(p,{x:1,z:16.8,view:PI,yaw:PI,prone:0,stance:0});beginSX(d);
  inputSX('KeyF');inputSX('KeyF',false);const text=$('#sxCmd').textContent;
  check('workshop is observation only',!p.vault&&text.includes('柴房')&&!text.includes('F'),text);
  const colors=[];looseApplesSX.traverse(o=>{const c=o.geometry?.attributes.color;if(c)colors.push(c.count)});
  check('fruit vertex colors',colors.some(n=>n>150)&&looseApplesSX.visible,colors);
  sx.bag.apples=true;sxRender(SX_STEP);check('fruit still collected',!looseApplesSX.visible);
  const wall=freshSX(),atWall=wall.player;
  Object.assign(atWall,{x:-22.87,z:2.38,layer:'land',view:PI/2,yaw:PI/2,stance:0,prone:0,aim:1,armed:true,pitch:.1});
  beginSX(wall);sxAim=true;sxRender(SX_STEP);
  const cmd=$('#sxCmd').textContent,warning=$('#sxListen').textContent;
  check('ADS wall priority',warning.includes('枪口受阻')&&!cmd&&$('#sxRet').classList.contains('blocked'),[cmd,warning]);
  sxAim=false;atWall.aim=0;sxRender(SX_STEP);
  check('normal approach prompt returns',$('#sxCmd').textContent.includes('窗洞'),$('#sxCmd').textContent);
  const next=freshSX();
  const q=next.player;
  Object.assign(q,{x:65.1,z:-39.85,layer:'stone',view:0,yaw:0,stance:0,prone:0,aim:1,armed:true,pitch:.035});
  beginSX(next);sxAim=true;
  const c=camera.position.clone(),v=camera.getWorldDirection(V()),at=c.clone().addScaledVector(v,(-34.95-c.z)/v.z);
  Object.assign(sx.units.find(a=>a.id==='east24'),{x:at.x,z:at.z,yaw:PI,layer:'stone'});
  const hud=()=>{sxRender(SX_STEP);return [$('#sxTip').textContent,$('#sxListen').textContent]};
  let lines=hud();check('real crate blocks',lines[1].includes('枪口受阻'),lines);
  // Force the previous shot's lingering HUD state only. Do not change the shot ray.
  q.cool=.26;noteSX('一人倒下了');lines=hud();
  check('no next-shot prediction in cooldown',lines[0].includes('一人倒下了')&&!lines[1].includes('枪口受阻'),lines);
  q.cool=0;lines=hud();
  check('next shot clearly distinguished',lines[1].includes('枪口受阻')&&!lines[0].includes('一人倒下了'),lines);
  inputSX('Space');inputSX('Space',false);lines=hud();
  check('blocked outcome only once',lines[0].includes('枪口受阻')&&!lines[1].includes('枪口受阻')&&q.ammo===3,lines)
 }finally{renderer.render=draw}
 return {summary:checks.length,checks,failures}
}
probe('dist/river.html',run,'evidence/tps/'+process.argv[2]+'.json')
