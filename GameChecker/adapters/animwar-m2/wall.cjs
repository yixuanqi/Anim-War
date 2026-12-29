'use strict';
// Names refer to the chronological registration order of rules, not the order of failures.
const missed=['wall/reticle','wall/context','wall/fire','wall/rest','wall/charge'];
const expected={wall:missed,'wall-blind':missed,
  'wall-shift':['wall/reticle','wall/context','wall/fire','wall/release','wall/rest'],
  clear:['wall/reticle','wall/cooldown','wall/rest']};
const key=(step,code,action)=>({step,code,action}), btn=(step,button,action)=>({step,button,action});
function make(group,title,variant,{yaw=Math.PI/2,delay=0,reverse=false,side=false}={}) {
 const aim=14,fire=22+delay,release=fire+3,finish=release+2;
 const order=reverse?['right','left']:['left','right'];
 const inputs=[key(1,'KeyW','down'),key(1,'ShiftLeft','down'),key(13,'ShiftLeft','up'),
    key(13,'KeyV','down'),key(13,'KeyV','up'),btn(aim,'right','down'),
    key(21,'KeyW','up'),
    ...(side ? [key(21,'KeyD','down'),key(fire,'KeyD','up'),key(fire,'Space','down'),
                 key(fire,'Space','up'),btn(finish,'right','up')] :
               [btn(fire,'left','down'),btn(release,order[0],'up'),btn(finish,order[1],'up')])];
 // Impact checks are conditional. A missing shot must remain a game failure
 // (fire + charge), rather than a harness error for an absent impact sample.
 const required=['ammo','sprint','draw','ads','sightline','fire','release','rest','charge',
   side?'strafe':'restore'].map(name=>'wall/'+name);
 return {group,title,variant,expected:expected[group],required,fixture:{x:-25.3,z:2.38,yaw,view:yaw,pitch:.1,stance:0,prone:0,crouch:0},
   warmup:12,steps:fire+30,inputs,plan:{fire,aim,finish,side,reverse},label:step=>step<13?'按 Shift + W 冲刺':step===13?'松开 Shift，V 拔枪':
   step<21?'按住右键前进':step<fire?(side?'瞄准侧移':'停步瞄准'):step===fire?(side?'按空格开枪':'左键开枪'):step<release?'后坐与命中反馈':
   step<finish&&!side?'松开'+(reverse?'右':'左')+'键':step<=finish?'松开'+(reverse?'左':'右')+'键':'停步恢复'};
}
function scenes(){
 return [make('wall','贴墙射击','primary'),
    make('wall-shift','墙角斜入 · 先松右键','neighbor',{yaw:Math.PI/2+.04,delay:3,reverse:true}),
    make('clear','无遮挡瞄准侧移 · 空格射击','control',{yaw:-Math.PI/2,delay:8,side:true}),
    make('wall-blind','墙角斜入 · 留出样本','holdout',{yaw:Math.PI/2-.025,delay:5})];
}
function read(){
 const p=sx.player, f=n=>+n.toFixed(4), vec=v=>v.toArray().map(f);
 const muzzle=fieldKit.ends[0].clone().applyMatrix4(fieldKit.models[0].matrixWorld);
 const ray=firePathSX(camera.position.clone(),V(0,0,-1).applyQuaternion(camera.quaternion),muzzle);
 const shots=sxLog.filter(e=>e.type==='pistol'&&e.tick===sx.tick-1).map(({detail:d})=>({
  muzzle:d.muzzle.map(f),near:d.near,aim:d.aim,hit:d.hit
 }));
 const r=$('#sxRet');
 return {tick:sx.tick,x:f(p.x),z:f(p.z),run:f(p.run),armed:p.armed,aim:f(p.aim),held:sxMouse||sxAim,
   yaw:f(vAngle(hero.rotation.y-p.view)*180/PI),cool:f(p.cool),ammo:p.ammo,shots,
   ret:!r.hidden,blocked:r.classList.contains('blocked'),tip:$('#sxTip').textContent,
   command:$('#sxCmd').textContent,warning:$('#sxListen').textContent,mag:$('#sxAmmo').textContent,
   ray:{muzzle:vec(muzzle),near:ray.near,aim:ray.aim.id,hit:ray.hit.id,point:vec(ray.hit.point)}};
}
// Evaluate on every simulation tick. No operation writes to the game. Separate
// input delivery, physical impact, resource debit and the final visible message.
function judge({step,state:s,previous:p,inputs,scene,history}) {
 const checks=[];
 const check=(id,ok,detail,message)=>checks.push({id,ok:!!ok,detail,message});
 const {fire,aim,finish,side,reverse}=scene.plan;
 const count=s.shots.length;
 check('wall/ammo',p.ammo-s.ammo===count && count<=1 && +s.mag.match(/\d+/)?.[0]===s.ammo,
   [p.ammo,s.ammo,count,s.mag],'弹药消耗、射击事件或界面数字不一致');
 if(step===12)check('wall/sprint',s.run>.9&&Math.hypot(s.x-scene.fixture.x,s.z-scene.fixture.z)>1.7,
   [s.run,s.x,s.z],'冲刺没有产生足够位移');
 if(step===13)check('wall/draw',s.armed,s.armed,'拔枪未生效');
 if(step>=aim && step<fire) {
   check('wall/ads',s.held&&s.armed&&s.ret&&s.aim>0&&(step<aim+4||s.aim>.95),
    [s.held,s.armed,s.ret,s.aim],'右键瞄准或准星响应异常');
   if(s.aim>.95) {
     const alert=s.warning.includes('枪口受阻');
     check('wall/warning',s.ray.near===alert,[s.ray,s.warning],'枪口射线与警告不一致');
     check('wall/reticle',s.ray.near===s.blocked,[s.ray.near,s.blocked],'受阻状态与准星标记不一致');
     check('wall/context',!s.ray.near||!s.command,[s.warning,s.command],'枪口受阻时仍提示靠近窗洞');
   }
 }
 if(step===fire-1) {
   check('wall/sightline',side?!s.ray.near:s.ray.near&&s.ray.hit==='wall',
     s.ray,'发射前的实际枪线与场景前提不符');
   if(side) {
    const delta=Math.abs(s.z-history[19].z);
    check('wall/strafe',delta>.45&&Math.abs(s.yaw)<5&&s.aim>.95,
     [delta,s.yaw,s.aim],'举枪侧移丢失瞄准朝向或移动不足');
   }
 }
 if(step===fire){
   const requested=inputs.some(e=>e.action==='down'&&(e.button==='left'||e.code==='Space'));
   check('wall/fire',requested&&count===1&&p.cool===0&&s.cool>0,[requested,p.cool,s.cool,count],
     '扣动扳机这一拍没有正常开火');
 }
 if(count){
   const valid=s.shots.every(shot=>{
     const meets=side?!shot.near&&shot.hit===shot.aim&&shot.aim==='bank':shot.near&&shot.hit==='wall';
     return meets&&shot.muzzle.length===3&&shot.muzzle.every(Number.isFinite);
   });
   check('wall/impact',valid,s.shots,'实弹首撞对象与夹具中的实体不一致');
   check('wall/outcome',side?s.tip.includes('击中掩体'):s.tip.includes('枪口受阻'),
     [s.shots.map(shot=>shot.hit),s.tip],'射击结果反馈缺失或有误');
 }
 if(s.cool>0){
   check('wall/cooldown',!s.warning.includes('枪口受阻')&&!s.blocked,[s.tip,s.warning,s.blocked],
    '冷却期间下一枪预警与上一枪结果冲突');
 }
 if(step>=(reverse?finish-2:finish)){
   check('wall/release',!s.held,s.held,'松开右键后瞄准输入仍有效');
 }
 if(step>=finish+10){
   check('wall/rest',s.aim<.1&&!s.ret,[s.aim,s.ret],'松键后仍在瞄准或准星没有消失');
 }
 if(step===scene.steps) {
   const total=history.reduce((t,q)=>t+q.shots.length,count);
   check('wall/charge',total===1&&history[0].ammo-s.ammo===1,[total,history[0].ammo,s.ammo],
     '一次完整操作应只开火一次并消耗一发');
   if(!side)check('wall/restore',s.command.includes('窗洞'),s.command,'退出瞄准后没有恢复窗洞提示');
 }
 return checks;
}
module.exports={scenes,read,judge};
