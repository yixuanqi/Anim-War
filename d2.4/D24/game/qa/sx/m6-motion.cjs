// M6.4. From B/ run node qa/sx/m6-motion.cjs [path/to/shuangxi.html] [--video].
// Isolated browser, temporary test hook in memory. All clips use the ordinary game input,
// original 30 Hz simulation and production camera. The first three views isolate the
// real meshes so walls cannot hide bad contact. The fourth is the in-game render.
'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright-core');
const video=process.argv.includes('--video');
const stance=Number((process.argv.find(s=>s.startsWith('--stance='))||'0').split('=').at(-1));
if(![0,1,2].includes(stance))throw Error('--stance=0|1|2');
const folder=stance===2?'prone':stance===1?'crouch':'';
const base=path.resolve(__dirname,'../..');
const file=process.argv.slice(2).find(s=>!s.startsWith('--'))||path.join(base,'dist/shuangxi.html');
const out=path.resolve(process.env.MOTION_OUTPUT||path.resolve(base,'../evidence/motion'),folder);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const source=fs.readFileSync(file,'utf8');
function studio(){
 if(typeof m6Pose!=='function'||typeof m6Camera!=='function')throw Error('M6 pose/camera not installed');
 const cases=[
  ['gate','推门',18,5.72,PI,0],
  ['meds','开医疗箱',18,-.32,PI,0],
  ['medssearch','翻找净纱',18,-.32,PI,1],
  ['parts','开行军箱',2.62,13.25,0,0],
  ['partssearch','取出水壶',2.62,13.25,0,1],
  ['ledger','翻阅路单',20,2.6,PI/2,0],
  ['gate','拉绳关门',16.7,5.8,PI,1],
  ['meds','合上空箱',18,-.32,PI,1],
  ['parts','合上空箱',2.62,13.25,0,1]
 ];
 let state;
 const sc=new T.Scene(),eye=new T.PerspectiveCamera(32,512/288,.03,15);
 sc.background=new T.Color(0xc5dacc);
 const light=new T.DirectionalLight(0xffefdb,.79);
 light.position.set(-3,6,-2);
 sc.add(light,new T.HemisphereLight(0xfff9ee,0xffd8b8,.41));
 const floor=new T.Mesh(new T.PlaneGeometry(70,70),new T.MeshBasicMaterial({color:0xc1ca96}));
 floor.rotation.x=-PI/2;sc.add(floor);
 const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
 sheet.width=1280;sheet.height=360;
 renderer.setPixelRatio(1);renderer.setSize(512,288,false);
 camera.aspect=512/288;camera.updateProjectionMatrix();
 function fixture([index,stance]){
  const [id,label,px,standard,yaw,open]=cases[index],k=id.replace('search','');
  const x=stance===2&&k==='ledger'?19.37:px;
  const z=standard+(stance===2?(k==='ledger'?0:k==='parts'?-.51:k==='gate'?.361:.51):0);
  sx=freshSX();sxPage='';sxLast=sxWait=sxStamp=0;sxMute=true;
  sxKeys.clear();sxAxis=[0,0];sxMouse=sxAim=sxFocus=sxHold=false;sxLog.length=0;
  const p=sx.player;
  Object.assign(p,{x,z,yaw,view:yaw,pitch:.05,prone:+(stance===2),crouch:+(stance===1),stance,pain:.31,cold:.2,armed:false});
  for(const e of sx.units)if(e.id!=='patient')Object.assign(e,{x:-31,z:36,hp:0});
  if(k!=='ledger'){
   sx.m6[k]=open;
   if(id===k&&open&&k!=='gate')sx.bag[k==='meds'?'gauze':'flask']=true
  }
  else sx.bag.gauze=true; // Prior reward removes the nearer first-aid pouch.
  dynamicSX(sx);
  if(bodyBlockedSX(p,p.x,p.z))throw Error('Fixture blocked '+id+' '+bodyBlockedSX(p,p.x,p.z).id);
  sxRender(.033);
  const action=nearActionSX();
  const bag=JSON.stringify(sx.bag);
  const key=open&&k===id?k+'close':id;
  inputSX('KeyF');inputSX('KeyF',false);
  if(stance===2&&k!=='ledger'){
   const checks={blocked:!m6Job,askedCrouch:sxTip.includes('伏得太低'),correctAction:action?.[0]===id,
    noReward:bag===JSON.stringify(sx.bag),rest:sx.m6[k]===open,stance:p.stance===2&&p.prone===1};
   return {id:key,label,x,z,yaw,source:action?.[0],count:0,blocked:true,hint:sxTip,checks}
  }
  if(!m6Job||m6Job.id!==id)throw Error('F expected '+id+' got '+(m6Job?.id||action?.[0])+' '+sxTip);
  const close=id===k&&!!open;
  const objs=k==='ledger'?[m6Nodes.waybill]:k==='gate'?[m6Nodes.gate_left,m6Nodes.gate_right]:
    [m6Nodes[k],m6Nodes[k+'_lid'],m6Nodes[k+'_goods']];
  const hit=k==='gate'||k==='ledger'?objs:[objs[open&&!close?2:1]];
  const count=Math.ceil(m6Job.dur*30)+1;
  state={count,id,k,label,objs,hit,x,z,yaw,cord:k==='gate'&&close};
  return {count,id:key,label,x,z,yaw,source:m6Job.id};
 }
 function minGap(hand,obj){
  if(!obj||!obj.visible)return Infinity;
  const pt=obj.worldToLocal(hand.clone()),geom=obj.geometry;
  const a=V(),b=V(),c=V(),tri=new T.Triangle(a,b,c),q=V(),index=geom.index.array;
  const pos=geom.attributes.position;
  let dist=Infinity;
  for(let i=0;i<index.length;i+=3){
   a.fromBufferAttribute(pos,index[i]);b.fromBufferAttribute(pos,index[i+1]);c.fromBufferAttribute(pos,index[i+2]);
   dist=Math.min(dist,tri.closestPointToPoint(pt,q).distanceToSquared(pt))
  }
  return Math.sqrt(dist)
 }
 function play(i,render){
  if(i)stepSX();
  sxRender(1/30);
  const {x,z,yaw,hit,label,count,id,objs}=state;
  const p=sx.player,j=m6Job;
  const hands=arms.map(a=>a.paw.getWorldPosition(V()));
  const gaps=hands.map(h=>state.cord?Math.abs(Math.hypot(Math.hypot(h.x-16.33,h.y-1.36)-.076,h.z-4.96)-.022):Math.min(...hit.map(o=>minGap(h,o))));
  const anchor=V(p.x,heightSX(p.x,p.z)+1.89-.38*p.crouch-.96*p.prone+.6*p.lift,p.z);
  const info={frame:i,stance:p.stance,gainedRoad:sx.bag.road,
   paper:id==='ledger'?[...m6Nodes.waybill.position.toArray(),...m6Nodes.waybill.rotation.toArray().slice(0,3)]:null,u:j?j.t/j.dur:1,active:j?.id===id,gun:gun.visible,
   drift:Math.hypot(x-p.x,z-p.z),shift:hero.position.distanceTo(V(x,heightSX(x,z),z)),
   lens:camera.position.toArray(),occluder:traceSX(anchor,camera.position,.105).id,
   grip:Math.min(...gaps),hands:hands.map(v=>v.toArray()),
   links:Math.max(...arms.map(a=>Math.max(Math.abs(a.elbow.distanceTo(a.shoulder)-.255),Math.abs(a.paw.position.distanceTo(a.elbow)-.266))))};
  if(!render)return {info};
  // The input pose and simulation time stay fixed across all four views.
  ctx.fillStyle='#162825';ctx.fillRect(0,0,1280,360);
  ctx.drawImage(renderer.domElement,768,36,512,288);
  const parents=[hero,...objs].map(o=>[o,o.parent]),vis=hero.visible;
  const pale=objs[0].material.clone();
  pale.transparent=true;pale.opacity=.18;pale.depthWrite=false;
  const mat=objs[0].material;
  hero.visible=true;
  try{
   for(const [o] of parents)sc.add(o);
   const mid=V(x+.37*sin(yaw),1.44,z+.37*cos(yaw));
   const lens=V();
   for(let k=0;k<3;k++){
    const a=yaw+[.39,-PI/2,PI-.32][k];
    for(const o of objs)o.material=(k===0&&id!=='ledger')?pale:mat;
    eye.position.copy(lens.set(6.31*sin(a),2.91,6.31*cos(a))).add(V(mid.x,0,mid.z));
    eye.lookAt(mid);renderer.render(sc,eye);
    ctx.drawImage(renderer.domElement,128,16,256,256,k*256,52,256,256)
   }
  }finally{
   for(const o of objs)o.material=mat;
   pale.dispose();
   for(const [o,parent] of parents)parent.add(o);
   hero.visible=vis
  }
  ctx.font='600 19px "Microsoft YaHei",sans-serif';ctx.textAlign='center';
  ctx.fillStyle='#f6e5c4';[id==='ledger'?'正面':'正面 · 道具透视','侧面','背面','实景镜头'].forEach((k,n)=>ctx.fillText(k,[128,384,640,1024][n],26));
  ctx.textAlign='left';ctx.fillText((id==='ledger'&&sx.player.stance===2?'伏低记下路线':label)+[' · 站姿',' · 低蹲',' · 伏地'][sx.player.stance]+'   /   '+(i/30).toFixed(2)+' s   × 0.5',16,344);
  ctx.fillStyle='#dfaa65';ctx.fillRect(0,354,1280*(i+1)/count,6);
  return {info,jpg:sheet.toDataURL('image/jpeg',.91).split(',')[1]}
 }
 window.poses={fixture,play,n:cases.length}
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const errors=[],trials=[],failures=[];
 let enc,done;
 try{
  const page=await b.newPage({viewport:{width:960,height:540}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:source.replace('/* SX QA SEAM */',()=>('('+studio.toString()+')(); return;'))}));
  await page.goto('http://motion.test/');
  if(errors.length)throw Error(errors.join('\n'));
  if(video){
   enc=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-nostdin','-y','-loglevel','error','-f','image2pipe','-framerate','15','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',path.join(out,'motions.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']});
   done=once(enc,'close')
  }
  const n=await page.evaluate(()=>poses.n);
  for(let i=0;i<n;i++){
   const meta=await page.evaluate(i=>poses.fixture(i),[i,stance]);
   if(meta.blocked){
    for(const [k,v] of Object.entries(meta.checks))if(!v)failures.push(meta.id+' '+k);
    console.log(meta.id,meta.hint,meta.source,failures);
    trials.push(meta);continue
   }
   const frames=[];let best=Infinity;
   for(let j=0;j<meta.count;j++){
    const r=await page.evaluate(([j,render])=>poses.play(j,render),[j,video]);
    frames.push(r.info);
    if(video){
     const img=Buffer.from(r.jpg,'base64');
     if(!enc.stdin.write(img))await once(enc.stdin,'drain');
     if(r.info.active&&r.info.grip<best)fs.writeFileSync(path.join(out,meta.id+'.jpg'),img)
    }
    if(r.info.active)best=Math.min(best,r.info.grip??Infinity);
   }
   const max=f=>Math.max(...frames.map(f));
   const checks={
    arms:max(f=>f.links)<1e-5,
    fixedBody:max(f=>f.drift)<.00001&&max(f=>f.shift)<=.301,
    ray:!frames.some(f=>f.occluder),
    stance:frames.every(f=>f.stance===stance),
    ...(stance===2?{stationary:frames.every(f=>!f.active||f.paper.every((n,i)=>Math.abs(n-frames[0].paper[i])<1e-5)),
     reads:!frames[0].gainedRoad&&frames.at(-1).gainedRoad}:
     {grip:best<.148&&frames.filter(f=>f.active&&f.grip<.148).length>=2}),
    gun:!frames.some(f=>f.gun),
    release:!frames.at(-1).active&&frames.at(-3).active,
    finite:frames.every(f=>[...f.hands.flat(),...f.lens].every(Number.isFinite))
   };
   for(const [k,v] of Object.entries(checks))if(!v)failures.push(meta.id+' '+k);
   console.log(meta.id,frames.length,best,frames.filter(f=>f.active&&f.grip<.148).length,failures);
   trials.push({...meta,best,checks,frames})
  }
 }catch(e){errors.push(e.message);console.error(e)}
 finally{
  if(enc){enc.stdin.end();if((await done)[0])errors.push('ffmpeg failed')}
  await b.close();
  fs.writeFileSync(path.join(out,'motion.json'),JSON.stringify({html:sha(source),test:sha(fs.readFileSync(__filename)),video,stance,errors,failures,trials},null,1))
 }
 if(failures.length||errors.length)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
