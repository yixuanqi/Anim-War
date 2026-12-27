// node p3test.cjs [--mobile] [--fps=60] [--source|--release] [--legacy]
// No WebGL or sound validation. Run the production game loop, state, animation,
// trajectories, Three.js matrices and local saves. Only DOM/RAF/storage are in memory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const args=process.argv.slice(2),mobile=args.includes('--mobile'),legacy=args.includes('--legacy');
const width=mobile?390:1366,height=mobile?844:768,fps=+(args.find(s=>s.startsWith('--fps='))?.slice(6)||15);
assert(Number.isFinite(fps)&&fps>=8&&fps<=240,'Choose 8 to 240 simulated frames per second');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
let code,THREE,original=false;
if(args.includes('--release')){
 const {verify,extract,release}=require('./p3-release.cjs');
 const file=args.find(s=>s.startsWith('--file='))?.slice(7);
 const bytes=verify(file);
 original=require('node:crypto').createHash('sha256').update(bytes).digest('hex')===release.sha256;
 const parsed=extract(bytes.toString('utf8'));
 const lib={exports:{}};
 Function('module','exports',parsed.three)(lib,lib.exports);
 THREE=lib.exports;
 assert.equal(THREE.REVISION,'128');
 code=parsed.game;
}else{
 THREE=require('./three.js');
 const sources=JSON.parse(read('sources.json'));
 if(args.includes('--source'))code=sources.map(read).join('\n');
 else {
  code=read('testp3.cjs');
  assert.equal(code===sources.map(read).join('\n'),true,'testp3.cjs is stale; rebuild with python build3.py or test sources with --source');
 }
}
const data=Object.create(null),noop=()=>{},frames=[];
let expected;
if(legacy)data['homebound.p2.1']=JSON.stringify({version:2,life:{time:15.25,bag:{bread:2,water:2,bandage:1},hp:66,health:73,stores:{'room0-chest':{date:0,items:{herb:1}},'room1-chest':{date:0,items:{}}}},p:{x:0,z:16,heading:Math.PI,rot:0,pitch:.082,carry:true,sound:false}});
const p2=data['homebound.p2.1'];
function context(){
 let dom={},queue=[],dynamic={},count=0;
 const context2d=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
 function node(){
  const names=new Set(),sub={},attrs={},ev={};
  return {hidden:false,style:{setProperty:noop,removeProperty:noop},dataset:{},textContent:'',children:[],firstElementChild:{style:{}},classList:{
   add:(...a)=>a.forEach(b=>names.add(b)),remove:(...a)=>a.forEach(b=>names.delete(b)),contains:k=>names.has(k),
   toggle(k,v=!names.has(k)){if(v)names.add(k);else names.delete(k);return !!v}
  },get innerHTML(){return this._html||''},set innerHTML(s){
   this._html=String(s);
   if(this===dom['#paper'])dynamic={};
   for(const b of this._html.matchAll(/<button\b([^>]*)>/g)){
    const data=b[1];if(!data.includes('data-'))continue;
    const item=node();item.disabled=/\bdisabled\b/.test(data);
    for(const m of data.matchAll(/data-([\w-]+)="([^"]*)"/g)){
     const [,k,v]=m;item.dataset[k]=v;
     (dynamic['[data-'+k+']']??=[]).push(item);
     dynamic['[data-'+k+'="'+v+'"]']=[item]
    }
    if(data.includes('itemTile'))(dynamic['.itemTile']??=[]).push(item)
   }
  },getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=String(v),removeAttribute:k=>delete attrs[k],append(...a){this.children.push(...a)},prepend(...a){this.children.unshift(...a)},appendChild(x){this.children.push(x);return x},
  replaceChildren(...a){this.children=a},querySelector:s=>sub[s]??=node(),querySelectorAll:s=>dynamic[s]||[],click(){if(this.disabled)return;this.onclick?.({target:this,currentTarget:this,preventDefault:noop});ev.click?.({currentTarget:this,target:this})},
  addEventListener:(k,f)=>ev[k]=f,blur:noop,focus:noop,getContext:()=>context2d,setPointerCapture:noop,getBoundingClientRect:()=>({x:0,y:0,width:120,height:120})}
 }
 const window={addEventListener:noop,matchMedia:()=>({matches:mobile}),innerWidth:width,innerHeight:height};
 const document={hidden:false,body:node(),createElement:node,createElementNS:node,querySelector:s=>dynamic[s]?.[0]||(dom[s]??=node()),getElementById:s=>document.querySelector('#'+s),querySelectorAll:s=>dynamic[s]||[],addEventListener:noop};
 const finite=(a,label)=>assert(a.every(Number.isFinite),'NaN or infinity: '+label);
 class Renderer{
  constructor(){this.shadowMap={};this.domElement={width,height}}
  setSize(){}setPixelRatio(){}
  setRenderTarget(target){this.target=target}
  getRenderTarget(){return this.target||null}
  render(scene,camera){
   ++count;scene.updateMatrixWorld();camera.updateMatrixWorld();
   finite(camera.projectionMatrix.elements,'projection');finite(camera.matrixWorld.elements,'camera');
   if(count%5===1)scene.traverseVisible(o=>finite(o.matrixWorld.elements,o.name||o.type));
  }
 }
 const localStorage={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=String(v),removeItem:k=>delete data[k]};
 return {THREE:{...THREE,WebGLRenderer:Renderer},assert,innerWidth:width,innerHeight:height,devicePixelRatio:mobile?2:1,document,localStorage,window,
  requestAnimationFrame:f=>queue.push(f),queue,navigator:{maxTouchPoints:mobile?5:0},matchMedia:window.matchMedia,fps,legacy,original,expected,frames}
}
async function run(){
 const c=combat;
 for(let i=0;!readied&&i<100;i++){
  if(queue.length)queue.shift()();
  await new Promise(resolve=>setTimeout(resolve,2));
  if($('#loading span').textContent?.includes('加载未完成'))throw Error($('#loading span').textContent)
 }
 // Exercise the legacy range and farm scenarios in isolation. field31test
 // covers the live patrols, including saved games and switching modes.
 if(typeof front31!=='undefined'&&!c.range){
  assert(readied,'The journey did not start');
  for(const e of front31.ai.units){e.hp=0;e.mode='down'}
  switchWorld(true)
 }
 assert(readied&&c.range,'Could not enter the practice line');
 let time=0,n=0;
 function step(){
  assert(queue.length,'RAF loop stopped');
  queue.shift()(time+=1000/fps);n++;
  for(const val of [c.breath,c.recoil,c.elevation,c.kick,c.wait,c.zoom,c.drawU,c.reloadU,c.boltU,life.hp,life.health,life.time,player.x,player.z,player.y,player.heading,rig.pitch,rig.rot])assert(Number.isFinite(val),'Non-finite game state');
  c.rounds.forEach(([a,b],i)=>assert(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<=gunBook[i].cap,'Invalid rounds '+[i,a,b]));
 }
 const pump=s=>{for(let i=0;i<Math.ceil(s*fps);i++)step()};
 function untilIdle(){
  let cap=fps*30;while((task||routePlan)&&--cap>0)step();
  assert(cap>0,'Route/action stalled')
 }
 function go(kind){
  const target=inZone().find(s=>s.kind===kind);
  assert(target,'No '+kind);
  toSite(target);untilIdle()
 }
 function button(k,value){
  const item=document.querySelectorAll('[data-'+k+']').find(b=>b.dataset[k]===value);
  assert(item&&!item.disabled,'Unavailable '+k+' '+value);item.click()
 }
 function center(i){
  const goal=c.course.targets[i].center;
  for(let j=0;j<4;j++){
   const p=goal.clone().project(camera);
   const tan=Math.tan(camera.fov*Math.PI/360);
   rig.targetRot-=Math.atan(p.x*tan*camera.aspect);
   rig.targetPitch-=Math.atan(p.y*tan);
   pump(.25)
  }
 }
 // Use the actual projection, independent of the game's shot calculation.
 function sightPoint(i){
  const caster=new T.Raycaster();
  caster.setFromCamera({x:0,y:0},camera);
  const ray=caster.ray;
  return ray.at((c.course.targets[i].center.z-ray.origin.z)/ray.direction.z,V())
 }
 function checkFraming(label){
  if(original||c.glass)return;
  assert(hero.visible,label+' hidden character');
  const shift=Math.abs(hero.position.clone().project(camera).x)*innerWidth/2;
  assert(shift<innerWidth*.012,label+' character off centre by '+shift+' px');
  if(!gunReady())return;
  // Project the moving ears and helmet as well as the head, including outlines.
  const p=V();
  let top=Infinity;
  head.traverseVisible(o=>{
   if(!o.isMesh)return;
   const pos=o.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(camera);
    top=Math.min(top,-p.y*innerHeight/2)
   }
  });
  assert(top>12&&top<innerHeight*.42,label+' gap from reticle to ears '+top+' px')
 }
 const save=()=>JSON.parse(localStorage.getItem(SAVE));
 const checkSave=state=>{
  assert.equal(life.room,state.room);assert.equal(life.time,state.time);
  assert.deepEqual(life.bag,state.bag);assert.deepEqual(c.rounds,state.rounds);
  assert.equal(c.weapon,state.weapon);assert.equal(c.primary,state.primary);
  assert(Math.hypot(player.x-state.x,player.z-state.z)<.01,'position changed')
 };
 pump(.5);
 if(expected){
  assert.equal(c.best,expected.best,'score record missing after cold start');
  switchWorld(false);checkSave(expected);pump(.25);
  assert(indoors()&&houseRoot.visible&&!c.course.root.visible,'room did not survive reload');
  const rounds=JSON.stringify(c.rounds);
  requestShot();selectGun(2);loadGun();pump(.5);
  assert.equal(JSON.stringify(c.rounds),rounds,'shooting inside farm');
  assert.equal(loadOf(contents(insideStops.find(s=>s.kind==='chest'))),0,'chest duplicated');
  $('#exitDoor').click();untilIdle();pump(.3);assert(!indoors()&&!houseRoot.visible);
  console.log('PASS cold reload, farm isolation, empty chest and exit');
  frames.push(n);return
 }
 for(const item of [fieldKit.tucked,fieldKit.spared[1],fieldKit.spared[2]]){
  const color=item.children.find(node=>node.material===coat).geometry.attributes.color;
  assert(color&&color.array.some(v=>v<.45),'stowed weapon has lost its material');
 }
 assert.equal(c.course.targets.length,5);
 assert.equal(c.course.root.visible,true);
 const key=code=>window.onkeydown({code,preventDefault(){}});
 const lift=code=>window.onkeyup({code});
 const lineStart=player.x;
 if(!original){
  checkFraming('initial');
  assert.equal(playKey('KeyQ'),false,'Q still controls the camera');
  const goal=c.course.targets[2].center;
  assert.equal(rangeDistance(2),24);
  assert(sightPoint(2).distanceTo(goal)<.10,'initial sight misses the 24 m bullseye');
 }
 key('KeyC');pump(.7);assert(motion.low>.98,'C did not crouch');checkFraming('crouch');key('KeyC');
 for(const k of ['KeyW','KeyD','KeyS','KeyA']){
   key(k);pump(4.2);lift(k);pump(.36);
   assert(player.x>=-2&&player.x<=2&&player.z>=14.6&&player.z<=18.5,'movement outside line');
   if(k==='KeyW')assert(player.z<14.75,'forward failed');
   if(k==='KeyD')assert(player.x>1.8,'strafe failed');
   if(k==='KeyS')assert(player.z>18.2,'backpedal failed');
   if(k==='KeyA')assert(player.x<-1.8,'left failed')
 }
 key('KeyF');pump(.65);assert.equal(player.x,lineStart);assert.equal(player.z,16);
 const tap={pointerType:'touch',pointerId:7,button:0,clientX:innerWidth/2,clientY:innerHeight/2,preventDefault(){}};
 canvas.onpointerdown(tap);canvas.onpointermove({...tap,clientX:tap.clientX-36});canvas.onpointerup({...tap,type:'pointerup',clientX:tap.clientX-36});
 pump(.42);assert.equal(c.stats.count,0,'camera drag triggered a shot');
 checkFraming('drag');
 if(!original){
  // A full-height flick in a single event, followed by continued keyboard input.
  for(const [edge,arrow,limit] of [[2,'ArrowDown',.50],[innerHeight-2,'ArrowUp',-.32]]){
   const end={...tap,clientY:innerHeight-edge};
   canvas.onpointerdown({...tap,clientY:edge});
   canvas.onpointermove(end);
   canvas.onpointerup({...end,type:'pointerup'});
   assert(Math.abs(rig.targetPitch-limit)<.001,'vertical flick missed pitch limit');
   key(arrow);pump(.5);lift(arrow);
   assert(Math.abs(rig.pitch-limit)<.001,'keyboard escaped pitch limit');
   checkFraming(arrow);
   setAim(true);pump(.5);checkFraming(arrow+' aimed');setAim(false);pump(.25)
  }
  assert.equal(c.stats.count,0,'vertical flick triggered a shot');
  console.log('PASS centred framing, vertical flicks and pitch limits')
 }
 key('KeyF');pump(.55);canvas.onpointerdown(tap);canvas.onpointerup({...tap,type:'pointerup'});pump(.45);
 assert.equal(c.stats.count,1,'reticle tap did not fire');
 console.log('PASS keyboard, movement bounds, drag without firing, reticle tap');
 resetLine(true);pump(.61);
 for(const idx of [0,1,4,2]){
  const aim=c.course.targets[idx].center.clone().project(camera);
  const finger={...tap,clientX:innerWidth*(1+aim.x)/2,clientY:innerHeight*(1-aim.y)/2};
  if(Math.hypot(finger.clientX-innerWidth/2,finger.clientY-innerHeight/2)<26)continue;
  canvas.onpointerdown(finger);canvas.onpointerup({...finger,type:'pointerup'});pump(.41);
  const goal=c.course.targets[idx].center.clone().project(camera);
  const spread=Math.hypot(goal.x*innerWidth/2,goal.y*innerHeight/2);
  assert(spread<9, 'touch offset '+spread+' px, target '+idx);
 }
 assert.equal(c.stats.count,0,'non-center tap fired a shot');
 console.log('PASS touch target centering');
 resetLine(true);pump(.42);
 const before=localStorage.getItem(SAVE);
 const startTime=life.time;
 requestShot();pump(.45);
 assert.equal(c.stats.count,1,'first shot not fired');assert.equal(c.stats.hits,1,'default sight misses center');
 resetLine(true);pump(.4);
 for(const [i,target] of [[0,0],[1,2],[2,4]]){
  selectGun(i);pump(1.05);assert.equal(c.weapon,i,'selectGun failed');assert(c.drawU<0);
  for(const low of [false,true]){
   params.crouch=low;pump(.6);
   center(target);
   checkFraming('before zoom '+[i,low]);
   const prior=sightPoint(target);
   setAim(true);pump(.65);
   assert(c.aim&&c.zoom>.99,'Aim');
   assert(Math.abs(motion.low-Number(low))<.05,'stance');
   assert.equal(c.glass,i===2,'scope');
   checkFraming('aim '+[i,low]);
   if(!original){
    // Allow natural breathing, but no lateral or vertical jump on zoom.
    const p=prior.project(camera);
    const drift=Math.hypot(p.x*camera.aspect,p.y)*Math.tan(camera.fov*PI/360);
    assert(drift<.006,'zoom drift '+drift+' for '+[i,low])
   }
   const oldSway=c.wobble;
   c.steady=true;center(target);
   assert(c.hold&&c.wobble<oldSway*.3,'breath hold did not stabilize sight');
   const mag=c.rounds[i][0],stats={...c.stats};
   const impact=sightPoint(target);
   requestShot();requestShot();pump(.19);
   assert.equal(c.rounds[i][0],mag-1,'round deducted more than once');
   assert.equal(c.stats.count,stats.count+1,'scored more than one shot');
   if(c.lastShot.index!==target)console.log('MISMATCH',i,low,c.lastShot, c.course.targets[target].center, camera.position);
   assert.equal(c.lastShot.index,target,'hit a different target');
   assert(c.lastShot.pt.distanceTo(impact)<.001,'impact diverged from centre ray');
   assert(c.marks.some(m=>m.visible&&m.parent===c.course.targets[target].face),'no decal');
   assert.equal(c.stats.hits,stats.hits+1,'expected bullseye '+[i,target,low]);
   const pts=c.stats.sum-stats.sum;
   assert(pts>=9&&pts<=10,'center scored '+pts);
   setAim(false);c.steady=false;pump(gunBook[i].gap+.35)
  }
  const total=c.rounds[i][0]+c.rounds[i][1];
  loadGun();assert(c.reloadU>=0);pump(gunBook[i].reload+.26);
  assert.deepEqual(c.rounds[i],[gunBook[i].cap,total-gunBook[i].cap]);
  console.log('PASS',gunBook[i].name,'stand/crouch, centre ray, score, partial reload',c.stats.sum)
 }
 assert.equal(life.time,startTime,'range advanced survival clock');
 resetLine(true);assert(!c.marks.some(m=>m.visible));assert.equal(c.stats.count,0);
 rig.targetPitch=-.39;pump(.85);requestShot();pump(.4);
 assert.equal(c.lastShot.ring,0);assert.equal(c.stats.count,1);assert.equal(c.stats.hits,0);
 resetLine(true);pump(.36);
 selectGun(0);pump(.8);
 const reserve=c.rounds[0][1];
 for(let i=0;i<gunBook[0].cap;i++){requestShot();pump(.41)}
 assert.equal(c.rounds[0][0],0,'magazine should run out');
 if(c.reloadU<0)requestShot();
 assert(c.reloadU>=0,'empty magazine did not trigger reload');
 pump(1.8);assert.deepEqual(c.rounds[0],[8,reserve-8]);
 assert.equal(localStorage.getItem(SAVE),before,'Practice wrote to campaign');
 console.log('PASS empty magazine, no free rounds, isolated practice');
 selectGun(1);pump(.8);$('#challenge').click();pump(.45);
 const attempt=c.challenge;assert.equal(attempt.order.length,10);
 for(let j=0;j<10;j++){
  setAim(true);pump(.4);center(j===0?0:attempt.order[j]);requestShot();pump(.8);
  assert.equal(attempt.seq.length,j+1);
  if(j===0)assert.equal(attempt.seq[j],0,'wrong board should score zero');else assert(attempt.seq[j]>=8)
 }
 pump(.75);assert.equal(panel,'results3');assert.equal(c.best,attempt.sum);
 $('#free3').click();assert.equal(c.challenge,null);
 assert.equal(localStorage.getItem(SAVE),before);
 console.log('PASS ten shots, wrong target, scorecard, record',c.best);
 switchWorld(false);pump(.3);
 assert(!c.range&&!indoors()&&!c.course.root.visible);
 if(legacy){assert.equal(getQty('bread'),2);assert.equal(life.health,73);assert.equal(loadOf(life.stores['room1-chest'].items),0)}
 selectGun(0);pump(.9);
 checkFraming('travel armed');
 const travelMag=c.rounds[0][0];requestShot();pump(.45);
 assert.equal(c.rounds[0][0],travelMag-1,'travel shot');
 loadGun();pump(.4);selectGun(1);pump(.9);
 assert.equal(c.rounds[0][0],travelMag-1,'cancelled reload duplicated ammunition');
 assert.equal(c.weapon,1,'switching out of reload');
 if(params.carry)$('#equip').click();
 pump(.6);
 checkFraming('travel');
 const snapshot=()=>({x:player.x,z:player.z,room:life.room,time:life.time,best:c.best,bag:{...life.bag},rounds:c.rounds.map(r=>[...r]),weapon:c.weapon,primary:c.primary});
 const outside=snapshot();switchWorld(true);pump(.3);requestShot();pump(.6);
 switchWorld(false);checkSave(outside);
 console.log('PASS travel shot and return to existing character');
 go('door');assert.equal(life.room,0);assert(!gunReady());
 go('chest');assert.equal(panel,'loot');$('#takeAll').click();
 assert.equal(getQty('rifleBox'),1,'missing rifle ammo box');const rifleReserve=c.rounds[1][1];
 bagMenu('rifleBox');$('#unbox').click();panelClose();
 assert.equal(getQty('rifleBox'),0);assert.equal(c.rounds[1][1],rifleReserve+10);
 go('pantry');assert.equal(panel,'loot');$('#takeAll').click();
 go('rack');assert(getQty('wood')>=2);
 go('hearth');assert.equal(panel,'fire');$('#kindle').click();untilIdle();
 assert(possible(roomFire,'soup'));button('meal','soup');untilIdle();assert.equal(panel,'ready');
 $('#now').click();untilIdle();assert(life.flags.meal&&life.meals===1);
 clockMenu();button('pass','0');untilIdle();assert.equal(hourOfDay(),18.25);
 clockMenu();button('pass','0');untilIdle();assert.equal(hourOfDay(),21.5);
 go('bed');assert.equal(panel,'sleep');button('rest','2');untilIdle();
 assert.equal(dayNumber(),2);assert.equal(timeStr(life.time),'06:15');assert(life.flags.rested);
 assert(!burnLeft(roomFire));remember();
 assert.equal(save().life.room,0);assert.deepEqual(save().life.loadout.rounds,c.rounds);
 const indoorsState=snapshot();
 switchWorld(true);pump(.32);resetLine(true);pump(.4);requestShot();pump(1);
 assert.equal(save().life.time,indoorsState.time,'range overwrote farm');
 assert.deepEqual(save().life.loadout.rounds,indoorsState.rounds,'range overwrote live ammo');
 console.log('PASS farm storage, ammo boxes, cooking, night sleep and save');
 frames.push(n);return indoorsState
}
async function test(){
 console.log('P3 integration',width+'×'+height,fps+'fps',legacy?'P2 migration':'new save');
 for(let boot=0;boot<2;boot++){
  const api=context();
  expected=await Function(...Object.keys(api),code+'\nreturn ('+run.toString()+')()')(...Object.values(api));
 }
 assert.equal(data['homebound.p2.1'],p2,'P2 save changed');
 console.log('PASS all',frames.reduce((a,b)=>a+b,0),'simulation frames')
}
module.exports={context,code};
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1})
